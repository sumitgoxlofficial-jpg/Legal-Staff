"""Compare two like-for-like private SERP exports. No free text or URLs are printed."""
import sys
import json
from pathlib import Path
from research import read, analyze, DOMAINS


def compare(mapping, prior, latest):
    mapping = list(mapping)

    def coverage(rows):
        return {x['keyword']: set(x['observed_top10_domains']) for x in analyze(mapping, [], rows)}

    before, after = coverage(prior), coverage(latest)
    common = before.keys() & after.keys()
    if not common:
        return {'status': 'No matched top-ten observations'}
    summary = {}
    for host in DOMAINS:
        first = {k for k in common if host in before[k]}
        last = {k for k in common if host in after[k]}
        summary[host] = dict(retained=len(first & last), entered=len(last-first), exited=len(first-last))
    return dict(matched_keywords=len(common), domains=summary)


if __name__ == '__main__':
    mapping = Path(__file__).resolve().parents[2] / 'seo/KEYWORD_MAPPING.csv'
    print(json.dumps(compare(read(mapping), read(sys.argv[1]), read(sys.argv[2])), indent=2))
