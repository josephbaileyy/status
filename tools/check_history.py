"""Cross-check the static export against both public histories."""

import json
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = json.loads((root / "commits.json").read_text())
frames = json.loads((root / "history.json").read_text())
rows = data["rows"]
assert len(rows) == len({r[1] for r in rows})
actual = {
    sha: (t, [rows[i][1] for i in parents]) for t, sha, _, _, _, _, parents in rows
}
expected = {}
for line in subprocess.check_output(
    ["git", "-C", sys.argv[1], "rev-list", "--timestamp", "--parents", data["head"]],
    text=True,
).splitlines():
    stamp, sha, *parents = line.split()
    expected[sha] = (int(stamp), parents)
assert actual == expected
assert rows == sorted(rows)
assert all(
    0 <= r[2] < 2 ** len(data["topics"])
    and set(r[4]) <= {"Claude", "Codex"}
    and all(isinstance(i, int) for i in r[5])
    for r in rows
)

head = sys.argv[2] if len(sys.argv) > 2 else "origin/main"
refs = subprocess.check_output(
    [
        "git",
        "-C",
        str(root),
        "log",
        head,
        "--first-parent",
        "--format=%H",
        "--",
        "status.json",
    ],
    text=True,
).split()
assert sorted(refs) == sorted(f["rev"] for f in frames)
assert [f["time"] for f in frames] == sorted(f["time"] for f in frames)
for f in frames:
    raw = json.loads(
        subprocess.check_output(
            ["git", "-C", str(root), "show", f["rev"] + ":status.json"]
        )
    )
    assert f["time"] == raw["heartbeat_utc"]
    assert set(f) <= {"time", "rev", "agents", "tasks", "note", "focus", "closed"}
    if "lanes" in raw:
        assert [(a[1], a[2]) for a in f["tasks"]] == [
            (a["owner"].split(", "), a["state"]) for a in raw["lanes"]
        ]
    else:
        sessions = raw.get("sessions", raw.get("hierarchy"))
        assert f["agents"] == {
            a["name"]: [a["controlled_by"], a["state"]]
            for a in sessions
            if a["state"] != "closed"
        }
        assert f.get("closed", []) == [
            a["name"] for a in sessions if a["state"] == "closed"
        ]
print(
    f"Checked {len(expected)} research commits with parents and {len(refs)} status revisions."
)
