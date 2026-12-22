"""Local only. Supply query,page,clicks,impressions,position and optional keyword,rank,url CSVs."""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

DOMAINS = 'lawrato.com vakilsearch.com legalkart.com lawtendo.com advocatekhoj.com pathlegal.in justdial.com'.split()


def read(path):
    with open(path, encoding='utf-8-sig') as source:
        yield from csv.DictReader(source)


def analyze(mapping, search, results):
    targets = {r['keyword'].casefold(): r['target'] for r in mapping
               if r['intent_or_gate'] == 'discovery' and r['target']}
    totals = defaultdict(lambda: [0, 0, 0, set(), set()])
    for row in search:
        key = row['query'].strip().casefold()
        page = urlsplit(row['page'])
        if key not in targets or page.hostname != 'legalstaff.in':
            continue
        impressions, clicks = int(row['impressions']), int(row['clicks'])
        position = float(row['position'])
        if not (0 <= clicks <= impressions and impressions and 1 <= position < float('inf')):
            raise ValueError('Invalid metric')
        t = totals[key]
        t[0] += impressions
        t[1] += clicks
        t[2] += position * impressions
        t[3].add(page.path)
    for row in results:
        key = row['keyword'].strip().casefold()
        if key in targets and 1 <= int(row['rank']) <= 10:
            host = urlsplit(row['url']).hostname or ''
            totals[key][4].update(d for d in DOMAINS if host == d or host.endswith('.' + d))
    for k, (i, c, p, paths, domains) in sorted(totals.items(), key=lambda x: -x[1][0]):
        yield dict(keyword=k, target=targets[k], impressions=i or None,
                   ctr_percent=round(100*c/i, 2) if i else None,
                   position=round(p/i, 2) if i else None, opportunity=bool(i and 4 <= p/i <= 20),
                   multiple_paths=len(paths)>1, observed_top10_domains=sorted(domains))


if __name__ == '__main__':
    mapping = read(Path(__file__).resolve().parents[2] / 'seo/KEYWORD_MAPPING.csv')
    print(json.dumps(list(analyze(mapping, read(sys.argv[1]), read(sys.argv[2]) if len(sys.argv)>2 else [])), indent=2))
