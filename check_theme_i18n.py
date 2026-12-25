#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pure-UI guard script for Antigravity theme, Xingxi skin, fonts, and Chinese localization.
Does NOT touch language_server.exe, agy.exe, dist/utils.js, or native context window limits.
"""
import os
import re
import subprocess
import sys

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

def detect_res_dir(custom_dir=None):
    env_dir = custom_dir or os.environ.get('AGY_RESOURCES_DIR')
    if env_dir:
        return os.path.abspath(os.path.expanduser(os.path.expandvars(env_dir)))

    if sys.platform == 'darwin':
        candidates = [
            '/Applications/Antigravity.app/Contents/Resources',
            os.path.expanduser('~/Applications/Antigravity.app/Contents/Resources'),
        ]
    elif os.name == 'nt':
        candidates = [
            os.path.expandvars(r'%LOCALAPPDATA%\Programs\antigravity\resources'),
            os.path.expanduser(r'~\AppData\Local\Programs\antigravity\resources'),
            os.path.expandvars(r'%PROGRAMFILES%\Antigravity\resources'),
            os.path.expandvars(r'%PROGRAMFILES%\antigravity\resources'),
        ]
    else:
        candidates = [
            '/opt/Antigravity/resources',
            '/opt/antigravity/resources',
            '/usr/share/antigravity/resources',
            os.path.expanduser('~/.local/share/antigravity/resources'),
        ]

    for cand in candidates:
        if cand and os.path.isdir(cand):
            return cand
    return candidates[0]


RES_DIR = detect_res_dir()
ASAR_PATH = os.path.join(RES_DIR, 'app.asar')
BUNDLE_DIR = os.path.join(RES_DIR, 'web_bundle_theme_dir')

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
RESTORE_SCRIPT = os.path.join(SCRIPT_DIR, 'restore_theme_i18n.py')
if not os.path.exists(RESTORE_SCRIPT):
    cand = os.path.expanduser('~/.antigravity_patch/restore_theme_i18n.py')
    if os.path.exists(cand):
        RESTORE_SCRIPT = cand


def find_skin_dir():
    for cand in (
        os.path.join(SCRIPT_DIR, 'skins', 'xingxi'),
        os.path.expanduser('~/.antigravity_patch/skins/xingxi'),
    ):
        if os.path.isdir(cand) and os.path.isfile(os.path.join(cand, 'xingxi_skin.js')):
            return cand
    return None


def needs_restore():
    main_path = os.path.join(BUNDLE_DIR, 'main.js')
    if not os.path.isdir(BUNDLE_DIR) or not os.path.isfile(main_path):
        return True
    try:
        with open(main_path, 'r', encoding='utf-8', errors='replace') as f:
            main_js = f.read()
        required_markers = (
            'agy-xingxi-skin-style',
            'xingxi-night',
            'xingxi-auto',
            'pet-only',
            'pet_lying_coding.webm',
            'wrapPop',
            '__agySetXingxiPetOnly',
            '__agyCreateHud',
            '__agyRuntimeControlsInstalled',
            '__agyIsNativeZh',
            '__agySetFont',
            'agy-telemetry-hud-pop',
            'openCloudMeta',
            '继续执行计划',
        )
        if any(m not in main_js for m in required_markers):
            return True
        if '__agyI18nInstalled' in main_js and '--with-legacy-i18n' not in sys.argv:
            return True
        if not re.search(r'\}\)+,[A-Za-z0-9_$]+\.createElement\(_AgyHud,', main_js):
            return True

        skin_src = find_skin_dir()
        if skin_src:
            dst_skin = os.path.join(BUNDLE_DIR, 'skins', 'xingxi')
            if not os.path.isdir(dst_skin):
                return True
            for fn in os.listdir(skin_src):
                src_fp = os.path.join(skin_src, fn)
                dst_fp = os.path.join(dst_skin, fn)
                if os.path.isfile(src_fp):
                    if not os.path.exists(dst_fp) or os.path.getsize(src_fp) != os.path.getsize(dst_fp):
                        return True
            with open(os.path.join(skin_src, 'xingxi_skin.js'), 'rb') as sf1, open(
                os.path.join(dst_skin, 'xingxi_skin.js'), 'rb'
            ) as sf2:
                if sf1.read() != sf2.read():
                    return True
    except Exception:
        return True

    if not os.path.isfile(os.path.expanduser('~/.gemini/config/plugins/hakimi-themes/plugin.json')):
        return True

    if os.path.exists(ASAR_PATH):
        try:
            with open(ASAR_PATH, 'rb') as f:
                asar_data = f.read()
                if b'web_bundle_theme_dir' not in asar_data or b'agy-theme' not in asar_data:
                    return True
        except Exception:
            return True

    return False


if __name__ == '__main__':
    if needs_restore():
        print("Detected Antigravity update or missing UI theme/i18n bundle! Restoring pure-UI bundle...")
        args = ['--with-legacy-i18n'] if '--with-legacy-i18n' in sys.argv else []
        sys.exit(subprocess.call([sys.executable, RESTORE_SCRIPT, *args]))
    else:
        print("Antigravity theme & i18n bundle is already active.")
