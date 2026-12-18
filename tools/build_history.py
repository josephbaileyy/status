"""Export public Git metadata. No messages, paths, raw session identifiers or personal fields."""

import argparse
import json
import re
import subprocess
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9][a-z0-9-]{1,39}")  # a lane name the page can show with default copy
ROLES = {
    "director",
    "director-note",
    "note-director",
    "compute-director",
    "ops-director",
    "desk",
    "codex-b",
    "cov2d",
    "tier3-design",
    "limitation-resolver",
    "ibu-chi",
    "eav139",
    "ens-build",
    "fs4-readout",
    "journal-editor",
    "rewrite-helper",
    "note-exec",
    "codex-ops",
    "rc12-rewrite",
    "infra-readers",
    "tune-generator",
    "power-predicate",
    "infra-247",
    "minerva-lib",
    "infra",
}
TASKS = {
    "PG replay, B3 run 9": "Generator replay",
    "PG replay, B3": "Generator replay",
    "Access-time test rev 4": "Storage test",
    "Access-time fences": "Storage checks",
    "IBU coverage pilot": "Coverage pilot",
    "IBU coverage": "Coverage test",
    "Scratch cleanup": "Storage cleanup",
    "E_avail 139.57 switch, Part 2 code": "Pion mass",
    "E_avail 139.57 switch": "Pion mass",
    "NuWro 17.01 runnability, N2c": "Model test",
    "Generator comparison V3-early": "Model comparison",
    "FDBIAS bias term": "Bias study",
    "Note: PTMC and OOFVC wording": "Note wording",
    "Note": "Analysis note",
    "Hub VM": "Coordination",
    "Hub": "Coordination",
    "One-measurement ensemble (v2)": "Joint study",
}
# Only these fixed categories leave the exporter. A commit can touch multiple topics.
TOPICS = {
    "Muon momentum": r"2d-unfolding|2d-closeout|\b2d\b|cov2d|re[12]-",
    "Energy": r"3d-unfolding|e_?avail|eav139|139\.57|\b3d\b",
    "More dimensions": r"\b[45]d|s5[pnce]|scalar5d|coverage-5b|ll5d|nd-unfolding",
    "Full event": r"\bpet\b|\bfps\b|fullevent|full.event|point.cloud",
    "Uncertainty": r"covariance|covfix|\bcov|\buq|uncertaint|flux|coverage|bootstrap|ensemble|universes",
    "Checks": r"test|review|audit|validat|verification|verify|closure|reproduc|receipt|mutant",
    "Writing": r"analysis-note|publication/|technote|\.tex|\bpaper\b|\bnote\b|manuscript|figure",
    "Coordination": r"control-plane|handoff|decision-|declaration|binding|orchestration/[^/\s]+\.md|agents\.md|dispatch",
}
ACTIONS = {
    "Decision record": r"\bdecision\b",
    "Handoff": r"handoff",
    "Review": r"\b(review|audit)\b",
    "Test": r"\b(test|tests|check|verify|validation)\b",
    "Repair": r"\b(fix|repair|correct)\b",
    "Run record": r"\b(receipts?|readout|report)\b",
    "Plan": r"\b(plan|declaration|spec)\b",
    "Documentation": r"\b(docs|note|paper|figures?)\b",
}


def git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args]).decode(
        "utf8", "replace"
    )


def science(repo, head):
    # NUL separates fields because neither a path nor a Git message can contain it.
    log = git(
        repo,
        "log",
        "--format=%x00%H %ct %P%x00%B%x00",
        "--no-renames",
        "--name-only",
        head,
    )
    fields = log.split("\0")[1:]
    commits = []
    for i in range(0, len(fields), 3):
        header, message, files = fields[i : i + 3]
        sha, stamp, *parents = header.split()
        commits.append((int(stamp), sha, parents, message, files))
    assert len(commits) == int(git(repo, "rev-list", "--count", head))
    commits.sort()
    index = {sha: i for i, (_, sha, *_) in enumerate(commits)}
    aliases = {}
    rows = []
    for t, sha, parents, msg, files in commits:
        subject = msg.partition("\n")[0].lower()
        # Merge commits carry no file list. Keep them distinct from changes on their branches.
        merge = len(parents) > 1
        text = (subject + "\n" + files.lower()).replace("_", "-")
        mask = (
            0
            if merge
            else sum(
                1 << i
                for i, pattern in enumerate(TOPICS.values())
                if re.search(pattern, text)
            )
        )
        action = (
            "Merge"
            if merge
            else next(
                (key for key, pat in ACTIONS.items() if re.search(pat, subject)),
                "Revision",
            )
        )
        credits = sorted(
            set(re.findall(r"^Co-Authored-By: (Claude|Codex)\b", msg, re.MULTILINE))
        )
        sessions = re.findall(r"^Claude-Session: (\S+)", msg, re.MULTILINE)
        ids = sorted({aliases.setdefault(s, len(aliases) + 1) for s in sessions})
        rows.append([t, sha, mask, action, credits, ids, [index[p] for p in parents]])
    assert len(index) == len(rows)
    return {"head": head, "topics": list(TOPICS), "rows": rows}


def snapshots(head):
    notes = {
        f["rev"]: f
        for f in json.loads((HERE / "history.json").read_text())
        if "note" in f
    }
    refs = git(
        HERE, "rev-list", "--reverse", "--first-parent", head, "--", "status.json"
    ).split()
    frames = []
    with subprocess.Popen(
        ["git", "-C", str(HERE), "cat-file", "--batch"],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
    ) as proc:
        for ref in refs:
            proc.stdin.write((ref + ":status.json\n").encode())
            proc.stdin.flush()
            size = int(proc.stdout.readline().split()[-1])
            data = json.loads(proc.stdout.read(size))
            proc.stdout.read(1)
            time = data["heartbeat_utc"]
            datetime.strptime(time, "%Y-%m-%dT%H:%M:%SZ")
            frame = {"rev": ref, "time": time, "agents": {}}
            if "lanes" in data:
                frame["tasks"] = []
                for a in data["lanes"]:
                    owners = a["owner"].split(", ")
                    assert set(owners) <= ROLES and a["state"] in (
                        "running",
                        "waiting",
                        "queued",
                        "ok",
                        "design",
                        "stopped",
                    )
                    frame["tasks"].append([TASKS[a["name"]], owners, a["state"]])
            else:
                assert data["schema"] in ("omnifold-status/2", "omnifold-status/3")
                for a in data.get("hierarchy", data.get("sessions")):
                    parent = a["controlled_by"]
                    # a lane not named in ROLES yet is exported if its name is a plain slug (the page gives it default copy)
                    assert (a["name"] in ROLES or SLUG.fullmatch(a["name"])) and (parent in ROLES or SLUG.fullmatch(parent) or parent in {
                        "Joseph",
                        "-",
                        "top",
                        "independent (audit)",
                    })
                    assert a["state"] in ("running", "paused", "closed")
                    if a["state"] == "closed":
                        frame.setdefault("closed", []).append(a["name"])
                    else:
                        frame["agents"][a["name"]] = [parent, a["state"]]
            if ref in notes:
                frame.update({k: notes[ref][k] for k in ("note", "focus")})
            frames.append(frame)
        proc.stdin.close()
    assert proc.returncode == 0
    return sorted(frames, key=lambda f: f["time"])


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("repo", type=Path)
    p.add_argument("--science", default="origin/main")
    p.add_argument("--status", default="origin/main")
    args = p.parse_args()
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    if (
        git(args.repo, "rev-parse", "--is-shallow-repository").strip() != "false"
        or git(HERE, "rev-parse", "--is-shallow-repository").strip() != "false"
    ):
        raise ValueError("Both repositories need full history")
    records = science(args.repo, git(args.repo, "rev-parse", args.science).strip())
    frames = snapshots(args.status)
    for filename, data in [("commits.json", records), ("history.json", frames)]:
        (HERE / filename).write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(len(records["rows"]), "commits and", len(frames), "snapshots")
