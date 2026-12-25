/* Antigravity 2.0 Lightweight Runtime UI Controls (7-Font CSS, Skin/Pet Mode & Zoom)
 * Zero DOM text mutation / zero body MutationObserver — designed to pair cleanly with native i18n.
 */
(function () {
  if (window.__agyRuntimeControlsInstalled) return;
  window.__agyRuntimeControlsInstalled = true;

  const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");

  let curBgFx = "xingxi";
  let curZoom = 100;
  let curFont = "";

  try {
    const sX = localStorage.getItem("agy_xingxi_skin");
    const sP = localStorage.getItem("agy_xingxi_pet_only");
    const sT = localStorage.getItem("agy_xingxi_tone");
    const sB = localStorage.getItem("agy_ui_bgfx");
    if (sB === "pet-only" || (sX === "off" && sP === "1")) {
      curBgFx = "pet-only";
    } else if (sX === "off") {
      curBgFx = "none";
    } else if (sT === "auto" || sB === "xingxi-auto") {
      curBgFx = "xingxi-auto";
    } else {
      curBgFx = sT === "night" || sB === "xingxi-night" ? "xingxi-night" : "xingxi";
    }
    const sZ = Number(localStorage.getItem("agy_ui_zoom"));
    if (sZ >= 85 && sZ <= 125) curZoom = sZ;
    const sF = localStorage.getItem("agy_ui_font");
    if (sF) curFont = sF;
  } catch (e) {}

  const BG_MODES = [
    { id: "xingxi", label: "基米全套·昼窗", labelEn: "Jimi Full · Day", icon: "☀" },
    { id: "xingxi-night", label: "基米全套·夜幕", labelEn: "Jimi Full · Night", icon: "☾" },
    { id: "xingxi-auto", label: "基米全套·随系统", labelEn: "Jimi Full · Auto", icon: "◐" },
    { id: "pet-only", label: "仅基米·随原生", labelEn: "Jimi Pet · Native", icon: "🐾" },
    { id: "none", label: "纯净原生模式", labelEn: "Vanilla Native", icon: "○" }
  ];

  const FONT_MODES = [
    { id: "system", label: "系统默认", labelEn: "System UI", desc: "System UI" },
    { id: "serif", label: "经典衬线", labelEn: "Classic Serif", desc: "Serif" },
    { id: "wenkai", label: "霞鹜文楷", labelEn: "LXGW WenKai", desc: "WenKai" },
    { id: "google-sans", label: "Google Sans", labelEn: "Google Sans", desc: "Modern" },
    { id: "inter", label: "Inter", labelEn: "Inter", desc: "Clean" },
    { id: "mono", label: "极客等宽", labelEn: "JetBrains Mono", desc: "Mono" },
    { id: "rounded", label: "现代圆体", labelEn: "Rounded UI", desc: "Rounded" }
  ];

  function injectFontCss() {
    if (document.getElementById("agy-custom-theme-style")) return;
    const s = document.createElement("style");
    s.id = "agy-custom-theme-style";
    s.textContent =
      `body[data-agy-font="serif"],body[data-agy-font="serif"] .font-sans{--font-sans:"Source Serif 4","New York","Iowan Old Style","Charter","Georgia","Noto Serif CJK SC","Source Han Serif SC","Songti SC","STZhongsong","PingFang SC","Microsoft YaHei UI",serif;font-family:var(--font-sans)!important}` +
      `body[data-agy-font="wenkai"],body[data-agy-font="wenkai"] .font-sans{--font-sans:"LXGW WenKai","LXGW WenKai Screen","LXGW WenKai TC","Kaiti SC","STKaiti","KaiTi","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",serif;font-family:var(--font-sans)!important}` +
      `body[data-agy-font="mono"],body[data-agy-font="mono"] .font-sans{--font-sans:"JetBrains Mono","Cascadia Code","Cascadia Mono","SF Mono","Menlo","Monaco","Consolas","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",monospace;font-family:var(--font-sans)!important}` +
      `body[data-agy-font="rounded"],body[data-agy-font="rounded"] .font-sans{--font-sans:"SF Pro Rounded",ui-rounded,"Nunito","Quicksand","Hiragino Maru Gothic ProN","YouYuan","PingFang SC","Microsoft YaHei UI","Segoe UI",sans-serif;font-family:var(--font-sans)!important}` +
      `[data-testid="agy-telemetry-hud"],[data-testid="agy-telemetry-hud"] *,[data-testid="agy-telemetry-hud-pop"],[data-testid="agy-telemetry-hud-pop"] *{font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei UI",sans-serif!important}` +
      `[data-testid="agy-telemetry-hud"] .font-mono,[data-testid="agy-telemetry-hud"] .font-mono *,[data-testid="agy-telemetry-hud-pop"] .font-mono,[data-testid="agy-telemetry-hud-pop"] .font-mono *{font-family:"JetBrains Mono","Cascadia Mono","SF Mono",Menlo,Consolas,monospace!important}` +
      `[data-testid="agy-telemetry-hud"] button:focus,[data-testid="agy-telemetry-hud"] button:focus-visible,[data-testid="agy-telemetry-hud-pop"] button:focus,[data-testid="agy-telemetry-hud-pop"] button:focus-visible{outline:none!important;box-shadow:none!important}`;
    document.head.appendChild(s);
  }

  function applyViewportPrefs() {
    if (!document.body) return;
    injectFontCss();
    document.body.setAttribute("data-agy-bgfx", curBgFx);
    const rootStyle = document.documentElement.style;
    if (curZoom !== 100) {
      const targetFs = `${curZoom}%`;
      const targetScale = String(curZoom / 100);
      document.documentElement.dataset.agyZoomScale = "1";
      if (rootStyle.fontSize !== targetFs) rootStyle.fontSize = targetFs;
      if (rootStyle.getPropertyValue("--app-font-scale") !== targetScale) rootStyle.setProperty("--app-font-scale", targetScale);
    } else if (document.documentElement.dataset.agyZoomScale === "1") {
      delete document.documentElement.dataset.agyZoomScale;
      if (rootStyle.fontSize && rootStyle.fontSize.endsWith("%")) rootStyle.fontSize = "";
      rootStyle.removeProperty("--app-font-scale");
    }
    if (curFont && !document.body.hasAttribute("data-agy-font") && curFont !== "system") {
      document.body.setAttribute("data-agy-font", curFont);
    }
  }

  window.__agyGetModHint = () => (IS_MAC ? "\u2325" : "Alt+");
  window.__agyIsNativeZh = () => {
    try {
      const ui = (globalThis.chrome?.i18n?.getUILanguage?.() || document.documentElement?.lang || "").toLowerCase();
      return ui.startsWith("zh");
    } catch (e) {
      return false;
    }
  };

  window.__agyGetBgFx = () => BG_MODES.find((m) => m.id === curBgFx) || BG_MODES[0];
  window.__agyGetBgFxList = () => BG_MODES;
  window.__agySetBgFxMode = (id) => {
    const found = BG_MODES.find((m) => m.id === id) || BG_MODES[BG_MODES.length - 1];
    curBgFx = found.id;
    try { localStorage.setItem("agy_ui_bgfx", curBgFx); } catch (e) {}
    if (curBgFx === "xingxi" || curBgFx === "xingxi-night" || curBgFx === "xingxi-auto") {
      const tone = curBgFx === "xingxi-auto" ? "auto" : (curBgFx === "xingxi-night" ? "night" : "day");
      if (window.__agySetXingxiTone) window.__agySetXingxiTone(tone);
      else if (window.__agySetXingxiSkin) window.__agySetXingxiSkin(true);
    } else if (curBgFx === "pet-only") {
      if (window.__agySetXingxiPetOnly) window.__agySetXingxiPetOnly(true);
      else if (window.__agySetXingxiSkin) window.__agySetXingxiSkin(false);
    } else {
      if (window.__agySetXingxiSkin) window.__agySetXingxiSkin(false);
    }
    applyViewportPrefs();
    return found;
  };
  window.__agyCycleBgFx = () =>
    window.__agySetBgFxMode(BG_MODES[(BG_MODES.findIndex((m) => m.id === curBgFx) + 1) % BG_MODES.length].id);

  window.addEventListener("agy-xingxi-change", (e) => {
    const d = e.detail;
    if (d && typeof d === "object") {
      if (d.petOnly && !d.enabled) {
        curBgFx = "pet-only";
      } else if (!d.enabled) {
        curBgFx = "none";
      } else {
        curBgFx = d.tonePref === "auto" ? "xingxi-auto" : (d.tone === "night" ? "xingxi-night" : "xingxi");
      }
    } else {
      curBgFx = d ? "xingxi" : "none";
    }
    try { localStorage.setItem("agy_ui_bgfx", curBgFx); } catch (err) {}
    applyViewportPrefs();
  });

  window.__agyGetFontInfo = () => {
    const cur = (window.__agyGetFont && window.__agyGetFont()) || document.body?.getAttribute("data-agy-font") || curFont || "system";
    return FONT_MODES.find((f) => f.id === cur) || FONT_MODES[0];
  };
  window.__agyGetFontList = () => FONT_MODES;
  window.__agySetFontMode = (id) => {
    const next = FONT_MODES.find((f) => f.id === id) || FONT_MODES[0];
    curFont = next.id;
    try { localStorage.setItem("agy_ui_font", curFont); } catch (e) {}
    if (window.__agySetFont) window.__agySetFont(next.id);
    if (document.body) {
      if (next.id === "system") document.body.removeAttribute("data-agy-font");
      else document.body.setAttribute("data-agy-font", next.id);
    }
    return next;
  };
  window.__agyCycleFont = () =>
    window.__agySetFontMode(FONT_MODES[(FONT_MODES.findIndex((f) => f.id === window.__agyGetFontInfo().id) + 1) % FONT_MODES.length].id);

  window.__agyGetZoom = () => curZoom;
  window.__agyStepZoom = (delta) => {
    curZoom = delta === 0 ? 100 : Math.max(90, Math.min(115, curZoom + delta));
    try { localStorage.setItem("agy_ui_zoom", String(curZoom)); } catch (e) {}
    applyViewportPrefs();
    return curZoom;
  };

  function initRuntimeControls() {
    if (!window.__agyXingxiInstalled && !document.getElementById("agy-xingxi-js")) {
      const xs = document.createElement("script");
      xs.id = "agy-xingxi-js";
      xs.defer = true;
      xs.src = "/skins/xingxi/xingxi_skin.js";
      document.head.appendChild(xs);
    }
    applyViewportPrefs();

    let lastDocLang = document.documentElement.lang || "";
    new MutationObserver((ms) => {
      for (let i = 0; i < ms.length; i++) {
        const attr = ms[i].attributeName;
        if (attr === "style" && curZoom !== 100) {
          const rs = document.documentElement.style;
          if (rs.fontSize === "16px" || !rs.fontSize) rs.fontSize = `${curZoom}%`;
          const sc = String(curZoom / 100);
          if (rs.getPropertyValue("--app-font-scale") !== sc) rs.setProperty("--app-font-scale", sc);
        } else if (attr === "lang") {
          const nextLang = document.documentElement.lang || "";
          if (nextLang !== lastDocLang) {
            lastDocLang = nextLang;
            window.dispatchEvent(new CustomEvent("agy-lang-change", { detail: nextLang }));
          }
        }
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["style", "lang"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initRuntimeControls);
  else initRuntimeControls();
})();
