"""Pack the public dashboard and owner additions into one offline-capable HTML file."""
import argparse
import base64
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from html.parser import HTMLParser

SITE = Path(__file__).resolve().parents[1]
# The reviewed sign-in block, including its trailing newline: the original of fcd2210, with only the worker's address and the
# credentials setting added in api() (one address, 2026-12-24). Change this only after a review of the block.
AUTH_HASH = "8323c25c5781aeeea26dbdfe2cd8aa7e7e2ae800558fff39a93d1194e26ed762"

# On Joseph's own site the file itself is the signed-in page (never inside another site's frame). The older private address switches
# the mode itself, and in any other place the page stays public.
MODE = """<script>if(location.origin==="https://josephrbailey.com"&&window.top===window)document.querySelector('meta[name="omnifold-mode"]').content="private"</script>"""
# The worker sends these rules as a header at the older address; on Joseph's site the page brings them along.
RULES = """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self' https://api.josephrbailey.com; base-uri 'none'; form-action 'none'" />"""


def check(test, message):
    if not test:
        raise SystemExit(message)


def source(name):
    return (SITE / name).read_bytes().decode("utf-8")


def check_auth(text):
    auth = re.findall(r"^  /\* ---------- private layer: passkey unlock.*?^  function lock\(\).*?\n",
                      text, re.S | re.M)
    check(len(auth) == 1 and hashlib.sha256(auth[0].encode()).hexdigest() == AUTH_HASH,
          "Sign-in block differs from the reviewed one")


def once(text, before, after):
    check(text.count(before) == 1, "Expected one template marker: " + before[:60])
    return text.replace(before, after)


def snapshot(path, strict):
    if path.is_file():
        value = json.loads(path.read_bytes())
        check(value is not None, "Empty snapshot " + str(path))
        return value
    check(not strict, "Missing " + str(path))
    print("Warning: missing", path, file=sys.stderr)
    return None


def inputs(args):
    research = snapshot(SITE / "research.json", args.strict)
    history = snapshot(SITE / "history.json", args.strict)
    if research is not None:
        check(research["schema"] == 2 and research["projects"][0]["investigations"]
              and research["projects"][0]["nodes"], "Bad research data")
    if history is not None:
        check(isinstance(history, list) and history and
              all(x["time"] and isinstance(x["agents"], dict) for x in history), "Bad replay data")
    if args.counts:
        daily = snapshot(args.counts, True)
    elif (SITE / "commits.json").is_file():
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "counts.json"
            subprocess.run([sys.executable, SITE / "tools/daily_counts.py", SITE / "commits.json", path],
                           check=True)
            daily = snapshot(path, True)
    else:
        daily = snapshot(SITE / "commits.json", args.strict)
    if daily is not None:
        check(set(daily) == {"total", "days"} and type(daily["total"]) is int, "Unexpected counts fields")
        days = daily["days"]
        check(days and all(datetime.date.fromisoformat(d).isoformat() == d and
                           type(n) is int and n > 0 for d, n in days.items())
              and daily["total"] == sum(days.values()), "Invalid daily counts")
    # Without it the page shows the old map, so a missing file never stops a release. A bad one does.
    replay = snapshot(SITE / "replay.json", False)
    if replay is not None:
        check(replay.get("schema") == "omnifold-replay/1", "Bad replay file")
    # The days before today: the public page fetches them when asked; this page may fetch nothing, so it carries them.
    past = snapshot(SITE / "replay-past.json", False)
    if past is not None:
        check(past.get("schema") == "omnifold-replay/1", "Bad file of earlier days")
    data = dict(research=research, history=history or [], daily=daily, replay=replay)
    data["replay-past"] = past
    return json.dumps(data, separators=(",", ":"), allow_nan=False).replace("<", r"\u003c")


class Resources(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            check(key not in ("src", "srcset", "poster", "data", "srcdoc") and
                  not (key == "href" and tag != "a"), "External resource: " + str(value))


def build(args):
    html = source("index.html")
    html = re.sub(r'  <title>.*?</title>.*?(?=  <link rel="icon")',
                  '  <meta name="robots" content="noindex" />\n  <title>Mission Control · Owner view</title>\n', html, flags=re.S)
    check(not re.search(r'og:|twitter:|share\.png|name="description"', html), "Public share metadata")
    html = once(html, '  <meta charset="utf-8" />\n', '  <meta charset="utf-8" />\n  ' + RULES + '\n')
    html, n = re.subn(r"  <!-- Joseph's own browser.*?</script>\n", "", html, flags=re.S)
    check(n == 1, "Missing step to the signed-in page")
    html = once(html, '<a id="signin" href="owner.html#signin">Sign in</a>\n    ', "")
    css = source("sky.css")
    # The signed-in page may load nothing from outside, so the fonts travel inside it.
    fonts = "\n".join(re.findall(r"@font-face\s*\{[^}]*\}", css))
    css = re.sub(r"@font-face\s*\{[^}]*\}", "", css)
    css += "\n" + source("owner.css")
    check(not re.search(r"url\s*\(|@import|</style", css, re.I), "External stylesheet resource")
    fonts = re.sub(r"url\((geist(?:-mono)?\.woff2)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode((SITE / m[1]).read_bytes()).decode() + ")", fonts)
    check(len(re.findall(r"url\(", fonts)) == fonts.count("url(data:font/woff2;base64,") == 2, "Font not packed")
    css = fonts + css
    html = re.sub(r'  <link rel="(?:icon|apple-touch-icon)".*?\n', "", html)
    # Load hints for the public page's separate files; the owner page is one file.
    html = re.sub(r'(?:  <!-- Fetch the font(?:(?!-->).)*-->\n)?(?:  <link rel="(?:preload|modulepreload)"[^\n]*\n)+', "", html, flags=re.S)
    html = re.sub(r'    <noscript>.*?</noscript>', "", html)
    html = re.sub(r'    <a href="research.json".*?</dialog>', '    <a href="https://josephrbailey.com/status/">Public view ↗</a>\n  </dialog>', html, flags=re.S)
    html = once(html, '  <header>', '''  <body class="owner-locked">
  <header>
    <div id="lock" aria-live="polite"></div>''')
    html = once(html, '    <div id="campsBox"', '''    <div id="attention">
      <div id="alerts" role="status" hidden></div>
      <section id="needs-s"><h2>Needs you</h2><div id="needs"></div></section>
    </div>
    <div id="campsBox"''')
    html = once(html, '      <div id="camps"></div>\n    </div>', '''      <div id="camps"></div>
    </div>
    <div id="running-s"><h2>Running now</h2><div id="running"></div></div>
    <div id="usage-s"><h2>Accounts <small id="usage-age"></small></h2><div id="usage"></div></div>
    <div id="agent-usage-s" hidden><details><summary>Agent usage <small id="agent-age"></small></summary><div id="agent-usage"></div></details></div>
    <div id="health-s"><h2>Health</h2><div id="health"></div></div>
    <div id="details-panel"><details id="more"><summary>Work log</summary><div id="more-body"></div></details></div>''')
    link, = re.findall(r'<link rel="stylesheet" href="sky.css\?v=[^"]+" />', html)
    html = once(html, link, '<meta name="omnifold-mode" content="public">\n' + MODE + '\n<style>' + css + '</style>')
    sky = source("sky.js")
    timeline = source("timeline.js").replace("export function ", "function ").replace("export const ", "const ")
    imports, = re.findall(r"const \{ createTimeline, taskMap, lateHours, lateWords \} = await import\(.*?\n\)", sky, re.S)
    sky = once(sky, imports, "const { createTimeline, taskMap, lateHours, lateWords } = (() => {\n" + timeline +
               "\nreturn {createTimeline, taskMap, lateHours, lateWords}\n})()")
    particles = source("particles.js").replace("export function ", "function ")
    imports, = re.findall(r"const \{ particleMap, joinPast \} = await import\(.*?\n\)", sky, re.S)
    sky = once(sky, imports, "const { particleMap, joinPast } = (() => {\n" + particles + "\nreturn {particleMap, joinPast}\n})()")
    stories = source("stories.js").replace("export function ", "function ")
    imports, = re.findall(r"const \{ createStories \} = await import\(.*?\n\)", sky, re.S)
    sky = once(sky, imports, "const { createStories } = (() => {\n" + stories + "\nreturn {createStories}\n})()")
    sky = once(sky, "const owner = null", source("owner.js") + "\nconst owner = createOwner()")
    sky = once(sky, "const snapshots = null", "const snapshots = " + inputs(args))
    check("</script" not in sky.lower() and not re.search(r"\bimport\s*\(", sky),
          "Unsafe script or unresolved import")
    tag, = re.findall(r'<script type="module" src="sky.js\?v=[^"]+"></script>', html)
    html = once(html, tag, '<script type="module">\n' + sky + '</script>\n</body>')
    check_auth(html)
    check(html.count(MODE) == 1 and html.index(MODE) < html.index("<style>"), "Missing mode script")
    check(html.count(RULES) == 1 and html.index(RULES) < html.index("<script"), "Missing security rules")
    check("location.replace('owner.html'" not in html and 'id="signin"' not in html, "Public sign-in link in the signed-in page")
    check("workers.dev" not in html, "Owner host address in output")
    check(html.count('name="omnifold-mode" content="public"') == 1, "Missing mode switch")
    Resources().feed(html)
    return html


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="require all three snapshots")
    parser.add_argument("--counts", type=Path, help="precomputed public UTC counts for offline review")
    args = parser.parse_args()
    result = build(args)
    with tempfile.NamedTemporaryFile(dir=SITE, delete=False) as f:
        f.write(result.encode())
    os.chmod(f.name, 0o644)
    os.replace(f.name, SITE / "owner.html")
