"""Offline release checks, using only a temporary site and synthetic snapshots."""
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest


class Build(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.site = Path(d.name)
        root = Path(__file__).resolve().parents[1]
        for name in ('index.html', 'geist.woff2', 'geist-mono.woff2', 'sky.js', 'sky.css', 'stories.js', 'timeline.js', 'particles.js', 'owner.css',
                     'owner.js', 'tools/build_owner.py', 'tools/daily_counts.py'):
            (self.site / name).parent.mkdir(exist_ok=True)
            shutil.copyfile(root / name, self.site / name)
        self.output = self.site / 'owner.html'
        self.output.write_text('prior version')
        self.data('history', [{'time': '2026-01-01T00:00Z', 'agents': {}}])
        self.data('research', {'schema': 2, 'projects': [{
            'nodes': [{'id': 'a', 'title': '</script><script>MARK'}],
            'investigations': [{'events': [{'id': 'a'}]}]}]})
        self.data('commits', {'rows': [[0, 'RAW_COMMIT'], [86399], [86400]]})
        self.data('private', {'note': 'OWNER_ONLY_MARK'})

    def data(self, key, val):
        (self.site / (key + '.json')).write_text(json.dumps(val))

    def build(self, *args, fails=False):
        before = self.output.read_bytes()
        r = subprocess.run([sys.executable, 'tools/build_owner.py', *args],
                           cwd=self.site, capture_output=True)
        self.assertEqual(r.returncode != 0, fails, r.stderr)
        if fails:
            self.assertEqual(self.output.read_bytes(), before)
        return self.output.read_text()

    def test_repeatable_public_inputs_only(self):
        page = self.build('--strict')
        self.assertEqual(page, self.build('--strict'))
        self.assertIn('"1970-01-01":2,"1970-01-02":1', page)
        for marker in ('RAW_COMMIT', 'OWNER_ONLY_MARK', '<script>MARK', 'workers.dev', '.woff2',
                       'share.png', 'share-map.jpg', 'property="og:', 'twitter:card', 'name="description"', 'export const '):
            self.assertNotIn(marker, page)
        self.assertEqual(page.count('</script>'), 2)
        self.assertLess(page.index('http-equiv="Content-Security-Policy"'), page.index('<script'))
        self.assertNotIn('id="signin"', page)
        self.assertEqual(page.count('url(data:font/woff2;base64,'), 2)
        self.assertIn('window.top===window', page)

    def test_search_engines(self):
        # Joseph's choice, 2026-12-25: search engines may list the public page, under this title, and never the signed-in one.
        robots = r'<meta\b[^>]*\bname=["\']?robots\b[^>]*>'
        public = (self.site / 'index.html').read_text()
        self.assertNotIn('noindex', public.lower())
        self.assertEqual(re.findall(r'<title>(.*?)</title>', public, re.S),
                         ['Mission control: AI agents on neutrino research | Joseph Bailey'])
        tags = re.findall(robots, self.build('--strict').split('<style>')[0], re.I)
        self.assertEqual(len(tags), 1)
        self.assertIn('content="noindex"', tags[0])

    def test_missing_and_invalid_snapshots(self):
        for name in ('history', 'research', 'commits'):
            p = self.site / (name + '.json')
            original = p.read_bytes()
            p.unlink()
            self.build('--strict', fails=True)
            self.build()
            p.write_text('null')
            self.build('--strict', fails=True)
            p.write_bytes(original)

    def test_replay(self):
        self.assertIn('"replay":null', self.build('--strict'))
        self.data('replay', {'schema': 'omnifold-replay/1', 'agents': []})
        self.assertIn('"replay":{"schema":"omnifold-replay/1"', self.build('--strict'))
        self.data('replay', {'schema': 'other'})
        self.build('--strict', fails=True)

    def test_counts(self):
        self.data('counts', {'total': 1, 'days': {'2026-01-01': 1}})
        self.assertIn('"2026-01-01":1', self.build('--strict', '--counts', 'counts.json'))
        self.data('counts', {'total': 2, 'days': {'2026-01-01': 1}})
        self.build('--strict', '--counts', 'counts.json', fails=True)

    def test_guards(self):
        for name, old, new in [
            ('owner.js', 'function lock()', 'function lock( )'),
            ('index.html', '<header>', '<header><img src="extra.png">'),
            ('sky.css', ':root {', ':root {background:url(extra.png);'),
            ('sky.js', 'const snapshots = null', 'const snapshots = missing'),
        ]:
            with self.subTest(name=name):
                path = self.site / name
                original = path.read_text()
                path.write_text(original.replace(old, new))
                self.build('--strict', fails=True)
                path.write_text(original)


if __name__ == '__main__':
    unittest.main()
