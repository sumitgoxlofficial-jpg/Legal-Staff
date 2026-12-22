"""Analyze an owner-provided, aggregated GSC query/page export locally. Do not commit exports."""
import csv
import sys
from collections import defaultdict

pages = defaultdict(set)
rows = []
with open(sys.argv[1], encoding='utf-8-sig') as f:
    for row in csv.DictReader(f):
        query, page = row['query'], row['page']
        clicks, impressions, position = int(row['clicks']), int(row['impressions']), float(row['position'])
        if not impressions:
            continue
        pages[query].add(page)
        rows.append((impressions, clicks, position, query, page))
if not rows:
    sys.exit('Data unavailable')
ctr = sum(r[1] for r in rows) / sum(r[0] for r in rows)
threshold = sorted(r[0] for r in rows)[int(.75 * len(rows))]
out = csv.writer(sys.stdout)
out.writerow(['page', 'impressions', 'CTR', 'position', 'review'])
for impressions, clicks, position, query, page in sorted(rows, reverse=True):
    flags = []
    if 4 <= position <= 20:
        flags.append('positions 4–20')
    if impressions >= threshold and clicks / impressions < ctr:
        flags.append('below aggregate CTR')
    if len(pages[query]) > 1:
        flags.append('overlap candidate')
    if flags:
        out.writerow([page.split('?')[0].split('#')[0], impressions, round(clicks/impressions, 5), position, ', '.join(flags)])
