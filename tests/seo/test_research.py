import sys
import unittest
sys.path.insert(0, 'scripts/seo')
from research import analyze


class Research(unittest.TestCase):
    def test_privacy_and_weighting(self):
        mapping = [dict(keyword='directory', target='/directory', intent_or_gate='discovery')]
        row = dict(query='directory', page='https://legalstaff.in/private', impressions=3, clicks=1, position=2)
        data = [row, dict(row, impressions=1, position=10, page='https://legalstaff.in/'), dict(row, query='private')]
        results = [dict(keyword='directory', rank=2, url='https://' + d) for d in ['lawrato.com', 'fakelawrato.com']]
        item, = analyze(mapping, data, results)
        self.assertEqual(item['position'], 4)
        self.assertTrue(item['multiple_paths'] and item['opportunity'])
        self.assertNotIn('private', str(item))
        self.assertEqual(item['observed_top10_domains'], ['lawrato.com'])

    def test_matched_competitor_changes(self):
        from compare_competitors import compare
        mapping = [dict(keyword=k, target='/directory', intent_or_gate='discovery') for k in ['one', 'two']]
        row = dict(keyword='one', rank=3, url='https://lawrato.com/private')
        before = [row, dict(row, keyword='two'), row]
        report = compare(mapping, before, [dict(row, url='https://legalkart.com/')])
        self.assertEqual(report['matched_keywords'], 1)
        self.assertEqual(report['domains']['lawrato.com']['exited'], 1)
        self.assertEqual(report['domains']['legalkart.com']['entered'], 1)
        self.assertNotIn('private', str(report))
        self.assertNotIn('domains', compare(mapping, before, []))
