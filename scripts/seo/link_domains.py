"""Compare two private Search Console Top linking sites CSV exports."""
import csv
import json
import re
import sys
from urllib.parse import urlsplit


def domains(rows):
    result = set()
    for row in rows:
        raw = row['Linking site'].strip().lower()
        parsed = urlsplit(raw if '://' in raw else '//' + raw)
        host = (parsed.hostname or '').removeprefix('www.').rstrip('.')
        if not re.fullmatch(r'(?:[a-z0-9-]+\.)+[a-z]{2,63}', host) or parsed.username is not None:
            raise ValueError('Check linking site format')
        if host != 'legalstaff.in' and not host.endswith('.legalstaff.in'):
            result.add(host)
    return result


def compare(before, after):
    return dict(previous=len(before), current=len(after), retained=len(before & after),
                newly_observed=len(after-before), absent_from_latest=len(before-after))


def read(path):
    with open(path, encoding='utf-8-sig') as source:
        rows = csv.DictReader(source)
        if 'Linking site' not in (rows.fieldnames or []):
            raise ValueError('Expected English Top linking sites CSV')
        return domains(rows)


if __name__ == '__main__':
    print(json.dumps(compare(read(sys.argv[1]), read(sys.argv[2]))))
