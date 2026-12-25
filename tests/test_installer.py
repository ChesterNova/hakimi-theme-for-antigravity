"""Offline installer safety checks. Run with python -m unittest discover -s tests."""
import json
import os
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import patch

import restore_theme_i18n as installer


def sample_asar(content):
    package = json.dumps(dict(name='test', version='1')).encode()
    header = json.dumps({'files': {'package.json': {'size': len(package), 'offset': '0'}}}).encode()
    return struct.pack('<4I', 4, len(header) + 8, len(header) + 4, len(header)) + header + package + content


class SafetyTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / '星窗 QA'
        self.root.mkdir()
        self.tree = self.root / 'web_bundle_theme_dir'
        self.app = self.root / 'app.asar'
        self.app.write_bytes(sample_asar(b'original'))
        # The installer copies permissions from ASAR_PATH, even for backup writes.
        app_path = patch.object(installer, 'ASAR_PATH', str(self.app))
        app_path.start()
        self.addCleanup(app_path.stop)

    def install(self, text):
        def build(path):
            os.mkdir(path)
            (Path(path) / 'main.js').write_text(text)
        return installer._install_tree(str(self.tree), 'bundle', build)

    def test_unknown_directory(self):
        self.tree.mkdir()
        mine = self.tree / 'mine.txt'
        mine.write_text('keep')
        with patch.object(installer, 'BUNDLE_DIR', str(self.tree)):
            installer.uninstall_bundle()
        with self.assertRaises(SystemExit), self.install('replace'):
            self.fail('Unexpected replacement')
        self.assertEqual(mine.read_text(), 'keep')

    def test_modified_files_survive(self):
        with self.install('installed'):
            pass
        main = self.tree / 'main.js'
        main.write_text('custom')
        installer._remove_managed(str(self.tree), 'bundle')
        self.assertEqual(main.read_text(), 'custom')

    def test_failed_replace_rolls_back(self):
        with self.install('previous'):
            pass
        before = self.app.read_bytes()
        with self.assertRaises(PermissionError), self.install('next'):
            with patch.object(installer.os, 'replace', side_effect=PermissionError):
                installer._atomic_asar(str(self.app), sample_asar(b'new'), ('test', '1'))
        self.assertEqual(before, self.app.read_bytes())
        self.assertEqual((self.tree / 'main.js').read_text(), 'previous')
        self.assertFalse(list(self.root.glob('.hakimi-*')))
        installer._remove_managed(str(self.tree), 'bundle')
        self.assertFalse(self.tree.exists())

    def test_wrong_version_never_replaces_original(self):
        before = self.app.read_bytes()
        with self.assertRaises(ValueError):
            installer._atomic_asar(str(self.app), sample_asar(b'new'), ('test', '2'))
        self.assertEqual(before, self.app.read_bytes())

    @unittest.skipUnless(os.name == 'nt', 'Windows file sharing')
    def test_open_file_blocks_replace(self):
        before = self.app.read_bytes()
        with self.app.open('rb'), self.assertRaises(PermissionError):
            installer._atomic_asar(str(self.app), sample_asar(b'new'), ('test', '1'))
        self.assertEqual(before, self.app.read_bytes())
