"""Count code changes per UTC day, for the code-change strip on the owner page.

python3 daily_counts.py COMMITS_JSON OUT_JSON
Writes {"total": N, "days": {"YYYY-MM-DD": count}}, days in order, days without changes left out.
The same input always gives the same bytes. Any problem exits with an error and writes nothing.
"""
import collections, datetime, json, sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
rows = json.load(open(sys.argv[1]))["rows"]
if not rows:
    sys.exit("no rows in " + sys.argv[1])
utc = datetime.timezone.utc
days = collections.Counter(datetime.datetime.fromtimestamp(r[0], utc).strftime("%Y-%m-%d") for r in rows)
text = json.dumps({"total": len(rows), "days": dict(sorted(days.items()))}, separators=(",", ":")) + "\n"
with open(sys.argv[2], "w") as f:
    f.write(text)
