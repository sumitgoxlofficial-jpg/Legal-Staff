import sys
import unittest
sys.path.insert(0, 'scripts/seo')
from link_domains import domains, compare


class Links(unittest.TestCase):
    def test_domains(self):
        old = domains([{'Linking site': x} for x in
                       ['www.Example.org', 'example.org', 'blog.legalstaff.in', 'https://example.net/private']])
        self.assertEqual(compare(old, {'example.net', 'example.edu'}),
                         dict(previous=2, current=2, retained=1, newly_observed=1, absent_from_latest=1))
        with self.assertRaises(ValueError):
            domains([{'Linking site': 'private@example.org'}])
