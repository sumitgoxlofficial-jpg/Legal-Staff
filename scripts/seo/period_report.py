"""Exact directory URL, India web search. Never serialize raw query rows."""
import json
import os
import sys
from datetime import date, timedelta
from webmasters import GOOGLE, PAGES, api


def period(token, end, days):
    start = end - timedelta(days=days-1)
    request = dict(startDate=str(start), endDate=str(end), type='web', dataState='final',
                   dimensionFilterGroups=[dict(filters=[
                       dict(dimension='page', operator='equals', expression=PAGES['directory']),
                       dict(dimension='country', operator='equals', expression='ind')])])

    def rows(**options):
        return api(GOOGLE + '/searchAnalytics/query', 'POST', dict(request, **options), token).get('rows', [])

    total = rows()
    if not total:
        return dict(start=str(start), end=str(end), available=False)
    summary = total[0]
    queries = rows(dimensions=['query'], rowLimit=1000)
    return dict(start=str(start), end=str(end), available=True,
                clicks=summary['clicks'], impressions=summary['impressions'],
                ctr_percent=round(100*summary['ctr'], 2), position=round(summary['position'], 2),
                sampled=len(queries), opportunities=sum(4 <= r['position'] <= 20 for r in queries),
                **{'top'+str(k): sum(r['position'] <= k for r in queries) for k in (3, 10, 20)})


def report(token, end, days):
    return [period(token, end - timedelta(days=offset), days) for offset in (0, days)]


if __name__ == '__main__':
    token = os.getenv('GSC_ACCESS_TOKEN')
    if not token:
        print('Directory comparisons unavailable — Google not connected.')
        sys.exit()
    try:
        for days in (7, 30):
            current, previous = report(token, date.today()-timedelta(days=4), days)
            if '--public' not in sys.argv:
                print(json.dumps(dict(current=current, previous=previous)))
            elif current['available'] and previous['available']:
                print(days, 'days vs preceding period, India directory web search')
                for key in ('impressions', 'clicks', 'ctr_percent', 'position', 'opportunities'):
                    a, b = current[key], previous[key]
                    print('-', key, 'increased' if a > b else 'decreased' if a < b else 'unchanged')
            else:
                print(days, 'days — comparison unavailable')
    except Exception:
        sys.exit('Directory comparison failed. Check property permissions and API quota.')
