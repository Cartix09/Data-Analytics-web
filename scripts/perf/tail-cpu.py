#!/usr/bin/env python3
"""
Summarise `wrangler tail --format json` output: CPU and wall time per request,
by path. Reads the tail stream on stdin (filter it with --header x-anl-bench:<label>
so only load-check requests are included). Prints nothing about visitors.

  npx wrangler tail anlytics-pl --format json --header x-anl-bench:<label> | python3 scripts/perf/tail-cpu.py
"""
import json
import sys
from collections import defaultdict
from urllib.parse import urlparse

dec = json.JSONDecoder()
buf = ""
rows = []
for line in sys.stdin:
    buf += line
    while True:
        s = buf.lstrip()
        if not s:
            buf = ""
            break
        try:
            obj, i = dec.raw_decode(s)
        except ValueError:
            break
        buf = s[i:]
        req = (obj.get("event") or {}).get("request") or {}
        u = urlparse(req.get("url", ""))
        hdrs = {k.lower(): v for k, v in (req.get("headers") or {}).items()}
        # Page loads and link prefetches (RSC) are counted apart.
        kind = " (prefetch)" if "_rsc=" in u.query or "rsc" in hdrs else ""
        rows.append(
            {
                "path": u.path + kind,
                "outcome": obj.get("outcome"),
                "cpu": obj.get("cpuTime"),
                "wall": obj.get("wallTime"),
            }
        )


def pct(xs, p):
    if not xs:
        return 0
    s = sorted(xs)
    return s[min(len(s) - 1, int(p / 100 * len(s)))]


cpu = [r["cpu"] for r in rows if isinstance(r["cpu"], (int, float))]
outcomes = defaultdict(int)
for r in rows:
    outcomes[r["outcome"]] += 1
print(f"requests {len(rows)}, outcomes {dict(outcomes)}")
if cpu:
    print(f"CPU ms: p50 {pct(cpu, 50)}, p90 {pct(cpu, 90)}, p99 {pct(cpu, 99)}, max {max(cpu)}; over 10 ms: {sum(1 for c in cpu if c > 10)} of {len(cpu)}")
by = defaultdict(list)
for r in rows:
    if isinstance(r["cpu"], (int, float)):
        by[r["path"]].append(r["cpu"])
for path, xs in sorted(by.items(), key=lambda kv: -pct(kv[1], 50)):
    print(f"  {path:32} n={len(xs):3}  CPU p50 {pct(xs, 50):4}  max {max(xs):4}")
