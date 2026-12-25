#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Antigravity Pure-UI Enhancement Restorer (Layered with Native Theme Plugin & Native i18n)

Native Antigravity (v2.43+) now handles update-proof:
  - Official multi-language UI (Settings > Appearance > Language -> Simplified/Traditional Chinese)
  - Custom Light & Dark color presets, Prism syntax palettes, and 4K/WebP wallpapers (~/.gemini/config/plugins/hakimi-themes/)
  - Native Conversation Forking & Git Worktree

This lightweight script only restores capabilities not yet covered natively:
  1. 7-Font Studio Engine (System UI, Classic Serif, LXGW WenKai, Google Sans, Inter, Mono, Rounded)
  2. Bottom-Bar UI Quick Switcher & Local Telemetry Capsule (_AgyHud + agy-run pet state sync)
  3. Lightweight Runtime UI Controls (ui/runtime_controls.js: font CSS, skin/pet switcher, zoom; zero DOM text mutation)
     - Optional legacy DOM Chinese localization via --with-legacy-i18n (off by default now that official zh-CN is built in)
  4. Xingxi Starry Window 4K Dynamic Video, Frosted Glass & 12-Action Desktop Pet (skins/xingxi/*)

Does NOT modify language_server.exe, agy.exe, dist/utils.js, or token limits.
"""
import argparse
import tempfile
import uuid
from contextlib import contextmanager, nullcontext
import hashlib
import io
import json
import os
import re
import shutil
import struct
import sys
import zipfile

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))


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
LS_BIN = 'language_server.exe' if os.name == 'nt' else 'language_server'
LS_PATH = os.path.join(RES_DIR, 'bin', LS_BIN)
ASAR_PATH = os.path.join(RES_DIR, 'app.asar')
ASAR_BAK = os.path.join(RES_DIR, 'app.asar.bak')
BUNDLE_DIR = os.path.join(RES_DIR, 'web_bundle_theme_dir')


def configure_res_dir(custom_dir=None):
    global RES_DIR, LS_PATH, ASAR_PATH, ASAR_BAK, BUNDLE_DIR
    RES_DIR = detect_res_dir(custom_dir)
    LS_PATH = os.path.join(RES_DIR, 'bin', LS_BIN)
    ASAR_PATH = os.path.join(RES_DIR, 'app.asar')
    ASAR_BAK = os.path.join(RES_DIR, 'app.asar.bak')
    BUNDLE_DIR = os.path.join(RES_DIR, 'web_bundle_theme_dir')


def find_embedded_zip_bounds(buf):
    target_entry = b'antigravityActionRequired.mp3'
    entry_pos = buf.find(target_entry)
    assert entry_pos != -1, "Could not find web bundle entry in language_server.exe"
    zstart = buf.rfind(b'PK\x03\x04', 0, entry_pos)
    assert zstart != -1, "Could not find zip start (PK\\x03\\x04)"
    cd_entry_pos = buf.find(target_entry, entry_pos + len(target_entry))
    search_from = cd_entry_pos if cd_entry_pos != -1 else entry_pos
    zend = buf.find(b'PK\x05\x06', search_from)
    assert zend != -1, "Could not find zip end (PK\\x05\\x06)"
    zend += 22
    return zstart, zend


def find_skin_dir():
    candidates = [
        os.path.join(SCRIPT_DIR, 'skins', 'xingxi'),
        os.path.expanduser('~/.antigravity_patch/skins/xingxi'),
    ]
    return next(
        (p for p in candidates if os.path.isdir(p) and os.path.exists(os.path.join(p, 'xingxi_skin.js'))),
        None,
    )


def find_i18n_path():
    candidates = [
        os.path.join(SCRIPT_DIR, 'i18n', 'i18n_observer.js'),
        os.path.expanduser('~/.antigravity_patch/i18n/i18n_observer.js'),
        os.path.expanduser('~/.antigravity_patch/i18n_observer.js'),
    ]
    return next((p for p in candidates if os.path.isfile(p)), None)


def find_runtime_controls_path():
    candidates = [
        os.path.join(SCRIPT_DIR, 'ui', 'runtime_controls.js'),
        os.path.expanduser('~/.antigravity_patch/ui/runtime_controls.js'),
    ]
    return next((p for p in candidates if os.path.isfile(p)), None)


def find_hud_path():
    candidates = [
        os.path.join(SCRIPT_DIR, 'ui', 'telemetry_hud.js'),
        os.path.expanduser('~/.antigravity_patch/ui/telemetry_hud.js'),
    ]
    return next((p for p in candidates if os.path.isfile(p)), None)


def find_theme_plugin_src():
    src = os.path.join(SCRIPT_DIR, 'plugins', 'hakimi-themes')
    if not os.path.isfile(os.path.join(src, 'plugin.json')):
        raise FileNotFoundError("Missing bundled hakimi-themes plugin")
    return src, 'hakimi-themes'


def _normalize_tree_permissions(root_dir):
    if os.name == 'nt' or not os.path.isdir(root_dir):
        return
    try:
        os.chmod(root_dir, 0o755)
        for cur, dirs, files in os.walk(root_dir):
            for d in dirs:
                os.chmod(os.path.join(cur, d), 0o755)
            for fn in files:
                os.chmod(os.path.join(cur, fn), 0o644)
    except Exception:
        pass


_MARKER = '.hakimi-install.json'


def _linked(path):
    # Reject directory junctions and other Windows reparse points, including on Python 3.8.
    return os.path.islink(path) or bool(getattr(os.lstat(path), 'st_file_attributes', 0) & 0x400)


def _inventory(root):
    result = {}
    def visit(folder):
        for entry in os.scandir(folder):
            if _linked(entry.path):
                raise ValueError(f"Linked file or directory: {entry.path}")
            rel = os.path.relpath(entry.path, root).replace(os.sep, '/')
            if entry.is_dir():
                result[rel] = None
                visit(entry.path)
            elif not entry.is_file():
                raise ValueError(f"Unexpected file: {entry.path}")
            elif rel != _MARKER:
                with open(entry.path, 'rb') as f:
                    result[rel] = hashlib.sha256(f.read()).hexdigest()
    visit(root)
    return result


def _managed(root, kind):
    try:
        marker = os.path.join(root, _MARKER)
        if _linked(root) or _linked(marker):
            return False
        with open(marker, encoding='utf-8') as f:
            record = json.load(f)
        return record == dict(owner='hakimi', kind=kind, files=_inventory(root))
    except (OSError, ValueError):
        return False


def _remove_managed(root, kind):
    if not os.path.lexists(root):
        return
    if not _managed(root, kind):
        print(f"   ! Preserved unrecognized or modified directory: {root}")
        return
    shutil.rmtree(root)
    print(f"   - Removed {root}")


def _legacy_tree(root, kind):
    if os.path.lexists(os.path.join(root, _MARKER)):
        return False
    try:
        name = 'plugin.json' if kind == 'plugin' else 'main.js'
        path = os.path.join(root, name)
        if _linked(path) or not os.path.isfile(path):
            return False
        with open(path, encoding='utf-8') as f:
            if kind == 'plugin':
                return json.load(f).get('name') == 'hakimi-themes'
            text = f.read()
            return ('agy-xingxi-skin-style' in text
                    and ('__agyRuntimeControlsInstalled' in text
                         or ('__agyCreateHud' in text and 'agy-telemetry-hud-pop' in text
                             and os.path.isfile(os.path.join(root, 'skins', 'xingxi', 'xingxi_skin.js')))))
    except (OSError, ValueError, AttributeError):
        return False


@contextmanager
def _stage_dir(parent):
    # Windows mkdtemp uses an owner-only ACL that survives rename into the
    # installation. Use normal target-parent inheritance for the published tree.
    stage = os.path.join(parent, '.hakimi-stage-' + uuid.uuid4().hex)
    os.mkdir(stage)
    try:
        yield stage
    finally:
        shutil.rmtree(stage)


@contextmanager
def _install_tree(dst, kind, build):
    parent = os.path.dirname(dst)
    os.makedirs(parent, exist_ok=True)
    if os.path.lexists(dst) and (_linked(dst) or not os.path.isdir(dst)):
        raise SystemExit(f"Refusing to replace linked or non-directory path: {dst}")
    with _stage_dir(parent) as stage:
        new = os.path.join(stage, 'new')
        build(new)
        record = dict(owner='hakimi', kind=kind, files=_inventory(new))
        with open(os.path.join(new, _MARKER), 'x', encoding='utf-8') as f:
            json.dump(record, f, sort_keys=True)
        # Keep the previous tree outside the staging area so failed rollback cannot erase it.
        old = None
        if os.path.isdir(dst):
            legacy = _legacy_tree(dst, kind)
            if not legacy and not _managed(dst, kind):
                raise SystemExit(f"Unrecognized or modified directory preserved: {dst}. Move it aside before installing.")
            backup_parent = os.path.dirname(parent) if legacy and kind == 'plugin' else parent
            old = tempfile.mkdtemp(prefix='.hakimi-previous-', dir=backup_parent)
            os.rmdir(old)
            os.rename(dst, old)
        try:
            os.rename(new, dst)
            yield
        except BaseException:
            if not os.path.exists(new):
                os.rename(dst, new)
            if old:
                os.rename(old, dst)
            raise
        if old:
            if legacy:
                print(f"   - Previous installation preserved at {old}")
            else:
                try:
                    _remove_managed(old, kind)
                except OSError:
                    print(f"   ! Previous files in use. Preserved at {old}")


def _install_plugin():
    src, slug = find_theme_plugin_src()
    dst = os.path.expanduser(f'~/.gemini/config/plugins/{slug}')
    if os.path.realpath(src) == os.path.realpath(dst):
        return nullcontext()
    def build(new):
        shutil.copytree(src, new)
        _normalize_tree_permissions(new)
    return _install_tree(dst, 'plugin', build)


def sync_native_theme_plugin():
    with _install_plugin():
        pass


def apply_ui_patches(txt, include_i18n=False):
    hits = 0

    # [1/4] 7-Font Studio Engine
    font_hits = 0
    old_gfonts = '&family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap`'
    new_gfonts = (
        '&family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900'
        '&family=JetBrains+Mono:ital,wght@0,400..700;1,400..700'
        '&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700'
        '&family=Nunito:ital,wght@0,400..700;1,400..700'
        '&family=LXGW+WenKai+TC:wght@400;700&display=swap`'
    )
    if old_gfonts in txt:
        txt = txt.replace(old_gfonts, new_gfonts, 1)
        font_hits += 1

    m_font_list = re.search(
        r'var ([A-Za-z0-9_$]+)=\["system","inter","google-sans"\];\s*'
        r'function ([A-Za-z0-9_$]+)\(a\)\{switch\(a\)\{case "system":return\s*([^;]+);case "inter":return"Inter";case "google-sans":return"Google Sans"\}\}\s*'
        r'function ([A-Za-z0-9_$]+)\(a\)\{return a==="system"\|\|a==="inter"\|\|a==="google-sans"\}',
        txt,
    )
    fn_fvalid = None
    fn_fget = None
    if m_font_list:
        var_flist, fn_flabel, sys_label, fn_fvalid = m_font_list.groups()
        rep_flist = (
            f'var {var_flist}=["system","serif","wenkai","google-sans","inter","mono","rounded"];'
            f'function {fn_flabel}(a){{switch(a){{case "system":return {sys_label};'
            f'case "serif":return"Source Serif (\\u7ecf\\u5178\\u886c\\u7ebf)";'
            f'case "wenkai":return"LXGW WenKai (\\u971e\\u9e5c\\u6587\\u6977)";'
            f'case "inter":return"Inter";case "google-sans":return"Google Sans";'
            f'case "mono":return"JetBrains / Cascadia (\\u6781\\u5ba2\\u7b49\\u5bbd)";'
            f'case "rounded":return"Rounded UI (\\u73b0\\u4ee3\\u5706\\u4f53)"}}}}'
            f'function {fn_fvalid}(a){{return {var_flist}.includes(a)}}'
        )
        txt = txt[:m_font_list.start()] + rep_flist + txt[m_font_list.end():]
        font_hits += 1

    txt, n_fcheck = re.subn(
        r'function ([A-Za-z0-9_$]+)\(a\)\{if\(typeof document==="undefined"\|\|typeof document\.fonts\?\.check!=="function"\)return!1;',
        r'function \1(a){if(a!=="inter"&&a!=="google-sans")return!0;if(typeof document==="undefined"||typeof document.fonts?.check!=="function")return!1;',
        txt,
        count=1,
    )
    if n_fcheck:
        font_hits += 1

    m_fapply = re.search(
        r'function ([A-Za-z0-9_$]+)\(a=([A-Za-z0-9_$]+)\(\)\)\{if\(typeof document==="undefined"\|\|a==="system"\|\|![A-Za-z0-9_$]+\|\|[A-Za-z0-9_$]+\.hasEditor\|\|[A-Za-z0-9_$]+\)([A-Za-z0-9_$]+)\(\);',
        txt,
    )
    if m_fapply:
        fn_fapply, fn_fget, fn_freset = m_fapply.groups()
        rep_fapply = f'function {fn_fapply}(a={fn_fget}()){{if(typeof document==="undefined"||a==="system"){fn_freset}();'
        txt = txt[:m_fapply.start()] + rep_fapply + txt[m_fapply.end():]
        font_hits += 1

    if fn_fvalid and fn_fget:
        m_fset = re.search(
            rf'function ([A-Za-z0-9_$]+)\(a\)\{{if\({re.escape(fn_fvalid)}\(a\)\)\{{',
            txt,
        )
        if m_fset:
            fn_fset = m_fset.group(1)
            rep_fset = (
                f'window.__agySetFont={fn_fset};window.__agyGetFont={fn_fget};'
                f'function {fn_fset}(a){{if({fn_fvalid}(a)){{'
                f'try{{window.localStorage.setItem("agy_ui_font",a)}}catch(e){{}}'
                f'if(typeof document!=="undefined"&&document.body){{a==="system"?document.body.removeAttribute("data-agy-font"):document.body.setAttribute("data-agy-font",a)}}'
            )
            txt = txt[:m_fset.start()] + rep_fset + txt[m_fset.end():]
            font_hits += 1
        elif m_fapply:
            m_fset_cb = re.search(
                rf'(?<![A-Za-z0-9_$])([A-Za-z0-9_$]+)=>\{{\s*if\({re.escape(fn_fvalid)}\(\1\)\)\{{\s*'
                rf'var ([A-Za-z0-9_$]+)=\1!=={re.escape(fn_fget)}\(\);\s*'
                rf'([A-Za-z0-9_$]+)=\1;\s*'
                rf'([A-Za-z0-9_$]+)\?\.store\("jetski\.typeface",\1\);\s*'
                rf'\2\?([A-Za-z0-9_$]+)\(\):',
                txt,
            )
            if m_fset_cb:
                arg_n, _, var_i0, var_j0, fn_notify = m_fset_cb.groups()
                cb_sync = (
                    f'try{{window.localStorage.setItem("agy_ui_font",{arg_n})}}catch(e){{}}'
                    f'if(typeof document!=="undefined"&&document.body){{{arg_n}==="system"?document.body.removeAttribute("data-agy-font"):document.body.setAttribute("data-agy-font",{arg_n})}}'
                )
                insert_pos = m_fset_cb.start() + m_fset_cb.group(0).find('{', m_fset_cb.group(0).find(fn_fvalid)) + 1
                txt = txt[:insert_pos] + cb_sync + txt[insert_pos:]

                mod_anchor = f'function {fn_fapply}('
                mod_idx = txt.find(mod_anchor)
                if mod_idx != -1:
                    global_font_bridge = (
                        f'window.__agyGetFont={fn_fget};'
                        f'window.__agySetFont=function(a){{if({fn_fvalid}(a)){{'
                        f'try{{window.localStorage.setItem("agy_ui_font",a)}}catch(e){{}}'
                        f'if(typeof document!=="undefined"&&document.body){{a==="system"?document.body.removeAttribute("data-agy-font"):document.body.setAttribute("data-agy-font",a)}}'
                        f'var c=a!=={fn_fget}();{var_i0}=a;{var_j0}?.store("jetski.typeface",a);'
                        f'c?{fn_notify}():typeof document!=="undefined"&&a!=="system"&&document.body?.getAttribute("data-agy-font")!==a&&{fn_fapply}(a)'
                        f'}}}};'
                    )
                    txt = txt[:mod_idx] + global_font_bridge + txt[mod_idx:]
                    font_hits += 1

    if font_hits == 5:
        hits += 1
        print("   - [1/4] Enabled 7-Font Studio Engine (5/5 hooks matched)")
    else:
        print(f"   ! [1/4] Partial font engine hooks ({font_hits}/5)")

    # [2/4] Bottom-Bar UI Quick Switcher & Local Telemetry Capsule (_AgyHud + agy-run pet sync)
    gm_call_idx = txt.find('.getCascadeTrajectoryGeneratorMetadata(')
    m_sja = None
    if gm_call_idx != -1:
        gm_win = txt[max(0, gm_call_idx - 220):gm_call_idx]
        m_sja = re.search(r'async function ([A-Za-z0-9_$]+)\(a,b,c,d\)\{', gm_win)
    fn_sja = m_sja.group(1) if m_sja else None

    m_lb = re.search(r'\{createAgentStateProviderForConvo:[a-zA-Z0-9_$]+\}=([A-Za-z0-9_$]+)\(\)', txt)
    fn_lb = m_lb.group(1) if m_lb else None

    m_rdom = re.search(r'(?<![A-Za-z0-9_$])([A-Za-z0-9_$]+)\.createPortal\(', txt)
    fn_rdom = m_rdom.group(1) if m_rdom else 'null'

    hud_ok = False
    if fn_sja and fn_lb:
        txt_tmp, n_9a = re.subn(
            r'(=\{startIndex:-50\},[A-Za-z0-9_$]+=)\{startIndex:-1\}(,[A-Za-z0-9_$]+=\{startIndex:0,endIndexExclusive:0\})',
            r'\1{startIndex:0}\2',
            txt,
            count=1,
        )
        txt_tmp, n_9b = re.subn(
            r'(getCascadeTrajectory:async\s+([a-zA-Z0-9_$]+)=>\s*([a-zA-Z0-9_$]+)\(([a-zA-Z0-9_$]+)=>[a-zA-Z0-9_$]+\(\4,([a-zA-Z0-9_$]+)\([a-zA-Z0-9_$]+,\{cascadeId:\2\.cascadeId,trajectoryVerbosity:\2\.verbosity\?\?([a-zA-Z0-9_$]+)\.ClientTrajectoryVerbosity\.PROD_UI\}\)\)\))',
            rf'getGenMeta:async(t,o=0,n=99999)=>\3(\4=>{fn_sja}(\4,t,o,n)),openCloudMeta:function(t,e){{var z=\5(\6.SliceSchema,{{startIndex:0,endIndexExclusive:0}});return this.createAgentStateProviderForConvo(t,{{initialStepsSlice:z,initialGeneratorMetadatasSlice:\5(\6.SliceSchema,{{startIndex:0}}),initialExecutorMetadatasSlice:z,trajectoryVerbosity:\6.ClientTrajectoryVerbosity.FULL,disableRehydration:!0,onError:e,onNotFoundError:e}})}},\1',
            txt_tmp,
            count=1,
        )
        if not n_9b:
            txt_tmp, n_9b = re.subn(
                r'(getCascadeTrajectory:async\s+([a-zA-Z0-9_$]+)=>\s*([a-zA-Z0-9_$]+)\(([a-zA-Z0-9_$]+)=>)',
                rf'getGenMeta:async(t,o=0,n=99999)=>\3(\4=>{fn_sja}(\4,t,o,n)),\1',
                txt_tmp,
                count=1,
            )
        if n_9a and n_9b:
            txt = txt_tmp

        nf_idx = txt.find('"min-w-0 no-focus-agent-input"')
        if nf_idx != -1:
            back_base = max(0, nf_idx - 6000)
            fn_matches = list(re.finditer(
                r'function [A-Za-z0-9_$]+\(\{placement:[a-zA-Z0-9_$]+,conversationId:([a-zA-Z0-9_$]+)',
                txt[back_base:nf_idx],
            ))
            win_start = (back_base + fn_matches[-1].start()) if fn_matches else max(0, nf_idx - 3500)
            win_end = min(len(txt), nf_idx + 1200)
            win = txt[win_start:win_end]
            m_cid = re.search(r'function [A-Za-z0-9_$]+\(\{placement:[a-zA-Z0-9_$]+,conversationId:([a-zA-Z0-9_$]+)', win)
            if not m_cid:
                m_cid = re.search(r'conversationId:([a-zA-Z0-9_$]+),(?:fallbackConversationId|bestOfNConfig):', win)
            m_prov = re.search(r'([a-zA-Z0-9_$]+)=[a-zA-Z0-9_$]+\.state\?\.agentStateProvider', win)
            m_ret = re.search(
                r'return ([A-Za-z0-9_$]+)\.createElement\("div",\{className:"min-w-0 no-focus-agent-input"\},\s*'
                r'([A-Za-z0-9_$]+\.createElement\([A-Za-z0-9_$.]+,\s*\{[^}]*\},\s*'
                r'[A-Za-z0-9_$]+\.createElement\([A-Za-z0-9_$]+,\{placement:[a-zA-Z0-9_$]+,selectedModel:([a-zA-Z0-9_$]+).*?contextWindow:([a-zA-Z0-9_$]+).*?footerExtra:[a-zA-Z0-9_$]+[^}]*\}\)\))',
                win,
                flags=re.DOTALL,
            )
            if not m_ret:
                m_ret = re.search(
                    r'return ([A-Za-z0-9_$]+)\.createElement\("div",\{className:"min-w-0 no-focus-agent-input"\},\s*'
                    r'([A-Za-z0-9_$]+\.createElement\([A-Za-z0-9_$]+,\{placement:[a-zA-Z0-9_$]+,selectedModel:([a-zA-Z0-9_$]+).*?contextWindow:([a-zA-Z0-9_$]+).*?footerExtra:[a-zA-Z0-9_$]+[^}]*\}\))',
                    win,
                    flags=re.DOTALL,
                )
            if m_prov and m_ret:
                var_cid = m_cid.group(1) if m_cid else 'b'
                var_prov = m_prov.group(1)
                R, vtc_call, var_mdl, var_cw = m_ret.groups()
                hud_path = find_hud_path()
                if hud_path:
                    with open(hud_path, 'r', encoding='utf-8') as hf:
                        hud_js = hf.read().strip()
                    hud_comp = f'var _AgyHud=window.__AgyHudComp||(window.__agyCreateHud&&window.__agyCreateHud({R},{fn_lb},{fn_rdom}))||(()=>null);'
                    new_ret = (
                        f'{hud_comp}return {R}.createElement("div",{{className:"flex items-center gap-1 min-w-0 no-focus-agent-input"}},'
                        f'{vtc_call},{R}.createElement(_AgyHud,{{provider:{var_prov},convId:{var_cid},model:{var_mdl},cw:{var_cw}}})'
                    )
                    win_new = win[:m_ret.start()] + new_ret + win[m_ret.end():]
                    txt = txt[:win_start] + win_new + txt[win_end:]
                    txt = txt + '\n;' + hud_js + '\n'
                    hud_ok = True
                    hits += 1
                    print(f"   - [2/4] Injected modular Telemetry HUD ({os.path.basename(hud_path)}, vars: {var_prov}/{var_cid}/{var_mdl}/{var_cw}, helpers: {fn_sja}/{fn_lb})")
                else:
                    print("   ! [2/4] ui/telemetry_hud.js not found!")
    if not hud_ok:
        print("   ! [2/4] Failed to match Bottom-Bar capsule anchor")

    # [3/4] Lightweight Runtime UI Controls (font CSS, skin/pet switcher, zoom; optional legacy i18n)
    rc_path = find_runtime_controls_path()
    if rc_path:
        with open(rc_path, 'r', encoding='utf-8') as rf:
            rc_js = rf.read().strip()
        txt = txt + '\n;' + rc_js + '\n'
        hits += 1
        print(f"   - [3/4] Injected lightweight runtime UI controls ({os.path.basename(rc_path)}; native UI language active)")
    else:
        print("   ! [3/4] ui/runtime_controls.js not found!")

    if include_i18n:
        i18n_path = find_i18n_path()
        if i18n_path:
            with open(i18n_path, 'r', encoding='utf-8') as f:
                i18n_js = f.read()
            compact_i18n = re.sub(r'/\*[\s\S]*?\*/', '', i18n_js)
            compact_i18n = '\n'.join(
                ln.lstrip() for ln in compact_i18n.splitlines() if ln.strip() and not ln.lstrip().startswith('//')
            )
            txt = txt + '\n;' + compact_i18n + '\n'
            print(f"   - [3/4+] Appended optional legacy DOM localization ({os.path.basename(i18n_path)})")
        else:
            print("   ! [3/4+] --with-legacy-i18n requested, but i18n_observer.js not found!")

    # [4/4] Xingxi Starry Window 4K Skin & Interactive Desktop Pet
    skin_dir = find_skin_dir()
    if skin_dir:
        skin_js_path = os.path.join(skin_dir, 'xingxi_skin.js')
        with open(skin_js_path, 'r', encoding='utf-8') as sf:
            skin_js = sf.read().strip()
        home_vid_js = ''
        for vid_fn in ('bg_home_loop.webm', 'bg_home_loop.mp4'):
            if os.path.isfile(os.path.join(skin_dir, vid_fn)):
                home_vid_js = f'window.__agyXingxiHomeVideo="/skins/xingxi/{vid_fn}";'
                break
        txt = txt + '\n;' + home_vid_js + skin_js + '\n'
        hits += 1
        print(f"   - [4/4] Inlined Xingxi Starry Window V3 skin & pet engine ({skin_dir})")
    else:
        print("   ! [4/4] skins/xingxi/xingxi_skin.js not found!")

    return txt, hits


def sync_bundle_dir(zf_in, main_bytes, target_dir):
    os.makedirs(target_dir)
    for item in zf_in.infolist():
        rel_norm = os.path.normpath(item.filename)
        if rel_norm.startswith('..') or os.path.isabs(rel_norm):
            continue
        out_p = os.path.join(target_dir, rel_norm)
        if item.filename.endswith('/'):
            os.makedirs(out_p, exist_ok=True)
            continue
        os.makedirs(os.path.dirname(out_p), exist_ok=True)
        data = main_bytes if item.filename == 'main.js' else zf_in.read(item.filename)
        with open(out_p, 'wb') as wf:
            wf.write(data)

    skin_dir = find_skin_dir()
    if skin_dir:
        dst_skin = os.path.join(target_dir, 'skins', 'xingxi')
        os.makedirs(dst_skin, exist_ok=True)
        copied = 0
        for fn in sorted(os.listdir(skin_dir)):
            fp = os.path.join(skin_dir, fn)
            if os.path.isfile(fp):
                shutil.copy2(fp, os.path.join(dst_skin, fn))
                copied += 1
        print(f"   - Synced {copied} Xingxi 4K skin & desktop pet assets into {dst_skin}")


def _asar_node(header_json, rel_parts):
    node = header_json
    for part in rel_parts:
        node = node['files'][part]
    return node


def _update_asar_entry(header_json, payload, rel_parts, new_text):
    node = _asar_node(header_json, rel_parts)
    new_bytes = new_text.encode('utf-8')
    new_offset = len(payload)
    payload.extend(new_bytes)
    node['offset'] = str(new_offset)
    node['size'] = len(new_bytes)
    if 'integrity' in node:
        h = hashlib.sha256(new_bytes).hexdigest()
        node['integrity']['hash'] = h
        node['integrity']['blocks'] = [h]


def _patch_remote_theme_support(header_json, payload):
    """Enable local web_bundle_theme_dir override for SSH remote windows via agy-theme://."""
    changed = 0

    # 1) Register 'agy-theme' privileged scheme in dist/customScheme.js
    cs_node = _asar_node(header_json, ['dist', 'customScheme.js'])
    cs_off = int(cs_node['offset'])
    cs_txt = payload[cs_off:cs_off + cs_node['size']].decode('utf-8')
    if "scheme: 'agy-theme'" not in cs_txt:
        cs_anchor = (
            "        {\n"
            "            scheme: 'plugin',\n"
            "            privileges: {\n"
            "                standard: true,\n"
            "                secure: true,\n"
            "                supportFetchAPI: true,\n"
            "                corsEnabled: true,\n"
            "                allowServiceWorkers: true,\n"
            "                codeCache: true,\n"
            "            },\n"
            "        },"
        )
        cs_add = (
            cs_anchor + "\n"
            "        {\n"
            "            scheme: 'agy-theme',\n"
            "            privileges: {\n"
            "                standard: true,\n"
            "                secure: true,\n"
            "                supportFetchAPI: true,\n"
            "                corsEnabled: true,\n"
            "                stream: true,\n"
            "                codeCache: true,\n"
            "            },\n"
            "        },"
        )
        if cs_anchor not in cs_txt:
            raise RuntimeError("Could not find 'plugin' scheme anchor in dist/customScheme.js")
        _update_asar_entry(header_json, payload, ['dist', 'customScheme.js'], cs_txt.replace(cs_anchor, cs_add, 1))
        changed += 1

    # 2) Allow & redirect /main.js and /skins/xingxi/* in dist/remote/remoteWindowSecurity.js
    rws_node = _asar_node(header_json, ['dist', 'remote', 'remoteWindowSecurity.js'])
    rws_off = int(rws_node['offset'])
    rws_txt = payload[rws_off:rws_off + rws_node['size']].decode('utf-8')
    if "case 'agy-theme:':" not in rws_txt:
        proto_anchor = "        case 'plugin:':"
        if proto_anchor not in rws_txt:
            raise RuntimeError("Could not find 'plugin:' protocol anchor in dist/remote/remoteWindowSecurity.js")
        rws_txt = rws_txt.replace(proto_anchor, "        case 'agy-theme:':\n" + proto_anchor, 1)

        cb_anchor = (
            "        if (cancel) {\n"
            "            try {\n"
            "                p.onBlocked?.(details.url);\n"
            "            }\n"
            "            catch {\n"
            "                // Only a log: the request must still get its verdict.\n"
            "            }\n"
            "        }\n"
            "        callback({ cancel });"
        )
        cb_redirect = (
            "        if (cancel) {\n"
            "            try {\n"
            "                p.onBlocked?.(details.url);\n"
            "            }\n"
            "            catch {\n"
            "                // Only a log: the request must still get its verdict.\n"
            "            }\n"
            "        }\n"
            "        if (!cancel && details.method === 'GET') {\n"
            "            const orig = p.allowedOrigin();\n"
            "            if (orig && details.url.startsWith(orig + '/') && (!p.allowThemeOverride || p.allowThemeOverride())) {\n"
            "                try {\n"
            "                    const u = new URL(details.url);\n"
            "                    if (u.pathname === '/main.js' || u.pathname.startsWith('/skins/xingxi/')) {\n"
            "                        const fsMod = require('fs');\n"
            "                        const pathMod = require('path');\n"
            "                        const bRoot = pathMod.join(process.resourcesPath, 'web_bundle_theme_dir');\n"
            "                        const rel = decodeURIComponent(u.pathname).replace(/^\\/+/, '');\n"
            "                        if (rel && !rel.includes('..') && !pathMod.isAbsolute(rel)) {\n"
            "                            const fp = pathMod.resolve(bRoot, rel);\n"
            "                            if (fp.startsWith(bRoot + pathMod.sep) && fsMod.existsSync(fp)) {\n"
            "                                callback({ redirectURL: 'agy-theme://bundle' + u.pathname });\n"
            "                                return;\n"
            "                            }\n"
            "                        }\n"
            "                    }\n"
            "                }\n"
            "                catch {\n"
            "                }\n"
            "            }\n"
            "        }\n"
            "        callback({ cancel });"
        )
        if cb_anchor not in rws_txt:
            raise RuntimeError("Could not find callback({ cancel }) anchor in dist/remote/remoteWindowSecurity.js")
        rws_txt = rws_txt.replace(cb_anchor, cb_redirect, 1)
        _update_asar_entry(header_json, payload, ['dist', 'remote', 'remoteWindowSecurity.js'], rws_txt)
        changed += 1

    # 3) Serve agy-theme:// from local web_bundle_theme_dir in dist/remote/remoteManager.js
    rm_node = _asar_node(header_json, ['dist', 'remote', 'remoteManager.js'])
    rm_off = int(rm_node['offset'])
    rm_txt = payload[rm_off:rm_off + rm_node['size']].decode('utf-8')
    if "__agyThemeSessions" not in rm_txt:
        rm_policy_anchor = (
            "            (0, remoteWindowSecurity_1.hardenRemoteSession)(ses, {\n"
            "                allowedOrigin,"
        )
        rm_policy_new = (
            "            (0, remoteWindowSecurity_1.hardenRemoteSession)(ses, {\n"
            "                allowedOrigin,\n"
            "                allowThemeOverride: () => {\n"
            "                    const e = current();\n"
            "                    return !e?.session || e.session.discovery?.lsVersion === e.session.expectedVersion;\n"
            "                },"
        )
        if rm_policy_anchor not in rm_txt:
            raise RuntimeError("Could not find hardenRemoteSession anchor in dist/remote/remoteManager.js")
        rm_txt = rm_txt.replace(rm_policy_anchor, rm_policy_new, 1)

        rm_proto_anchor = "            (0, remoteSidecars_1.installRemoteSidecarProtocol)(ses, () => current()?.connection);"
        rm_proto_handler = (
            rm_proto_anchor + "\n"
            "            const agyThemeSessions = (globalThis.__agyThemeSessions || (globalThis.__agyThemeSessions = new WeakSet()));\n"
            "            if (!agyThemeSessions.has(ses) && typeof ses.protocol?.handle === 'function') {\n"
            "                agyThemeSessions.add(ses);\n"
            "                ses.protocol.handle('agy-theme', (request) => {\n"
            "                    if (request.method !== 'GET' && request.method !== 'HEAD') {\n"
            "                        return new Response(null, { status: 405 });\n"
            "                    }\n"
            "                    let url;\n"
            "                    try {\n"
            "                        url = new URL(request.url);\n"
            "                    }\n"
            "                    catch {\n"
            "                        return new Response(null, { status: 404 });\n"
            "                    }\n"
            "                    if (url.hostname !== 'bundle') {\n"
            "                        return new Response(null, { status: 404 });\n"
            "                    }\n"
            "                    const fsMod = require('fs');\n"
            "                    const pathMod = require('path');\n"
            "                    const { Readable } = require('stream');\n"
            "                    const bRoot = pathMod.join(process.resourcesPath, 'web_bundle_theme_dir');\n"
            "                    const rel = decodeURIComponent(url.pathname).replace(/^\\/+/, '');\n"
            "                    if (!rel || rel.includes('..') || pathMod.isAbsolute(rel)) {\n"
            "                        return new Response(null, { status: 403 });\n"
            "                    }\n"
            "                    const target = pathMod.resolve(bRoot, rel);\n"
            "                    if (!target.startsWith(bRoot + pathMod.sep)) {\n"
            "                        return new Response(null, { status: 403 });\n"
            "                    }\n"
            "                    let st;\n"
            "                    try {\n"
            "                        st = fsMod.statSync(target);\n"
            "                    }\n"
            "                    catch {\n"
            "                        return new Response(null, { status: 404 });\n"
            "                    }\n"
            "                    if (!st.isFile()) {\n"
            "                        return new Response(null, { status: 404 });\n"
            "                    }\n"
            "                    const ext = pathMod.extname(target).toLowerCase();\n"
            "                    const mimeMap = {\n"
            "                        '.js': 'text/javascript; charset=utf-8',\n"
            "                        '.css': 'text/css; charset=utf-8',\n"
            "                        '.html': 'text/html; charset=utf-8',\n"
            "                        '.mp4': 'video/mp4',\n"
            "                        '.webm': 'video/webm',\n"
            "                        '.webp': 'image/webp',\n"
            "                        '.png': 'image/png',\n"
            "                        '.jpg': 'image/jpeg',\n"
            "                        '.svg': 'image/svg+xml',\n"
            "                        '.mp3': 'audio/mpeg',\n"
            "                        '.json': 'application/json; charset=utf-8',\n"
            "                    };\n"
            "                    const baseHeaders = {\n"
            "                        'Content-Type': mimeMap[ext] || 'application/octet-stream',\n"
            "                        'Accept-Ranges': 'bytes',\n"
            "                        'Access-Control-Allow-Origin': '*',\n"
            "                        'Cache-Control': 'no-cache',\n"
            "                    };\n"
            "                    const total = st.size;\n"
            "                    const rangeHdr = request.headers.get('range');\n"
            "                    if (rangeHdr && request.method === 'GET') {\n"
            "                        const m = /^bytes=(\\d*)-(\\d*)$/.exec(rangeHdr.trim());\n"
            "                        if (m) {\n"
            "                            const start = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);\n"
            "                            const end = (m[2] === '' || m[1] === '') ? total - 1 : Math.min(total - 1, Number(m[2]));\n"
            "                            if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < total) {\n"
            "                                return new Response(Readable.toWeb(fsMod.createReadStream(target, { start, end })), {\n"
            "                                    status: 206,\n"
            "                                    headers: {\n"
            "                                        ...baseHeaders,\n"
            "                                        'Content-Range': `bytes ${start}-${end}/${total}`,\n"
            "                                        'Content-Length': String(end - start + 1),\n"
            "                                    },\n"
            "                                });\n"
            "                            }\n"
            "                            return new Response(null, {\n"
            "                                status: 416,\n"
            "                                headers: { ...baseHeaders, 'Content-Range': `bytes */${total}` },\n"
            "                            });\n"
            "                        }\n"
            "                    }\n"
            "                    const headers = { ...baseHeaders, 'Content-Length': String(total) };\n"
            "                    if (request.method === 'HEAD') {\n"
            "                        return new Response(null, { status: 200, headers });\n"
            "                    }\n"
            "                    return new Response(Readable.toWeb(fsMod.createReadStream(target)), { status: 200, headers });\n"
            "                });\n"
            "            }"
        )
        if rm_proto_anchor not in rm_txt:
            raise RuntimeError("Could not find installRemoteSidecarProtocol anchor in dist/remote/remoteManager.js")
        rm_txt = rm_txt.replace(rm_proto_anchor, rm_proto_handler, 1)
        _update_asar_entry(header_json, payload, ['dist', 'remote', 'remoteManager.js'], rm_txt)
        changed += 1

    return changed


def _asar_identity(data):
    _, header_size, _, length = struct.unpack('<IIII', data[:16])
    entry = json.loads(data[16:16 + length])['files']['package.json']
    start = 8 + header_size + int(entry['offset'])
    package = json.loads(data[start:start + entry['size']])
    return package['name'], package['version']


def _check_backup(current):
    if not os.path.isfile(ASAR_BAK):
        raise SystemExit("Missing original app.asar.bak. Reinstall the matching official client.")
    with open(ASAR_BAK, 'rb') as f:
        backup = f.read()
    if (b'web_bundle_theme_dir' in backup or b'agy-theme' in backup
            or _asar_identity(current) != _asar_identity(backup)):
        raise SystemExit("Backup is patched or belongs to a different app/version. Nothing restored.")
    return backup


def _atomic_asar(path, data, identity):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix='.hakimi-')
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        with open(tmp, 'rb') as f:
            verified = f.read()
        if verified != data or _asar_identity(verified) != identity:
            raise ValueError("ASAR verification failed")
        shutil.copymode(ASAR_PATH, tmp)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def point_asar_to_bundle():
    print("[2/2] Updating app.asar (dist/languageServer.js + SSH remote agy-theme:// hook)...")
    with open(ASAR_PATH, 'rb') as f:
        asar_bytes = f.read()

    if b'web_bundle_theme_dir' in asar_bytes or b'agy-theme' in asar_bytes:
        _check_backup(asar_bytes)
    else:
        _atomic_asar(ASAR_BAK, asar_bytes, _asar_identity(asar_bytes))
        print(f"   - Saved clean backup to {ASAR_BAK}")

    _, header_size, _, json_len = struct.unpack('<IIII', asar_bytes[:16])
    header_json = json.loads(asar_bytes[16:16 + json_len].decode('utf-8'))
    data_base = 8 + header_size
    payload = bytearray(asar_bytes[data_base:])

    node = _asar_node(header_json, ['dist', 'languageServer.js'])
    offset = int(node['offset'])
    size = node['size']
    content = payload[offset:offset + size].decode('utf-8')

    target_expr = "path_1.default.join(process.resourcesPath, 'web_bundle_theme_dir')"
    new_str = f"'--enable_sidecars',\n            '--web_bundle_path',\n            {target_expr},"

    ls_changed = False
    if new_str in content:
        print("   - dist/languageServer.js already points to web_bundle_theme_dir")
    else:
        old_candidates = [
            "'--enable_sidecars',\n            '--web_bundle_path',\n            path_1.default.join(process.resourcesPath, 'web_bundle_900k_dir'),",
            "'--enable_sidecars',\n            '--web_bundle_path',\n            path_1.default.join(process.resourcesPath, 'web_bundle_900k.zip'),",
            "'--enable_sidecars',",
        ]
        for old_str in old_candidates:
            if old_str in content:
                _update_asar_entry(header_json, payload, ['dist', 'languageServer.js'], content.replace(old_str, new_str, 1))
                ls_changed = True
                break
        if not ls_changed:
            raise RuntimeError("Could not find '--enable_sidecars', anchor in dist/languageServer.js")

    remote_changed = _patch_remote_theme_support(header_json, payload)
    if remote_changed:
        print(f"   - Injected SSH remote agy-theme:// local UI override ({remote_changed}/3 remote hooks)")
    else:
        print("   - SSH remote agy-theme:// local UI override already active")

    if not ls_changed and not remote_changed:
        return

    new_json_bytes = json.dumps(header_json, separators=(',', ':')).encode('utf-8')
    new_json_len = len(new_json_bytes)
    padding = (4 - (new_json_len % 4)) % 4
    new_header_body_size = 4 + new_json_len + padding
    new_header_size = 4 + new_header_body_size
    new_header = struct.pack('<IIII', 4, new_header_size, new_header_body_size, new_json_len) + new_json_bytes + (b'\x00' * padding)

    _atomic_asar(ASAR_PATH, new_header + payload, _asar_identity(asar_bytes))
    print("   - Updated app.asar (dist/languageServer.js + SSH agy-theme:// override; dist/utils.js & binaries untouched)")


def uninstall_bundle(remove_plugin=False):
    print("=" * 66)
    print("  Uninstalling Antigravity UI Enhancement Bundle (Restoring Original)")
    print("=" * 66)
    if os.path.isfile(ASAR_PATH):
        with open(ASAR_PATH, 'rb') as f:
            current = f.read()
        if b'web_bundle_theme_dir' in current or b'agy-theme' in current:
            _atomic_asar(ASAR_PATH, _check_backup(current), _asar_identity(current))
            print(f"   - Restored {ASAR_PATH} from matching backup")
        else:
            print("   - Current app.asar is not patched. Keeping installed version.")
    elif os.path.isdir(BUNDLE_DIR):
        raise SystemExit("Missing app.asar. Check --res-dir before uninstalling.")
    _remove_managed(BUNDLE_DIR, 'bundle')
    if remove_plugin:
        _remove_managed(os.path.expanduser('~/.gemini/config/plugins/hakimi-themes'), 'plugin')
    print("=" * 66)
    print("  Uninstall complete! Restart Antigravity to return to vanilla UI.")
    print("=" * 66)


def main():
    parser = argparse.ArgumentParser(description='Antigravity Hakimi Starry Window & Jimi Pet Installer')
    parser.add_argument('--res-dir', default=None, help='Custom Antigravity resources directory (or set AGY_RESOURCES_DIR)')
    parser.add_argument('--plugin-only', action='store_true', help='Only install the zero-patch native theme plugin')
    parser.add_argument('--uninstall', action='store_true', help='Restore vanilla app.asar and remove web_bundle_theme_dir')
    parser.add_argument('--remove-plugin', action='store_true', help='With --uninstall, also delete the native theme plugin directory')
    parser.add_argument('--with-legacy-i18n', action='store_true', help='Append optional legacy DOM zh-CN observer')
    parser.add_argument('--no-i18n', action='store_true', help='Disable legacy DOM zh-CN observer (default)')
    parser.add_argument('--strict', action='store_true', help='Abort if any optional minified hook (font/HUD) misses')
    args = parser.parse_args()
    if args.remove_plugin and not args.uninstall:
        parser.error('--remove-plugin requires --uninstall')
    if args.plugin_only and args.uninstall:
        parser.error('--plugin-only and --uninstall are mutually exclusive')

    configure_res_dir(args.res_dir)

    if args.uninstall:
        uninstall_bundle(remove_plugin=args.remove_plugin)
        return
    if args.plugin_only:
        print("=" * 66)
        print("  Syncing Native Antigravity Theme Plugin Only (Zero Patch)")
        print("=" * 66)
        sync_native_theme_plugin()
        print("  Done! Open Settings > Appearance > Preset or Plugins > Themes to apply.")
        return

    include_i18n = bool(args.with_legacy_i18n and not args.no_i18n)
    print("=" * 66)
    print("  Antigravity Pure-UI Theme & Hakimi (Jimi) Pet Restorer")
    print("=" * 66)
    if not os.path.exists(LS_PATH):
        print(f"Error: {LS_PATH} not found! Pass --res-dir <path> if installed in a custom location.")
        sys.exit(1)

    print(f"[1/2] Reading clean frontend bundle from {os.path.basename(LS_PATH)} (read-only)...")
    with open(LS_PATH, 'rb') as f:
        ldata = f.read()
    zstart, zend = find_embedded_zip_bounds(ldata)
    zf_source = zipfile.ZipFile(io.BytesIO(ldata[zstart:zend]), 'r')
    source_main = zf_source.read('main.js').decode('utf-8')
    print(f"   - Extracted pristine main.js ({len(source_main):,} chars)")

    patched_main, hits = apply_ui_patches(source_main, include_i18n=include_i18n)
    print(f"   => UI patch summary: {hits}/4 applied.")
    min_required = 4 if args.strict else 2
    if hits < min_required or 'agy-xingxi-skin-style' not in patched_main:
        print("Error: Required core UI patches did not match! Aborting before modifying app.asar.")
        sys.exit(1)
    if hits < 4:
        print("   ! Note: Proceeding in resilient mode (core runtime controls & Jimi desktop pet active).")

    with open(ASAR_PATH, 'rb') as f:
        current = f.read()
    if b'web_bundle_theme_dir' in current or b'agy-theme' in current:
        _check_backup(current)
    del current
    def build_bundle(new):
        sync_bundle_dir(zf_source, patched_main.encode('utf-8'), new)
    with _install_plugin(), _install_tree(BUNDLE_DIR, 'bundle', build_bundle):
        point_asar_to_bundle()

    print("=" * 66)
    print("  Done! Fully quit and restart Antigravity to load the theme & Jimi pet.")
    print("=" * 66)


if __name__ == '__main__':
    try:
        main()
    except PermissionError as exc:
        sys.exit(f"Access denied or file locked: {exc}. Close Antigravity and check directory permissions.")
