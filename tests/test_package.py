"""Check the distributable without touching any installed Antigravity application."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
PLUGIN = ROOT / "plugins" / "hakimi-themes"


class PackageTests(unittest.TestCase):
    def test_theme_files(self):
        self.assertEqual(json.loads((PLUGIN / "plugin.json").read_text("utf-8"))["name"], PLUGIN.name)
        self.assertTrue(list((PLUGIN / "themes").glob("*.json")))
        for file in [*PLUGIN.rglob("*.json"), *(ROOT / "i18n").glob("*.json")]:
            text = file.read_text("utf-8")
            json.loads(text)
            for asset in re.findall(r'"(assets/[^"]+)"', text):
                self.assertTrue((PLUGIN / asset).is_file(), asset)
        for file in PLUGIN.rglob("*.svg"):
            ET.parse(file)

    def test_docs(self):
        for name in ["LICENSE", "LICENSE-ASSETS.md"]:
            self.assertEqual((ROOT / name).read_bytes(), (PLUGIN / name).read_bytes())
        for doc in [*ROOT.glob("*.md"), *PLUGIN.glob("*.md")]:
            for link in re.findall(r'\]\(([^)]+)\)', doc.read_text("utf-8")):
                if not link.startswith(("https://", "#")):
                    self.assertTrue((doc.parent / link.split("#")[0]).exists(), link)

    def test_plugin_in_clean_home(self):
        with tempfile.TemporaryDirectory() as home:
            env = dict(os.environ, HOME=home, USERPROFILE=home, AGY_RESOURCES_DIR=home)
            subprocess.run([sys.executable, str(ROOT / "restore_theme_i18n.py"), "--plugin-only"],
                           cwd=home, env=env, check=True)
            dest = Path(home) / ".gemini/config/plugins" / PLUGIN.name
            for file in PLUGIN.rglob("*"):
                if file.is_file():
                    self.assertEqual(file.read_bytes(), (dest / file.relative_to(PLUGIN)).read_bytes())
            self.assertFalse((Path(home) / "app.asar").exists())
