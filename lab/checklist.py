#!/usr/bin/env python3
"""Writes docs/landscape/CHECKLIST.md from capabilities.json, ours.json and the checklists of the tools' folders.
Run from the repo root: python3 lab/checklist.py. `node --test` fails when the page is older than its sources."""
import collections, glob, json, os
os.chdir(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs/landscape"))
caps, ours = json.load(open("capabilities.json")), json.load(open("ours.json"))
others = collections.defaultdict(dict)
for f in sorted(glob.glob("*/CHECKLIST.md")):
    for l in open(f):
        c = [x.strip().strip("`") for x in l.strip().strip("|").split("|")]
        if len(c) >= 3 and any(c[0] == k[0] for k in caps): others[c[0]][os.path.dirname(f)] = c[1].lower()
tools = sorted({t for v in others.values() for t in v})
count = collections.Counter(ours[k[0]]["status"] for k in caps)
out = [f"""# Master checklist

What a tool of this kind can do, whether chrome-control does it, and what proves it. It is made by `python3 lab/checklist.py` from `capabilities.json`, `ours.json` and the {len(tools)} folders here; edit those, not this page.

- **have** ({count['have']}): built, with a test or an end-to-end step that fails without it.
- **part** ({count['part']}): the note says what is missing.
- **build** ({count['build']}): not there yet, and worth building.
- **declined** ({count['declined']}): left out on purpose, with the reason.

"Others" counts the {len(tools)} tools that were read on 2026-12-29: how many have it, and how many have a part of it.
"""]
group = None
for id, g, what in caps:
    if g != group: out.append(f"\n## {g}\n\n| | Capability | Status | Others | How, or why not | Proof |\n| --- | --- | --- | --- | --- | --- |"); group = g
    o, v = ours[id], others[id].values()
    out.append(f"| `{id}` | {what} | **{o['status']}** | {sum(x.startswith('yes') for x in v)}, part {sum(x.startswith('partial') for x in v)} | {o['note']} | {o.get('proof', '')} |")
out.append("\n## The tools\n\n" + "\n".join(f"- [{t}]({t}/README.md) ([checklist]({t}/CHECKLIST.md))" for t in tools) + "\n\nThe rules of the big sites are in [site-rules.md](site-rules.md). How the reading was done is in [METHODOLOGY.md](METHODOLOGY.md).")
open("CHECKLIST.md", "w").write("\n".join(out) + "\n")
