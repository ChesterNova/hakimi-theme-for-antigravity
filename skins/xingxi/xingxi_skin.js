/**
 * Antigravity 2.0 — 「哈基米·星窗 (Hakimi Starry Window)」4K 双色域毛玻璃定制皮肤 + 「基米 (Jimi)」灵动互动桌宠引擎 (V3.2)
 *
 * 特性：
 * 1. 昼/夜双色域 4K 场景感知壁纸（☀️ 基米·昼窗 / 🌙 基米·夜幕，Alt+N 秒切；新建对话 -> 4K 异色瞳动态/原画星窗；对话 -> 柔雾虚化；设置 -> 右上角淡影）
 * 2. 内置浏览器视口透明挖空穿透（自动识别 data-has-browser-hole，左栏保留 4K 星窗毛玻璃、右栏完整透出实时网页）
 * 3. 全套浅/深色语法高亮与 Diff 接管（彻底解决原生深色模式下代码块白底白字不可读问题）
 * 4. 双缓冲零闪断透明 WebM (VP9 Alpha) 十二动作桌宠引擎：
 *    - 拖拽拎起悬空晃腿 (drag_dangle + 单次软萌惊呼) 与输入框窗台磁吸落位
 *    - 姿态自适应三段式碰撞热区：点头顶/猫耳随机触发温柔摸头杀 (lying_headpat) 或星芒施法 (lying_spell)；点身体触发经典三连跳
 *    - 静置 3 分钟自动进入困倦入睡 (sleep_in) -> 闭眼熟睡星光泡泡循环 (sleep_loop)，点击或运行任务即时唤醒
 *    - Agent 运行等待人工审批 (Allow/Approve/Proceed) 时触发歪头问号提醒 (stand_alert)
 *    - 隐藏桌宠后自动在输入框右上角保留迷你「猫耳星徽书签」，一键唤回跃上窗台
 *    - 事件驱动 + dt 帧率无关插值 + 后台/隐藏零解码休眠，高刷屏静止态接近 0% CPU 占用
 */
(function () {
  if (window.__agyXingxiInstalled) return;
  window.__agyXingxiInstalled = true;

  const BASE = "/skins/xingxi";
  const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
  const MOD_HINT = IS_MAC ? "\u2325" : "Alt+";
  const SYS_DARK_MQL = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const REDUCED_MOTION_MQL = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  const CLIPS = {
    lying_idle:    { url: `${BASE}/pet_lying_idle.webm`,    loop: true,  posture: "lying",    hasAudio: false, gain: 0.0 },
    lying_coding:  { url: `${BASE}/pet_lying_coding.webm`,  loop: true,  posture: "lying",    hasAudio: false, gain: 0.0 },
    lying_headpat: { url: `${BASE}/pet_lying_headpat.webm`, loop: false, posture: "lying",    hasAudio: true,  gain: 0.56 },
    lying_spell:   { url: `${BASE}/pet_lying_spell.webm`,   loop: false, posture: "lying",    hasAudio: true,  gain: 0.60 },
    sleep_in:      { url: `${BASE}/pet_sleep_in.webm`,      loop: false, posture: "lying",    hasAudio: true,  gain: 0.68 },
    sleep_loop:    { url: `${BASE}/pet_sleep_loop.webm`,    loop: true,  posture: "lying",    hasAudio: false, gain: 0.0 },
    jump_up:       { url: `${BASE}/pet_jump_up.webm`,       loop: false, posture: "standing", hasAudio: true,  gain: 0.68 },
    stand_jump:    { url: `${BASE}/pet_stand_jump.webm`,    loop: false, posture: "standing", hasAudio: true,  gain: 0.85 },
    lie_back:      { url: `${BASE}/pet_lie_back.webm`,      loop: false, posture: "lying",    hasAudio: true,  gain: 0.42 },
    stand_think:   { url: `${BASE}/pet_stand_think.webm`,   loop: true,  posture: "standing", hasAudio: false, gain: 0.0 },
    stand_alert:   { url: `${BASE}/pet_stand_alert.webm`,   loop: false, posture: "standing", hasAudio: true,  gain: 0.72 },
    stand_idle:    { url: `${BASE}/pet_stand_idle.webm`,    loop: true,  posture: "standing", hasAudio: false, gain: 0.0 },
    drag_dangle:   { url: `${BASE}/pet_drag_dangle.webm`,   loop: true,  posture: "standing", hasAudio: false, gain: 0.0 },
  };
  const THINK_ONCE_AUDIO_URL = `${BASE}/pet_think_once.webm`;
  const CODING_ONCE_AUDIO_URL = `${BASE}/pet_coding_once.webm`;
  const DRAG_ONCE_AUDIO_URL = `${BASE}/pet_drag_once.webm`;

  const SIZES = [
    { id: "sm", label: "娇小", w: 184, h: 138 },
    { id: "md", label: "标准", w: 224, h: 168 },
    { id: "lg", label: "放大", w: 268, h: 201 },
  ];

  // Persistent state
  let skinEnabled = true;
  let petOnlyMode = false; // true: yield all backgrounds/colors to native /theme, run desktop pet only
  let skinTonePref = "day"; // "day" | "night" | "auto"
  let skinTone = "day"; // resolved "day" | "night"
  let petVisible = true;
  let petSound = false;
  let bgAnimEnabled = !(REDUCED_MOTION_MQL && REDUCED_MOTION_MQL.matches);
  let petSizeId = "md";
  let petMode = "docked"; // "docked" | "floating"
  let floatPos = { xRatio: 0.82, yRatio: 0.72 };

  const HOME_VIDEO_URL = typeof window.__agyXingxiHomeVideo === "string" ? window.__agyXingxiHomeVideo : "";
  const isEngineActive = () => skinEnabled || petOnlyMode;

  function resolveEffectiveTone() {
    if (skinTonePref === "day" || skinTonePref === "night") return skinTonePref;
    if (SYS_DARK_MQL) return SYS_DARK_MQL.matches ? "night" : "day";
    if (typeof document !== "undefined") {
      const dk = document.documentElement.classList.contains("dark") || Boolean(document.body && document.body.classList.contains("dark"));
      return dk ? "night" : "day";
    }
    return "day";
  }

  try {
    const sSkin = localStorage.getItem("agy_xingxi_skin");
    const sPetOnly = localStorage.getItem("agy_xingxi_pet_only");
    const sTone = localStorage.getItem("agy_xingxi_tone");
    const sBgFx = localStorage.getItem("agy_ui_bgfx");
    if (sBgFx === "pet-only" || (sSkin === "off" && sPetOnly === "1")) {
      skinEnabled = false;
      petOnlyMode = true;
    } else if (sSkin === "off") {
      skinEnabled = false;
      petOnlyMode = false;
    }
    if (sTone === "night" || sTone === "day" || sTone === "auto") skinTonePref = sTone;
    else if (sBgFx === "xingxi-night") skinTonePref = "night";
    else if (sBgFx === "xingxi-auto") skinTonePref = "auto";
    skinTone = resolveEffectiveTone();
    const sVis = localStorage.getItem("agy_xingxi_pet_vis");
    if (sVis === "0") petVisible = false;
    const sSnd = localStorage.getItem("agy_xingxi_pet_snd");
    if (sSnd === "1") petSound = true;
    const sBgAnim = localStorage.getItem("agy_xingxi_bg_anim");
    if (sBgAnim === "0") bgAnimEnabled = false;
    else if (sBgAnim === "1") bgAnimEnabled = true;
    const sSz = localStorage.getItem("agy_xingxi_pet_size");
    if (SIZES.some((s) => s.id === sSz)) petSizeId = sSz;
    const sMode = localStorage.getItem("agy_xingxi_pet_mode");
    if (sMode === "floating" || sMode === "docked") petMode = sMode;
    const sPos = JSON.parse(localStorage.getItem("agy_xingxi_pet_pos") || "null");
    if (sPos && typeof sPos.xRatio === "number" && typeof sPos.yRatio === "number") {
      floatPos = {
        xRatio: Math.max(0.05, Math.min(0.95, sPos.xRatio)),
        yRatio: Math.max(0.12, Math.min(0.96, sPos.yRatio)),
      };
    }
  } catch (e) {}

  function savePrefs() {
    try {
      localStorage.setItem("agy_xingxi_skin", skinEnabled ? "on" : "off");
      localStorage.setItem("agy_xingxi_pet_only", petOnlyMode ? "1" : "0");
      localStorage.setItem("agy_xingxi_tone", skinTonePref);
      localStorage.setItem("agy_xingxi_pet_vis", petVisible ? "1" : "0");
      localStorage.setItem("agy_xingxi_pet_snd", petSound ? "1" : "0");
      localStorage.setItem("agy_xingxi_bg_anim", bgAnimEnabled ? "1" : "0");
      localStorage.setItem("agy_xingxi_pet_size", petSizeId);
      localStorage.setItem("agy_xingxi_pet_mode", petMode);
      localStorage.setItem("agy_xingxi_pet_pos", JSON.stringify(floatPos));
    } catch (e) {}
  }

  function getHomeBgAspect() {
    return HOME_VIDEO_URL && bgAnimEnabled ? 3840 / 2160 : 4096 / 2884;
  }
  function getHomeBgPosX() {
    return HOME_VIDEO_URL && bgAnimEnabled ? 0.70 : 0.72;
  }

  // On-demand + idle staggered WebM blob preloader (skips 18MB fetch when skin/pet is off)
  const blobUrls = {};
  const blobInFlight = {};
  let idlePreloadScheduled = false;

  function preloadSingleClip(key) {
    if (!CLIPS[key] || blobUrls[key] || blobInFlight[key]) return Promise.resolve();
    blobInFlight[key] = fetch(CLIPS[key].url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((buf) => {
        blobUrls[key] = URL.createObjectURL(new Blob([buf], { type: "video/webm" }));
      })
      .catch(() => {})
      .finally(() => {
        delete blobInFlight[key];
      });
    return blobInFlight[key];
  }

  function ensureClipsWarm(priorityKey) {
    if (!isEngineActive() || !petVisible) return;
    if (priorityKey) preloadSingleClip(priorityKey);
    if (idlePreloadScheduled) return;
    idlePreloadScheduled = true;
    const queue = Object.keys(CLIPS).filter((k) => k !== priorityKey);
    const step = () => {
      if (!isEngineActive() || !petVisible || !queue.length) {
        if (queue.length) idlePreloadScheduled = false;
        return;
      }
      const nextKey = queue.shift();
      preloadSingleClip(nextKey).finally(() => {
        if (!queue.length) return;
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(step, { timeout: 1500 });
        } else {
          setTimeout(step, 260);
        }
      });
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(step, { timeout: 1200 });
    } else {
      setTimeout(step, 400);
    }
  }

  // Standalone one-shot audio cues (thinking start, coding start & drag pickup) so looping clips stay silent & glitch-free
  let thinkAudio = null;
  let codingAudio = null;
  let dragAudio = null;
  function playOneShotCue(audioRefSetter, audioRef, url, volume) {
    if (!isEngineActive() || !petVisible || !petSound || curScene === "settings" || document.hidden) return;
    try {
      let a = audioRef;
      if (!a) {
        a = new Audio(url);
        a.preload = "auto";
        audioRefSetter(a);
      }
      a.volume = volume;
      a.currentTime = 0;
      a.play().catch(() => {});
    } catch (e) {}
  }
  function stopOneShotCue(a) {
    if (!a) return;
    try {
      a.pause();
      a.currentTime = 0;
    } catch (e) {}
  }
  function playThinkCueOnce() {
    playOneShotCue((a) => { thinkAudio = a; }, thinkAudio, THINK_ONCE_AUDIO_URL, 0.48);
  }
  function stopThinkCue() {
    stopOneShotCue(thinkAudio);
  }
  function playCodingCueOnce() {
    playOneShotCue((a) => { codingAudio = a; }, codingAudio, CODING_ONCE_AUDIO_URL, 0.50);
  }
  function stopCodingCue() {
    stopOneShotCue(codingAudio);
  }
  function playDragCueOnce() {
    playOneShotCue((a) => { dragAudio = a; }, dragAudio, DRAG_ONCE_AUDIO_URL, 0.54);
  }
  function stopDragCue() {
    stopOneShotCue(dragAudio);
  }

  // ============================================================================
  // 1. CSS Stylesheet Injection (Day/Night 4K Wallpapers + Browser Hole + Syntax)
  // ============================================================================
  const SEND_STAR_SVG = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">` +
      `<path d="M11.5 3.2L13.3 8.5L18.6 10.3L13.3 12.1L11.5 17.4L9.7 12.1L4.4 10.3L9.7 8.5L11.5 3.2Z" fill="#FFFFFF"/>` +
      `<path d="M18.2 14.2L19.1 16.7L21.6 17.6L19.1 18.5L18.2 21L17.3 18.5L14.8 17.6L17.3 16.7L18.2 14.2Z" fill="#FFE8A3"/>` +
      `<circle cx="6.2" cy="17.2" r="1.15" fill="#EDE4FF"/>` +
    `</svg>`
  );

  const VOICE_STAR_WAVE_SVG = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">` +
      `<rect x="4.4" y="10.2" width="2.1" height="5.6" rx="1.05" fill="#EDE4FF"/>` +
      `<rect x="8.1" y="6.8" width="2.2" height="12.0" rx="1.1" fill="#FFFFFF"/>` +
      `<rect x="11.9" y="8.6" width="2.2" height="8.4" rx="1.1" fill="#FFFFFF"/>` +
      `<rect x="15.7" y="10.8" width="2.1" height="4.6" rx="1.05" fill="#EDE4FF"/>` +
      `<path d="M18.5 3.2L19.35 5.55L21.7 6.4L19.35 7.25L18.5 9.6L17.65 7.25L15.3 6.4L17.65 5.55L18.5 3.2Z" fill="#FFE8A3"/>` +
      `<circle cx="5.4" cy="6.6" r="0.95" fill="#FFE8A3" opacity="0.9"/>` +
    `</svg>`
  );
  const VOICE_STAR_WAVE_LIGHT_SVG = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">` +
      `<rect x="4.4" y="10.2" width="2.1" height="5.6" rx="1.05" fill="#8B6DF5"/>` +
      `<rect x="8.1" y="6.8" width="2.2" height="12.0" rx="1.1" fill="#6F4BF2"/>` +
      `<rect x="11.9" y="8.6" width="2.2" height="8.4" rx="1.1" fill="#6F4BF2"/>` +
      `<rect x="15.7" y="10.8" width="2.1" height="4.6" rx="1.05" fill="#8B6DF5"/>` +
      `<path d="M18.5 3.2L19.35 5.55L21.7 6.4L19.35 7.25L18.5 9.6L17.65 7.25L15.3 6.4L17.65 5.55L18.5 3.2Z" fill="#D97706"/>` +
      `<circle cx="5.4" cy="6.6" r="0.95" fill="#D97706" opacity="0.9"/>` +
    `</svg>`
  );

  const NEW_CONV_FEATHER_STAR_SVG = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">` +
      `<path d="M16.5 3.5C13.2 5.2 10.4 8.2 8.8 11.8L6.5 17.5L12.2 15.2C15.8 13.6 18.8 10.8 20.5 7.5C19.4 7.7 18.1 7.4 17.4 6.6C18.3 5.8 18.7 4.6 18.5 3.5H16.5Z" fill="rgba(255,255,255,0.88)"/>` +
      `<path d="M7.2 4.2L8.0 6.4L10.2 7.2L8.0 8.0L7.2 10.2L6.4 8.0L4.2 7.2L6.4 6.4L7.2 4.2Z" fill="#FFF3C4"/>` +
    `</svg>`
  );

  const DIVIDER_STAR_SVG = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 24" fill="none">` +
      `<line x1="8" y1="12" x2="94" y2="12" stroke="rgba(255,244,214,0.72)" stroke-width="1.1" stroke-linecap="round"/>` +
      `<line x1="126" y1="12" x2="212" y2="12" stroke="rgba(255,244,214,0.72)" stroke-width="1.1" stroke-linecap="round"/>` +
      `<path d="M110 2L112.7 9.3L120 12L112.7 14.7L110 22L107.3 14.7L100 12L107.3 9.3L110 2Z" fill="#FFF4CC" stroke="#E7C27D" stroke-width="0.7"/>` +
      `<circle cx="96" cy="12" r="1.4" fill="#FFF4CC"/>` +
      `<circle cx="124" cy="12" r="1.4" fill="#FFF4CC"/>` +
    `</svg>`
  );

  const PET_PEEK_HEAD_URL = `${BASE}/pet_peek_head.webp`;
  const PET_EAR_LEFT_URL = `${BASE}/pet_ear_left.webp`;
  const PET_EAR_RIGHT_URL = `${BASE}/pet_ear_right.webp`;

  function injectSkinCss() {
    if (document.getElementById("agy-xingxi-skin-style")) return;
    const st = document.createElement("style");
    st.id = "agy-xingxi-skin-style";
    st.textContent = `
      /* === 4K Multi-Scene Background Stage === */
      #agy-xingxi-bg-stage {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        overflow: hidden;
        opacity: 0;
        transition: opacity 0.38s ease, background-color 0.35s ease;
        background: #EAE4FA;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-bg-stage {
        background: #120E24;
      }
      html[data-agy-skin="xingxi"] #agy-xingxi-bg-stage {
        opacity: 1;
      }
      /* Yield native plugin theme wallpaper while full Xingxi 4K stage is active; native wallpaper seamlessly takes over when skin is off or after updates */
      html[data-agy-skin="xingxi"] [data-testid^="plugin-theme-"][data-testid$="-wallpaper"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }
      /* Unified seamless starry twilight canopy (94px on Win 2-bar, 60px on macOS single-bar) */
      #agy-xingxi-bg-stage::after {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 94px;
        background: linear-gradient(
          180deg,
          rgba(68, 52, 138, 0.82) 0%,
          rgba(80, 63, 154, 0.66) 46%,
          rgba(98, 80, 174, 0.28) 78%,
          rgba(118, 98, 192, 0) 100%
        );
        pointer-events: none;
        z-index: 2;
      }
      html[data-agy-os="mac"] #agy-xingxi-bg-stage::after {
        height: 60px;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-bg-stage::after {
        background: linear-gradient(
          180deg,
          rgba(14, 10, 30, 0.88) 0%,
          rgba(22, 16, 46, 0.68) 50%,
          rgba(30, 22, 62, 0.24) 80%,
          rgba(30, 22, 62, 0) 100%
        );
      }

      html[data-agy-skin="xingxi"] #root {
        position: relative;
        z-index: 1;
        background: transparent !important;
      }
      html[data-agy-skin="xingxi"] .agy-shell,
      html[data-agy-skin="xingxi"] .agy-sheet,
      html[data-agy-skin="xingxi"] .agy-inset-shell,
      html[data-agy-skin="xingxi"] [data-main-content-body] {
        background-color: transparent !important;
        background-image: none !important;
      }
      /* CRITICAL: Never paint opaque/frosted glass over built-in Browser WebContentsView hole! */
      html[data-agy-skin="xingxi"] [data-side-panel-body]:not([data-has-browser-hole="true"]) {
        background-color: rgba(250, 248, 255, 0.72) !important;
        backdrop-filter: blur(18px) saturate(140%) !important;
        -webkit-backdrop-filter: blur(18px) saturate(140%) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-side-panel-body]:not([data-has-browser-hole="true"]) {
        background-color: rgba(22, 17, 42, 0.74) !important;
      }
      html[data-agy-skin="xingxi"] body[data-has-browser-hole="true"] [data-side-panel-body][data-has-browser-hole="true"],
      html[data-agy-skin="xingxi"] body[data-has-browser-hole="true"] [data-main-content-body][data-has-browser-hole="true"] {
        background-color: transparent !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      .agy-xingxi-bg-layer {
        position: absolute;
        inset: 0;
        background-repeat: no-repeat;
        background-size: cover;
        opacity: 0;
        transform: scale(1.006);
        transition: opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1), transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), filter 0.38s ease;
        will-change: opacity;
      }
      #agy-xingxi-bg-home {
        background-image: url("${HOME_VIDEO_URL ? `${BASE}/bg_home_loop_poster.webp` : `${BASE}/bg_home_4k.webp`}");
        background-position: ${HOME_VIDEO_URL ? "70%" : "72%"} center;
        overflow: hidden;
      }
      /* When user switches to Static 4K mode, showcase the true pink-gold heterochromia 4K master art (with dedicated night art in Night Mode)! */
      html[data-agy-skin="xingxi"][data-agy-bg-anim="off"] #agy-xingxi-bg-home {
        background-image: url("${BASE}/bg_home_4k.webp");
        background-position: 72% center;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"][data-agy-bg-anim="off"] #agy-xingxi-bg-home {
        background-image: url("${BASE}/bg_home_night_4k.webp");
        filter: none;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"]:not([data-agy-bg-anim="off"]) #agy-xingxi-bg-home {
        filter: brightness(0.54) contrast(1.06) saturate(1.12);
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-bg-home::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background: linear-gradient(90deg, rgba(16, 12, 34, 0.62) 0%, rgba(20, 15, 42, 0.32) 52%, rgba(20, 15, 42, 0.08) 100%);
      }
      #agy-xingxi-bg-home-vid {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: 70% center;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.42s ease;
      }
      #agy-xingxi-bg-home-vid.agy-bg-vid-ready {
        opacity: 1;
      }
      #agy-xingxi-bg-chat {
        background-image: url("${BASE}/bg_chat_4k.webp");
        background-position: right center;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-bg-chat {
        background-image: url("${BASE}/bg_chat_night_4k.webp");
      }
      #agy-xingxi-bg-settings {
        background-image: url("${BASE}/bg_settings_4k.webp");
        background-position: right top;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-bg-settings {
        background-image: url("${BASE}/bg_settings_night_4k.webp");
      }
      html[data-agy-skin="xingxi"][data-agy-scene="home"] #agy-xingxi-bg-home,
      html[data-agy-skin="xingxi"][data-agy-scene="chat"] #agy-xingxi-bg-chat,
      html[data-agy-skin="xingxi"][data-agy-scene="settings"] #agy-xingxi-bg-settings {
        opacity: 1;
        transform: scale(1);
      }

      /* === 1A. Starry Lavender DAYLIGHT Glass Palette + Full Syntax/Diff Overrides === */
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]),
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]).dark,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body.dark,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .agy-inset-shell,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]).dark .agy-inset-shell,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body.dark .agy-inset-shell,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .theme-dark,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .theme-light {
        color-scheme: light !important;
        --body-background: transparent !important;
        --background: transparent !important;
        --color-background: transparent !important;
        --shell: transparent !important;
        --shell-canvas: transparent !important;
        --home-glow: transparent !important;
        --foreground: #221B3F !important;
        --color-foreground: #221B3F !important;
        --primary: #7654F6 !important;
        --color-primary: #7654F6 !important;
        --primary-foreground: #FFFFFF !important;
        --color-primary-foreground: #FFFFFF !important;
        --cta: #7654F6 !important;
        --cta-foreground: #FFFFFF !important;
        --secondary: rgba(124, 96, 226, 0.13) !important;
        --color-secondary: rgba(124, 96, 226, 0.13) !important;
        --secondary-foreground: #362A63 !important;
        --color-secondary-foreground: #362A63 !important;
        --muted: rgba(132, 106, 224, 0.10) !important;
        --color-muted: rgba(132, 106, 224, 0.10) !important;
        --muted-foreground: #5E528A !important;
        --color-muted-foreground: #5E528A !important;
        --placeholder: #7D70A8 !important;
        --border: rgba(130, 106, 214, 0.20) !important;
        --color-border: rgba(130, 106, 214, 0.20) !important;
        --card: rgba(252, 250, 255, 0.78) !important;
        --color-card: rgba(252, 250, 255, 0.78) !important;
        --card-border: rgba(255, 255, 255, 0.78) !important;
        --color-card-border: rgba(255, 255, 255, 0.78) !important;
        --card-edge: rgba(130, 106, 214, 0.22) !important;
        --sidebar: rgba(227, 218, 250, 0.54) !important;
        --sidebar-secondary: rgba(142, 116, 234, 0.18) !important;
        --sidebar-muted: rgba(142, 116, 234, 0.11) !important;
        --glass: rgba(248, 245, 255, 0.84) !important;
        --glass-border: rgba(255, 255, 255, 0.82) !important;
        --glass-highlight: rgba(255, 255, 255, 0.55) !important;
        --onyx-frame: rgba(244, 239, 255, 0.70) !important;
        --onyx-well: rgba(132, 106, 224, 0.11) !important;
        --onyx-raised: rgba(255, 255, 255, 0.84) !important;
        --onyx-selected: rgba(255, 255, 255, 0.82) !important;
        --onyx-key: rgba(255, 255, 255, 0.94) !important;
        --link: #6441E8 !important;
        --code-foreground: #5534C6 !important;
        /* High-contrast daylight starry syntax & diff tokens (fixes .theme-dark white-on-white bug!) */
        --syntax-default-fg: #241C42 !important;
        --syntax-comment: #7A6E9E !important;
        --syntax-punctuation: #5C4F85 !important;
        --syntax-property: #A21CAF !important;
        --syntax-deleted: #BE123C !important;
        --syntax-inserted: #047857 !important;
        --syntax-tag: #7C3AED !important;
        --syntax-constant: #B45309 !important;
        --syntax-number: #B45309 !important;
        --syntax-string: #0F766E !important;
        --syntax-attr-name: #0369A1 !important;
        --syntax-builtin: #0D9488 !important;
        --syntax-operator: #4338CA !important;
        --syntax-variable: #2E2258 !important;
        --syntax-attr-value: #0F766E !important;
        --syntax-keyword: #6D28D9 !important;
        --syntax-function: #BE185D !important;
        --syntax-class-name: #0369A1 !important;
        --syntax-regex: #C2410C !important;
        --color-diffEditor-insertedLineBackground: rgba(16, 185, 129, 0.13) !important;
        --color-diffEditor-insertedTextBackground: rgba(16, 185, 129, 0.24) !important;
        --color-diffEditor-removedLineBackground: rgba(244, 63, 94, 0.12) !important;
        --color-diffEditor-removedTextBackground: rgba(244, 63, 94, 0.22) !important;
        --bg-selection: rgba(124, 92, 250, 0.22) !important;
        --bg-selection-overlay: rgba(124, 92, 250, 0.18) !important;
        --bg-cursor-line: rgba(138, 112, 228, 0.08) !important;
        --fg-cursor: #4C1D95 !important;
        --sash-line: rgba(124, 92, 250, 0.42) !important;
        --sash-glow: rgba(124, 92, 250, 0.16) !important;
        color: #221B3F !important;
      }

      /* === 1B. Cosmic Starlight NIGHT Glass Palette + Night Syntax/Diff Overrides === */
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"],
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"].dark,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body.dark,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .agy-inset-shell,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"].dark .agy-inset-shell,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body.dark .agy-inset-shell,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .theme-dark,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .theme-light {
        color-scheme: dark !important;
        --body-background: transparent !important;
        --background: transparent !important;
        --color-background: transparent !important;
        --shell: transparent !important;
        --shell-canvas: transparent !important;
        --home-glow: transparent !important;
        --foreground: #EFEAFF !important;
        --color-foreground: #EFEAFF !important;
        --primary: #9B7BFF !important;
        --color-primary: #9B7BFF !important;
        --primary-foreground: #FFFFFF !important;
        --color-primary-foreground: #FFFFFF !important;
        --cta: #8B66FA !important;
        --cta-foreground: #FFFFFF !important;
        --secondary: rgba(164, 136, 255, 0.15) !important;
        --color-secondary: rgba(164, 136, 255, 0.15) !important;
        --secondary-foreground: #E2D9FF !important;
        --color-secondary-foreground: #E2D9FF !important;
        --muted: rgba(154, 126, 248, 0.12) !important;
        --color-muted: rgba(154, 126, 248, 0.12) !important;
        --muted-foreground: #A69AC8 !important;
        --color-muted-foreground: #A69AC8 !important;
        --placeholder: #8376AC !important;
        --border: rgba(168, 142, 255, 0.20) !important;
        --color-border: rgba(168, 142, 255, 0.20) !important;
        --card: rgba(26, 20, 48, 0.76) !important;
        --color-card: rgba(26, 20, 48, 0.76) !important;
        --card-border: rgba(186, 164, 255, 0.22) !important;
        --color-card-border: rgba(186, 164, 255, 0.22) !important;
        --card-edge: rgba(168, 142, 255, 0.22) !important;
        --sidebar: rgba(20, 15, 38, 0.62) !important;
        --sidebar-secondary: rgba(158, 130, 255, 0.18) !important;
        --sidebar-muted: rgba(158, 130, 255, 0.11) !important;
        --glass: rgba(28, 22, 52, 0.84) !important;
        --glass-border: rgba(186, 164, 255, 0.24) !important;
        --glass-highlight: rgba(255, 255, 255, 0.08) !important;
        --onyx-frame: rgba(20, 15, 38, 0.76) !important;
        --onyx-well: rgba(154, 126, 248, 0.12) !important;
        --onyx-raised: rgba(30, 24, 56, 0.86) !important;
        --onyx-selected: rgba(158, 130, 255, 0.22) !important;
        --onyx-key: rgba(42, 34, 76, 0.92) !important;
        --link: #B59CFF !important;
        --code-foreground: #C4B5FD !important;
        --syntax-default-fg: #EDE9FE !important;
        --syntax-comment: #8B7FB5 !important;
        --syntax-punctuation: #B4A8DC !important;
        --syntax-property: #F472B6 !important;
        --syntax-deleted: #FB7185 !important;
        --syntax-inserted: #6EE7B7 !important;
        --syntax-tag: #C084FC !important;
        --syntax-constant: #FBBF24 !important;
        --syntax-number: #FBBF24 !important;
        --syntax-string: #6EE7B7 !important;
        --syntax-attr-name: #7DD3FC !important;
        --syntax-builtin: #5EEAD4 !important;
        --syntax-operator: #A5B4FC !important;
        --syntax-variable: #EDE9FE !important;
        --syntax-attr-value: #6EE7B7 !important;
        --syntax-keyword: #C084FC !important;
        --syntax-function: #F472B6 !important;
        --syntax-class-name: #7DD3FC !important;
        --syntax-regex: #FDBA74 !important;
        --color-diffEditor-insertedLineBackground: rgba(16, 185, 129, 0.16) !important;
        --color-diffEditor-insertedTextBackground: rgba(16, 185, 129, 0.28) !important;
        --color-diffEditor-removedLineBackground: rgba(244, 63, 94, 0.16) !important;
        --color-diffEditor-removedTextBackground: rgba(244, 63, 94, 0.28) !important;
        --bg-selection: rgba(155, 123, 255, 0.30) !important;
        --bg-selection-overlay: rgba(155, 123, 255, 0.24) !important;
        --bg-cursor-line: rgba(168, 142, 255, 0.10) !important;
        --fg-cursor: #DDD6FE !important;
        --sash-line: rgba(168, 142, 255, 0.45) !important;
        --sash-glow: rgba(155, 123, 255, 0.20) !important;
        color: #EFEAFF !important;
      }

      /* Hardcoded Prism & CATCH viewer token overrides in jetbox.css + Selection & Scrollbars */
      html[data-agy-skin="xingxi"] code[class*="language-"],
      html[data-agy-skin="xingxi"] pre[class*="language-"] {
        text-shadow: none !important;
        color: var(--syntax-default-fg) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .token.type,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .token.definition {
        color: #0369A1 !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .token.reference {
        color: #A21CAF !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .token.macro {
        color: #B45309 !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .token.type,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .token.definition {
        color: #7DD3FC !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .token.reference {
        color: #F472B6 !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .token.macro {
        color: #FDBA74 !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) ::selection {
        background: rgba(124, 92, 250, 0.22);
        color: #1E1646;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] ::selection {
        background: rgba(155, 123, 255, 0.34);
        color: #FFFFFF;
      }
      html[data-agy-skin="xingxi"] ::-webkit-scrollbar {
        width: 7px;
        height: 7px;
      }
      html[data-agy-skin="xingxi"] ::-webkit-scrollbar-track {
        background: transparent;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) ::-webkit-scrollbar-thumb {
        background: rgba(126, 98, 224, 0.24);
        border-radius: 999px;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) ::-webkit-scrollbar-thumb:hover {
        background: rgba(118, 84, 246, 0.42);
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] ::-webkit-scrollbar-thumb {
        background: rgba(168, 142, 255, 0.24);
        border-radius: 999px;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] ::-webkit-scrollbar-thumb:hover {
        background: rgba(168, 142, 255, 0.44);
      }

      /* === Unified Seamless Cosmic Starry Top Header (Menu Bar + Pane Titlebar) === */
      html[data-agy-skin="xingxi"] .\\@container\\/titlebar,
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar"],
      html[data-agy-skin="xingxi"] [data-testid="pane-titlebar-toolbar"] {
        background: transparent !important;
        background-color: transparent !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border-bottom: none !important;
        box-shadow: none !important;
        color: #F8F5FF !important;
      }
      html[data-agy-skin="xingxi"] .\\@container\\/titlebar button,
      html[data-agy-skin="xingxi"] .\\@container\\/titlebar span,
      html[data-agy-skin="xingxi"] .\\@container\\/titlebar svg,
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar-item"],
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar-item"] * {
        color: #F8F5FF !important;
        text-shadow: 0 1px 6px rgba(32, 20, 78, 0.36);
      }
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar-item"]:hover {
        background-color: rgba(255, 255, 255, 0.14) !important;
        border-radius: 6px;
      }
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar"] [data-browser-occluder="true"] {
        background-color: rgba(250, 247, 255, 0.95) !important;
        backdrop-filter: blur(22px) saturate(150%) !important;
        -webkit-backdrop-filter: blur(22px) saturate(150%) !important;
        border-color: rgba(140, 116, 226, 0.28) !important;
        box-shadow: 0 14px 34px rgba(48, 32, 104, 0.22) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="title-menu-bar"] [data-browser-occluder="true"] {
        background-color: rgba(26, 20, 48, 0.95) !important;
        border-color: rgba(168, 142, 255, 0.26) !important;
        box-shadow: 0 16px 38px rgba(0, 0, 0, 0.55) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar-option"],
      html[data-agy-skin="xingxi"] [data-testid="title-menu-bar-option"] * {
        color: var(--foreground) !important;
        text-shadow: none !important;
      }
      html[data-agy-skin="xingxi"] [data-testid^="open-editor-"] {
        background: rgba(255, 255, 255, 0.16) !important;
        border: 1px solid rgba(255, 255, 255, 0.40) !important;
        border-radius: 999px !important;
        padding-left: 11px !important;
        padding-right: 11px !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid^="open-editor-"]:hover {
        background: rgba(255, 255, 255, 0.26) !important;
      }

      /* === Frosted Glass Left Sidebar === */
      html[data-agy-skin="xingxi"] [data-testid="settings-sidebar"],
      html[data-agy-skin="xingxi"] .bg-sidebar:not([data-testid="title-menu-bar"]):not([data-browser-occluder="true"]) {
        background: linear-gradient(
          180deg,
          rgba(229, 220, 251, 0.16) 0px,
          rgba(229, 220, 251, 0.48) 54px,
          rgba(229, 220, 251, 0.56) 100%
        ) !important;
        backdrop-filter: blur(20px) saturate(145%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(145%) !important;
        border-right: 1px solid rgba(255, 255, 255, 0.48) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="settings-sidebar"],
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .bg-sidebar:not([data-testid="title-menu-bar"]):not([data-browser-occluder="true"]) {
        background: linear-gradient(
          180deg,
          rgba(22, 16, 44, 0.24) 0px,
          rgba(22, 16, 44, 0.58) 54px,
          rgba(22, 16, 44, 0.68) 100%
        ) !important;
        border-right: 1px solid rgba(176, 152, 255, 0.16) !important;
      }

      /* Prevent sidebar & conversation history hover actions from bleeding over row titles */
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body[data-agy-theme] .agy-sidebar-row .agy-row-actions::before,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body[data-agy-theme] .agy-sidebar-row .agy-row-shortcut-badge::before {
        background: rgba(226, 216, 250, 0.97) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body[data-agy-theme] [data-testid="conversation-row-history"] .agy-row-actions::before {
        background: rgba(246, 242, 255, 0.96) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body:not([data-agy-theme]) .agy-sidebar-row .agy-row-actions {
        background: linear-gradient(to right, transparent 0%, rgba(226, 216, 250, 0.97) 26%) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) body:not([data-agy-theme]) [data-testid="conversation-row-history"] .agy-row-actions {
        background: linear-gradient(to right, transparent 0%, rgba(246, 242, 255, 0.96) 26%) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .agy-status-overflow {
        background: rgba(222, 211, 249, 0.96) !important;
        box-shadow: 0 0 0 1px rgba(138, 112, 228, 0.22) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body[data-agy-theme] .agy-sidebar-row .agy-row-actions::before,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body[data-agy-theme] .agy-sidebar-row .agy-row-shortcut-badge::before {
        background: rgba(27, 20, 52, 0.97) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body[data-agy-theme] [data-testid="conversation-row-history"] .agy-row-actions::before {
        background: rgba(23, 18, 46, 0.96) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body:not([data-agy-theme]) .agy-sidebar-row .agy-row-actions {
        background: linear-gradient(to right, transparent 0%, rgba(27, 20, 52, 0.97) 26%) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body:not([data-agy-theme]) [data-testid="conversation-row-history"] .agy-row-actions {
        background: linear-gradient(to right, transparent 0%, rgba(23, 18, 46, 0.96) 26%) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .agy-status-overflow {
        background: rgba(34, 26, 64, 0.96) !important;
        box-shadow: 0 0 0 1px rgba(176, 152, 255, 0.24) !important;
      }

      /* "+ 新建对话" Luminous Pill + Feathered Star Emblem */
      html[data-agy-skin="xingxi"] [data-testid="new-conversation-button"] {
        position: relative !important;
        background: linear-gradient(90deg, rgba(130, 104, 228, 0.34) 0%, rgba(176, 152, 248, 0.24) 100%) !important;
        border: 1px solid rgba(255, 255, 255, 0.72) !important;
        border-radius: 999px !important;
        box-shadow: 0 4px 14px rgba(96, 70, 194, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.82) !important;
        color: #2A1F54 !important;
        font-weight: 600 !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="new-conversation-button"] {
        background: linear-gradient(90deg, rgba(138, 104, 250, 0.42) 0%, rgba(176, 142, 255, 0.26) 100%) !important;
        border: 1px solid rgba(206, 188, 255, 0.38) !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
        color: #F4F0FF !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="new-conversation-button"]:hover {
        background: linear-gradient(90deg, rgba(130, 104, 228, 0.48) 0%, rgba(176, 152, 248, 0.36) 100%) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="new-conversation-button"]::after {
        content: "";
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
        width: 16px;
        height: 16px;
        background-image: url("data:image/svg+xml,${NEW_CONV_FEATHER_STAR_SVG}");
        background-size: contain;
        background-repeat: no-repeat;
        pointer-events: none;
        opacity: 0.95;
      }

      /* === Welcome Screen Left-Sky Concept Layout (React-Safe ::before/::after Typography) === */
      html[data-agy-skin="xingxi"] .agy-home div[aria-hidden="true"]:has(+ [data-testid="home-greeting"]) {
        flex-basis: clamp(18px, calc(15vh - 42px), 196px) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="home-greeting"] {
        position: relative;
        z-index: 2;
        max-width: 396px;
        font-family: "Source Serif 4", "Georgia", "LXGW WenKai", "Noto Serif CJK SC", "Source Han Serif SC", "STZhongsong", "Songti SC", "PingFang SC", "Microsoft YaHei UI", serif !important;
        color: #1E1646 !important;
        will-change: transform;
        transition: background-color 0.25s ease, box-shadow 0.25s ease, padding 0.25s ease;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="home-greeting"] {
        color: #F3EEFF !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="home-greeting"]::after {
        content: "";
        display: block;
        width: 192px;
        height: 19px;
        margin: 12px auto 0 auto;
        background-image: url("data:image/svg+xml,${DIVIDER_STAR_SVG}");
        background-size: contain;
        background-repeat: no-repeat;
        background-position: center;
        pointer-events: none;
        opacity: 0.96;
      }
      html[data-agy-skin="xingxi"] .home-greeting-mark {
        color: #FFFFFF !important;
        width: 76px !important;
        height: 76px !important;
        opacity: 0.94 !important;
        -webkit-mask-image: linear-gradient(180deg, #000 54%, rgba(0, 0, 0, 0.46) 84%, transparent 100%) !important;
        mask-image: linear-gradient(180deg, #000 54%, rgba(0, 0, 0, 0.46) 84%, transparent 100%) !important;
        filter: drop-shadow(0 4px 16px rgba(255, 255, 255, 0.85)) drop-shadow(0 2px 12px rgba(96, 72, 208, 0.32)) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .home-greeting-mark {
        color: #E9E0FF !important;
        filter: drop-shadow(0 4px 18px rgba(155, 123, 255, 0.55)) !important;
      }
      html[data-agy-skin="xingxi"] .home-greeting-title {
        margin-top: 14px !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        gap: 6px !important;
        font-family: "Source Serif 4", "Georgia", "LXGW WenKai", "Noto Serif CJK SC", "Source Han Serif SC", "STZhongsong", "Songti SC", "PingFang SC", "Microsoft YaHei UI", serif !important;
        color: #1E1646 !important;
        text-align: center !important;
        line-height: 1.26 !important;
        text-shadow: 0 1px 14px rgba(255, 255, 255, 0.88), 0 0 26px rgba(244, 239, 255, 0.72) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .home-greeting-title {
        color: #F4EFFF !important;
        text-shadow: 0 2px 16px rgba(12, 8, 28, 0.85), 0 0 24px rgba(139, 92, 246, 0.35) !important;
      }
      /* React-safe 2-line split: keeps React's original TextNode untouched inside h1! */
      html[data-agy-skin="xingxi"] .home-greeting-title[data-agy-line1] {
        font-size: 0 !important;
        line-height: 0 !important;
        color: transparent !important;
        text-shadow: none !important;
      }
      html[data-agy-skin="xingxi"] .home-greeting-title[data-agy-line1]::before {
        content: attr(data-agy-line1);
        display: block;
        font-size: clamp(23px, 2.3vw, 30px);
        line-height: 1.25;
        font-weight: 600;
        letter-spacing: -0.015em;
        color: #1D1544;
        text-shadow: 0 1px 14px rgba(255, 255, 255, 0.88), 0 0 26px rgba(244, 239, 255, 0.72);
      }
      html[data-agy-skin="xingxi"] .home-greeting-title[data-agy-line2]::after {
        content: attr(data-agy-line2);
        display: block;
        font-size: clamp(15px, 1.3vw, 18px);
        line-height: 1.35;
        font-style: italic;
        font-weight: 400;
        letter-spacing: 0.005em;
        color: #2E2260;
        opacity: 0.94;
        text-shadow: 0 1px 12px rgba(255, 255, 255, 0.84);
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .home-greeting-title[data-agy-line1]::before {
        color: #F6F2FF;
        text-shadow: 0 2px 18px rgba(10, 7, 24, 0.9), 0 0 24px rgba(155, 123, 255, 0.40);
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .home-greeting-title[data-agy-line2]::after {
        color: #D8CCFA;
        text-shadow: 0 2px 14px rgba(10, 7, 24, 0.88);
      }
      /* Automatic frosted plaque when window is squeezed into a narrow split pane */
      html[data-agy-skin="xingxi"] [data-testid="home-greeting"][data-agy-greeting-card="glass"] {
        padding: 18px 28px 14px 28px;
        border-radius: 24px;
        background: rgba(249, 246, 255, 0.78);
        backdrop-filter: blur(18px) saturate(145%);
        -webkit-backdrop-filter: blur(18px) saturate(145%);
        border: 1px solid rgba(255, 255, 255, 0.82);
        box-shadow: 0 14px 34px rgba(56, 38, 120, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="home-greeting"][data-agy-greeting-card="glass"] {
        background: rgba(24, 18, 46, 0.78);
        border: 1px solid rgba(186, 164, 255, 0.26);
        box-shadow: 0 16px 38px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.10);
      }
      html[data-agy-skin="xingxi"] [data-testid="home-greeting"][data-agy-greeting-card="glass"] .home-greeting-mark {
        color: var(--primary) !important;
        width: 58px !important;
        height: 58px !important;
        opacity: 0.90 !important;
        filter: drop-shadow(0 3px 10px rgba(118, 84, 246, 0.28)) !important;
      }

      /* === Frosted Crystal Chat Composer Box === */
      html[data-agy-skin="xingxi"] .surface-composer,
      html[data-agy-skin="xingxi"] body.dark .surface-composer {
        background-color: rgba(244, 239, 255, 0.68) !important;
        backdrop-filter: blur(20px) saturate(145%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(145%) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 0 0 4px rgba(244, 239, 255, 0.55), 0 0 0 5px rgba(132, 106, 224, 0.18), 0 12px 30px -10px rgba(72, 48, 156, 0.18) !important;
      }
      html[data-agy-skin="xingxi"] .surface-composer > .surface-composer-card,
      html[data-agy-skin="xingxi"] body.dark .surface-composer > .surface-composer-card {
        background-color: rgba(255, 255, 255, 0.82) !important;
        backdrop-filter: blur(16px) saturate(140%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(140%) !important;
        box-shadow: inset 0 1px 0 #FFFFFF, 0 0 0 1px rgba(132, 106, 224, 0.16), 0 3px 10px -2px rgba(72, 48, 156, 0.10) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .surface-composer,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body.dark .surface-composer {
        background-color: rgba(22, 17, 42, 0.74) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 0 0 4px rgba(20, 15, 38, 0.62), 0 0 0 5px rgba(168, 142, 255, 0.20), 0 16px 36px -10px rgba(0, 0, 0, 0.55) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .surface-composer > .surface-composer-card,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] body.dark .surface-composer > .surface-composer-card {
        background-color: rgba(30, 24, 56, 0.86) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 0 0 1px rgba(176, 152, 255, 0.20), 0 4px 14px -2px rgba(0, 0, 0, 0.42) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="agent-input-box"] > div {
        backdrop-filter: blur(20px) saturate(145%);
      }
      html[data-agy-skin="xingxi"] [data-testid="input-box-bottom-toolbar"] {
        border-top-color: var(--border) !important;
      }

      /* === Violet Gemstone Send, Loading & Cancel Buttons === */
      html[data-agy-skin="xingxi"] button.agy-send-button,
      html[data-agy-skin="xingxi"] [data-testid="send-button"] {
        position: relative !important;
        width: 32px !important;
        height: 32px !important;
        border-radius: 999px !important;
        background: linear-gradient(135deg, #A98BFF 0%, #7C5CFA 52%, #5936DC 100%) !important;
        border: 1px solid rgba(255, 255, 255, 0.68) !important;
        box-shadow: 0 4px 14px rgba(116, 82, 246, 0.46), inset 0 1px 2px rgba(255, 255, 255, 0.65) !important;
        color: #FFFFFF !important;
        transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease !important;
      }
      html[data-agy-skin="xingxi"] button.agy-send-button:disabled,
      html[data-agy-skin="xingxi"] [data-testid="send-button"]:disabled {
        background: linear-gradient(135deg, rgba(169, 139, 255, 0.52) 0%, rgba(124, 92, 250, 0.46) 100%) !important;
        box-shadow: 0 2px 8px rgba(116, 82, 246, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.45) !important;
        opacity: 0.85 !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="send-button-loading"] svg {
        color: #FFFFFF !important;
        opacity: 1 !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="send-button"]:not(:disabled):hover {
        transform: translateY(-1px) scale(1.05) !important;
        box-shadow: 0 6px 18px rgba(116, 82, 246, 0.62), inset 0 1px 2px rgba(255, 255, 255, 0.8) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="send-button"] svg {
        opacity: 0 !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="send-button"]::after {
        content: "";
        position: absolute;
        inset: 4px;
        background-image: url("data:image/svg+xml,${SEND_STAR_SVG}");
        background-size: contain;
        background-repeat: no-repeat;
        background-position: center;
        pointer-events: none;
      }
      html[data-agy-skin="xingxi"] [data-testid="input-cancel-button"] {
        width: 32px !important;
        height: 32px !important;
        border-radius: 999px !important;
        background: linear-gradient(135deg, rgba(244, 63, 94, 0.18) 0%, rgba(190, 24, 93, 0.14) 100%) !important;
        border: 1px solid rgba(244, 63, 94, 0.42) !important;
        box-shadow: 0 3px 10px rgba(225, 29, 72, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.45) !important;
      }

      /* === Frosted Starlight Crystal Ring Voice Mode Button (Secondary to Primary Send Gemstone) === */
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .bg-foreground.text-background {
        color: #FFFFFF !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .bg-foreground.text-background {
        color: #16112E !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"]) {
        position: relative !important;
        width: 32px !important;
        height: 32px !important;
        border-radius: 999px !important;
        background: rgba(124, 92, 250, 0.14) !important;
        border: 1px solid rgba(124, 92, 250, 0.34) !important;
        box-shadow: 0 2px 8px rgba(116, 82, 246, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.72) !important;
        color: #6F4BF2 !important;
        transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, border-color 0.16s ease !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"]) {
        background: rgba(155, 123, 255, 0.18) !important;
        border-color: rgba(186, 164, 255, 0.38) !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.18) !important;
        color: #EDE4FF !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"]):hover {
        transform: translateY(-1px) scale(1.05) !important;
        background: linear-gradient(135deg, #A98BFF 0%, #7C5CFA 52%, #5936DC 100%) !important;
        border-color: rgba(255, 255, 255, 0.72) !important;
        box-shadow: 0 6px 18px rgba(116, 82, 246, 0.56), inset 0 1px 2px rgba(255, 255, 255, 0.80) !important;
        opacity: 1 !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"]) [data-testid="voice-start-button"] {
        width: 100% !important;
        height: 100% !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"]) svg {
        opacity: 0 !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"])::after {
        content: "";
        position: absolute;
        inset: 4px;
        background-image: url("data:image/svg+xml,${VOICE_STAR_WAVE_LIGHT_SVG}");
        background-size: contain;
        background-repeat: no-repeat;
        background-position: center;
        pointer-events: none;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"])::after,
      html[data-agy-skin="xingxi"] [data-testid="voice-live-pill"]:has([data-testid="voice-start-button"]):hover::after {
        background-image: url("data:image/svg+xml,${VOICE_STAR_WAVE_SVG}");
      }

      /* === Crisp Glass Readability for Code Blocks, Popovers & Diffs (Day & Night) === */
      html[data-agy-skin="xingxi"] pre,
      html[data-agy-skin="xingxi"] .shiki {
        background-color: rgba(250, 248, 255, 0.86) !important;
        border: 1px solid rgba(138, 114, 224, 0.22) !important;
        border-radius: 10px !important;
        color: var(--syntax-default-fg) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] pre,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .shiki {
        background-color: rgba(19, 15, 36, 0.84) !important;
        border: 1px solid rgba(168, 142, 255, 0.22) !important;
      }
      html[data-agy-skin="xingxi"] :not(pre) > code {
        background-color: rgba(132, 104, 232, 0.13) !important;
        color: var(--code-foreground) !important;
        border-radius: 5px !important;
        padding: 1px 5px !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] :not(pre) > code {
        background-color: rgba(155, 123, 255, 0.18) !important;
      }
      html[data-agy-skin="xingxi"] [role="menu"],
      html[data-agy-skin="xingxi"] [role="listbox"],
      html[data-agy-skin="xingxi"] [role="dialog"]:not(.settings-modal-container),
      html[data-agy-skin="xingxi"] [data-radix-popper-content-wrapper] > div {
        background-color: rgba(250, 247, 255, 0.94) !important;
        backdrop-filter: blur(22px) saturate(150%) !important;
        border-color: rgba(140, 116, 226, 0.25) !important;
        color: #221B3F !important;
        box-shadow: 0 16px 38px rgba(54, 38, 112, 0.18) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [role="menu"],
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [role="listbox"],
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [role="dialog"]:not(.settings-modal-container),
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-radix-popper-content-wrapper] > div {
        background-color: rgba(26, 20, 48, 0.94) !important;
        border-color: rgba(168, 142, 255, 0.26) !important;
        color: #EFEAFF !important;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.55) !important;
      }

      /* === v2.36+ Surfaces: User Bubbles, Takeover Cards, Bottom Terminal, Floating Composer & PDF Viewer === */
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .agy-user-bubble,
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .agy-takeover-card {
        background-color: rgba(251, 249, 255, 0.86) !important;
        backdrop-filter: blur(16px) saturate(140%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(140%) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 0 0 1px rgba(132, 106, 224, 0.20), 0 6px 20px -6px rgba(72, 48, 156, 0.12) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .agy-user-bubble,
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .agy-takeover-card {
        background-color: rgba(28, 22, 54, 0.86) !important;
        backdrop-filter: blur(16px) saturate(140%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(140%) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 0 0 1px rgba(176, 152, 255, 0.22), 0 8px 24px -6px rgba(0, 0, 0, 0.42) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) [data-testid="bottom-terminal-panel"],
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) [data-testid="bottom-sheet"] {
        background-color: rgba(246, 242, 255, 0.84) !important;
        backdrop-filter: blur(20px) saturate(145%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(145%) !important;
        border-top: 1px solid rgba(138, 112, 228, 0.24) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="bottom-terminal-panel"],
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="bottom-sheet"] {
        background-color: rgba(18, 14, 36, 0.86) !important;
        backdrop-filter: blur(20px) saturate(145%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(145%) !important;
        border-top: 1px solid rgba(176, 152, 255, 0.22) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .agy-scroll-bottom {
        background-color: rgba(250, 247, 255, 0.90) !important;
        border-color: rgba(138, 112, 228, 0.28) !important;
        box-shadow: 0 6px 18px rgba(72, 48, 156, 0.16), inset 0 1px 0 #FFFFFF !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .agy-scroll-bottom {
        background-color: rgba(28, 22, 54, 0.90) !important;
        border-color: rgba(176, 152, 255, 0.28) !important;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.10) !important;
      }
      html[data-agy-skin="xingxi"]:not([data-agy-xingxi-tone="night"]) .pdf-sdk-root {
        --sdk-color-surface: rgba(250, 247, 255, 0.90) !important;
        --sdk-color-surface-alt: rgba(240, 234, 254, 0.82) !important;
        --sdk-color-canvas: rgba(234, 228, 250, 0.52) !important;
        --sdk-color-border-base: rgba(132, 106, 224, 0.20) !important;
        --sdk-color-border-dark: rgba(132, 106, 224, 0.30) !important;
        --sdk-color-text-base: #221B3F !important;
        --sdk-color-text-muted: #5E528A !important;
        --sdk-primary: #7654F6 !important;
        --sdk-primary-color: #7654F6 !important;
        --sdk-secondary-color: rgba(124, 96, 226, 0.13) !important;
        --sdk-secondary-hover: rgba(124, 96, 226, 0.22) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .pdf-sdk-root {
        --sdk-color-surface: rgba(24, 18, 46, 0.90) !important;
        --sdk-color-surface-alt: rgba(32, 25, 60, 0.84) !important;
        --sdk-color-canvas: rgba(16, 12, 34, 0.62) !important;
        --sdk-color-border-base: rgba(168, 142, 255, 0.20) !important;
        --sdk-color-border-dark: rgba(168, 142, 255, 0.30) !important;
        --sdk-color-text-base: #EFEAFF !important;
        --sdk-color-text-muted: #A69AC8 !important;
        --sdk-primary: #9B7BFF !important;
        --sdk-primary-color: #9B7BFF !important;
        --sdk-secondary-color: rgba(164, 136, 255, 0.15) !important;
        --sdk-secondary-hover: rgba(164, 136, 255, 0.25) !important;
      }
      @media (prefers-reduced-motion: reduce) {
        .agy-xingxi-bg-layer,
        #agy-xingxi-pet,
        #agy-xingxi-pet .agy-pet-bubble {
          transition-duration: 0.08s !important;
          transform: none;
        }
      }

      /* === Settings Modal 4K Top-Right Starry Portrait & Frosted Cards === */
      html[data-agy-skin="xingxi"] .settings-modal-container {
        background-color: #FAF7FF !important;
        background-image: url("${BASE}/bg_settings_4k.webp") !important;
        background-size: cover !important;
        background-position: right top !important;
        background-repeat: no-repeat !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border-color: rgba(140, 116, 226, 0.28) !important;
        box-shadow: 0 22px 54px rgba(48, 32, 108, 0.24) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .settings-modal-container {
        background-color: #141028 !important;
        background-image: url("${BASE}/bg_settings_night_4k.webp") !important;
        border-color: rgba(168, 142, 255, 0.26) !important;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.62) !important;
      }
      html[data-agy-skin="xingxi"] .settings-modal-container [data-testid="settings-sidebar"] {
        background-color: rgba(228, 218, 252, 0.50) !important;
        backdrop-filter: blur(16px) saturate(140%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(140%) !important;
        border-right: 1px solid rgba(255, 255, 255, 0.72) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .settings-modal-container [data-testid="settings-sidebar"] {
        background-color: rgba(20, 15, 38, 0.62) !important;
        border-right: 1px solid rgba(176, 152, 255, 0.18) !important;
      }
      html[data-agy-skin="xingxi"] .settings-modal-container .rounded-xl.border {
        background-color: rgba(255, 255, 255, 0.66) !important;
        backdrop-filter: blur(12px) saturate(135%) !important;
        -webkit-backdrop-filter: blur(12px) saturate(135%) !important;
        border-color: rgba(138, 112, 228, 0.22) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 4px 16px rgba(90, 66, 180, 0.06) !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] .settings-modal-container .rounded-xl.border {
        background-color: rgba(28, 22, 54, 0.68) !important;
        border-color: rgba(168, 142, 255, 0.20) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 4px 18px rgba(0, 0, 0, 0.28) !important;
      }
      html[data-agy-skin="xingxi"] .settings-modal-container [data-testid^="mode-option-"][aria-checked="true"],
      html[data-agy-skin="xingxi"] .settings-modal-container [data-testid^="mode-option-"][data-checked] {
        background: linear-gradient(135deg, rgba(124, 92, 250, 0.18) 0%, rgba(168, 139, 255, 0.12) 100%) !important;
        border-color: var(--primary) !important;
      }

      /* === Bottom Telemetry Capsule & Bento Card (Day & Night Starry Portrait) === */
      html[data-agy-skin="xingxi"] [data-testid="agy-telemetry-hud"] {
        background-color: rgba(132, 106, 228, 0.12) !important;
        border-color: rgba(138, 112, 228, 0.28) !important;
        color: #32255E !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="agy-telemetry-hud"] {
        background-color: rgba(155, 123, 255, 0.15) !important;
        border-color: rgba(176, 152, 255, 0.28) !important;
        color: #EAE2FF !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="agy-telemetry-hud"]:hover {
        background-color: rgba(132, 106, 228, 0.22) !important;
      }
      html[data-agy-skin="xingxi"] [data-testid="agy-telemetry-hud-pop"] {
        background-color: #FAF7FF !important;
        background-image: url("${BASE}/bg_settings_4k.webp") !important;
        background-size: 130% auto !important;
        background-position: right -4px top 0px !important;
        background-repeat: no-repeat !important;
        border: 1px solid rgba(138, 112, 228, 0.30) !important;
        box-shadow: 0 18px 44px rgba(52, 34, 116, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.90) !important;
        color: #221B3F !important;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] [data-testid="agy-telemetry-hud-pop"] {
        background-color: #16112C !important;
        background-image: url("${BASE}/bg_settings_night_4k.webp") !important;
        border: 1px solid rgba(176, 152, 255, 0.28) !important;
        box-shadow: 0 20px 48px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.10) !important;
        color: #EFEAFF !important;
      }
      [data-testid="agy-telemetry-hud-pop"]::before {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -14px;
        height: 14px;
      }

      /* === Interactive Desktop Pet Stage (#agy-xingxi-pet) === */
      #agy-xingxi-pet {
        position: fixed;
        left: 0;
        top: 0;
        z-index: 9990;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        transition: opacity 0.25s ease, filter 0.25s ease;
        will-change: transform;
      }
      #agy-xingxi-pet.agy-pet-hidden {
        opacity: 0 !important;
        pointer-events: none !important;
        visibility: hidden;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-pet:not(.agy-pet-snap-ready),
      html.dark[data-agy-pet-only="1"] #agy-xingxi-pet:not(.agy-pet-snap-ready) {
        filter: brightness(0.94) contrast(1.02) drop-shadow(0 6px 16px rgba(124, 92, 246, 0.22));
      }
      #agy-xingxi-pet.agy-pet-floating {
        filter: drop-shadow(0 8px 14px rgba(56, 38, 114, 0.26));
      }
      #agy-xingxi-pet.agy-pet-snap-ready {
        filter: drop-shadow(0 0 14px rgba(139, 92, 246, 0.76));
      }
      #agy-xingxi-pet .agy-pet-video-wrap {
        position: relative;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      #agy-xingxi-pet video,
      #agy-xingxi-pet .agy-pet-poster {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.06s linear;
      }
      #agy-xingxi-pet video.agy-vid-active,
      #agy-xingxi-pet .agy-pet-poster.agy-vid-active {
        opacity: 1;
      }
      /* Posture-adaptive interactive hitbox: covers cat ears when standing, wide sleeves when lying! */
      #agy-xingxi-pet .agy-pet-hitbox {
        position: absolute;
        left: 10%;
        width: 80%;
        bottom: 4%;
        height: 74%;
        pointer-events: auto;
        cursor: grab;
        border-radius: 32px;
      }
      #agy-xingxi-pet[data-posture="standing"] .agy-pet-hitbox {
        left: 26%;
        width: 48%;
        bottom: 3%;
        height: 91%;
      }
      #agy-xingxi-pet.agy-pet-dragging .agy-pet-hitbox {
        cursor: grabbing;
      }

      /* Peeking Anime Xingxi Bookmark when Pet is Hidden (Live2D 3-layer peeking head + independent double-twitch ears!) */
      @keyframes agy-ear-twitch-left {
        0%, 81%, 100% { transform: rotate(0deg); }
        83.5% { transform: rotate(-14deg); }
        86.5% { transform: rotate(2.5deg); }
        89.5% { transform: rotate(-9.5deg); }
        93% { transform: rotate(1.5deg); }
        96% { transform: rotate(0deg); }
      }
      @keyframes agy-ear-twitch-right {
        0%, 40%, 60%, 100% { transform: rotate(0deg); }
        42.5% { transform: rotate(14deg); }
        45.5% { transform: rotate(-2.5deg); }
        48.5% { transform: rotate(9.5deg); }
        52% { transform: rotate(-1.5deg); }
        55.5% { transform: rotate(0deg); }
      }
      @keyframes agy-ear-perk-left {
        0% { transform: rotate(0deg); }
        28% { transform: rotate(-15deg); }
        55% { transform: rotate(4deg); }
        78% { transform: rotate(-7deg); }
        100% { transform: rotate(1.5deg); }
      }
      @keyframes agy-ear-perk-right {
        0% { transform: rotate(0deg); }
        28% { transform: rotate(15deg); }
        55% { transform: rotate(-4deg); }
        78% { transform: rotate(7deg); }
        100% { transform: rotate(-1.5deg); }
      }
      #agy-xingxi-pet-tab {
        --agy-tab-x: 0px;
        --agy-tab-y: 0px;
        position: fixed;
        left: 0;
        top: 0;
        z-index: 9989;
        width: 112px;
        height: 78px;
        padding: 0;
        margin: 0;
        border: none;
        background: transparent;
        box-shadow: none;
        cursor: pointer;
        user-select: none;
        overflow: visible;
        transform: translate3d(var(--agy-tab-x), var(--agy-tab-y), 0) translateX(-100%);
        transition: opacity 0.22s ease;
      }
      #agy-xingxi-pet-tab .agy-pet-peek-clip {
        position: relative;
        display: block;
        width: 100%;
        height: 100%;
        overflow: hidden;
        pointer-events: none;
      }
      #agy-xingxi-pet-tab .agy-pet-peek-stage {
        position: relative;
        display: block;
        width: 100%;
        height: 100%;
        transform: translateY(5px);
        transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), filter 0.24s ease;
        filter: drop-shadow(0 2px 6px rgba(72, 48, 156, 0.20));
        will-change: transform;
      }
      #agy-xingxi-pet-tab .agy-pet-layer {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        pointer-events: none;
        user-select: none;
        -webkit-user-drag: none;
      }
      #agy-xingxi-pet-tab .agy-pet-ear {
        z-index: 1;
        will-change: transform;
      }
      #agy-xingxi-pet-tab .agy-pet-peek-head {
        z-index: 2;
      }
      #agy-xingxi-pet-tab .agy-pet-ear-left {
        transform-origin: 28.3% 45.7%;
        animation: agy-ear-twitch-left 7.2s ease-in-out infinite;
      }
      #agy-xingxi-pet-tab .agy-pet-ear-right {
        transform-origin: 70.9% 45.7%;
        animation: agy-ear-twitch-right 9.7s ease-in-out infinite;
      }
      #agy-xingxi-pet-tab[data-agy-running="1"] .agy-pet-ear-left {
        animation-duration: 4.1s;
      }
      #agy-xingxi-pet-tab[data-agy-running="1"] .agy-pet-ear-right {
        animation-duration: 5.4s;
      }
      #agy-xingxi-pet-tab[data-agy-running="1"] .agy-pet-peek-stage {
        filter: drop-shadow(0 2px 9px rgba(124, 92, 246, 0.42));
      }
      #agy-xingxi-pet-tab:hover,
      #agy-xingxi-pet-tab:focus-visible {
        outline: none;
      }
      #agy-xingxi-pet-tab:hover .agy-pet-peek-stage,
      #agy-xingxi-pet-tab:focus-visible .agy-pet-peek-stage {
        transform: translateY(0px);
        filter: drop-shadow(0 4px 12px rgba(118, 84, 246, 0.38));
      }
      #agy-xingxi-pet-tab:hover .agy-pet-ear-left,
      #agy-xingxi-pet-tab:focus-visible .agy-pet-ear-left {
        animation: agy-ear-perk-left 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #agy-xingxi-pet-tab:hover .agy-pet-ear-right,
      #agy-xingxi-pet-tab:focus-visible .agy-pet-ear-right {
        animation: agy-ear-perk-right 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #agy-xingxi-pet-tab .agy-pet-tab-tip {
        position: absolute;
        right: calc(100% + 2px);
        bottom: 12px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 22px;
        padding: 0 9px;
        border-radius: 999px;
        background: rgba(252, 249, 255, 0.92);
        backdrop-filter: blur(14px) saturate(145%);
        -webkit-backdrop-filter: blur(14px) saturate(145%);
        border: 1px solid rgba(138, 112, 228, 0.32);
        box-shadow: 0 4px 12px rgba(72, 48, 156, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.9);
        color: #6240E8;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", sans-serif;
        font-size: 11px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transform: translateX(6px) scale(0.95);
        transition: opacity 0.18s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #agy-xingxi-pet-tab .agy-pet-tab-tip::before {
        content: "✦";
        color: #F59E0B;
        font-size: 10px;
      }
      #agy-xingxi-pet-tab:hover .agy-pet-tab-tip,
      #agy-xingxi-pet-tab:focus-visible .agy-pet-tab-tip {
        opacity: 1;
        transform: translateX(0) scale(1);
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-pet-tab .agy-pet-peek-stage,
      html.dark[data-agy-pet-only="1"] #agy-xingxi-pet-tab .agy-pet-peek-stage {
        filter: drop-shadow(0 3px 9px rgba(0, 0, 0, 0.52));
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-pet-tab .agy-pet-tab-tip,
      html.dark[data-agy-pet-only="1"] #agy-xingxi-pet-tab .agy-pet-tab-tip {
        background: rgba(28, 22, 54, 0.92);
        border-color: rgba(176, 152, 255, 0.36);
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12);
        color: #D6C4FF;
      }
      @media (prefers-reduced-motion: reduce) {
        #agy-xingxi-pet-tab .agy-pet-ear-left,
        #agy-xingxi-pet-tab .agy-pet-ear-right {
          animation: none !important;
        }
      }
      #agy-xingxi-pet-tab.agy-tab-hidden {
        opacity: 0 !important;
        pointer-events: none !important;
        visibility: hidden;
      }

      /* Cute Floating Emote / Status Bubble */
      #agy-xingxi-pet .agy-pet-bubble {
        position: absolute;
        top: 8%;
        right: 10%;
        background: rgba(255, 255, 255, 0.93);
        border: 1px solid rgba(255, 214, 232, 0.95);
        box-shadow: 0 4px 12px rgba(112, 78, 210, 0.20);
        border-radius: 999px;
        padding: 2px 9px;
        font-size: 11px;
        font-weight: 600;
        color: #7048E8;
        pointer-events: none;
        opacity: 0;
        transform: translateY(6px) scale(0.88);
        transition: opacity 0.22s ease, transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        white-space: nowrap;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-pet .agy-pet-bubble,
      html.dark[data-agy-pet-only="1"] #agy-xingxi-pet .agy-pet-bubble {
        background: rgba(32, 25, 62, 0.94);
        border-color: rgba(192, 132, 252, 0.42);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.48);
        color: #E2D4FF;
      }
      #agy-xingxi-pet .agy-pet-bubble.agy-bubble-show {
        opacity: 1;
        transform: translateY(0) scale(1);
      }

      /* Right-Click Frosted Context Menu */
      #agy-xingxi-pet-menu {
        position: fixed;
        z-index: 100005;
        min-width: 192px;
        padding: 5px;
        border-radius: 12px;
        background: rgba(250, 247, 255, 0.96);
        backdrop-filter: blur(20px) saturate(150%);
        -webkit-backdrop-filter: blur(20px) saturate(150%);
        border: 1px solid rgba(142, 114, 236, 0.30);
        box-shadow: 0 14px 34px rgba(48, 32, 104, 0.22);
        color: #241C44;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", sans-serif;
        font-size: 12px;
        display: none;
        flex-direction: column;
        gap: 2px;
        user-select: none;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-pet-menu,
      html.dark[data-agy-pet-only="1"] #agy-xingxi-pet-menu {
        background: rgba(26, 20, 48, 0.96);
        border-color: rgba(176, 152, 255, 0.28);
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.62);
        color: #EFEAFF;
      }
      #agy-xingxi-pet-menu.agy-menu-open {
        display: flex;
      }
      #agy-xingxi-pet-menu button {
        all: unset;
        box-sizing: border-box;
        width: 100%;
        padding: 6px 10px;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        color: inherit;
        transition: background 0.12s ease;
      }
      #agy-xingxi-pet-menu button:hover {
        background: rgba(124, 92, 250, 0.14);
        color: #6D46F4;
      }
      html[data-agy-skin="xingxi"][data-agy-xingxi-tone="night"] #agy-xingxi-pet-menu button:hover,
      html.dark[data-agy-pet-only="1"] #agy-xingxi-pet-menu button:hover {
        background: rgba(155, 123, 255, 0.20);
        color: #D8C7FF;
      }
      #agy-xingxi-pet-menu .agy-menu-sep {
        height: 1px;
        margin: 3px 6px;
        background: rgba(138, 112, 228, 0.18);
      }
    `;
    document.head.appendChild(st);
  }

  // ============================================================================
  // 2. DOM Elements Setup (4K Stage + Double-Buffered Pet + Summon Tab + Menu)
  // ============================================================================
  let bgStage = null;
  let homeBgVid = null;
  let petEl = null;
  let petTabEl = null;
  let posterEl = null;
  let vidA = null;
  let vidB = null;
  let activeVid = null;
  let standbyVid = null;
  let bubbleEl = null;
  let hitboxEl = null;
  let menuEl = null;
  let bubbleTimer = null;

  let currentClipKey = "";
  let currentPosture = "lying"; // "lying" | "standing"
  let animLocked = false;
  let isAgentRunning = Boolean(window.__agyAgentRun);
  let isDragging = false;
  let isSleeping = false;
  let curScene = "chat";
  let lastUserActTs = Date.now();
  let approvalHintShown = false;
  let waitingApprovalActive = false;
  let codingPhaseActive = false;
  let thinkToCodeTimer = null;
  let runStartedTs = isAgentRunning ? Date.now() : 0;
  let lastCancelClickTs = 0;
  const THINK_STAGE_MS = 3000; // Stand & tilt head thinking for 3s -> lie down & type on starlight laptop
  const SLEEP_IDLE_MS = 180000; // 3 minutes quiet inactivity -> sleep_in -> sleep_loop

  function clearThinkToCodeTimer() {
    if (thinkToCodeTimer) {
      clearTimeout(thinkToCodeTimer);
      thinkToCodeTimer = null;
    }
  }

  // Smooth ledge Y-offset interpolation (0.155 when lying -> 0.028 when standing on ledge)
  let ledgeOverlapRatio = 0.155;
  let targetOverlapRatio = 0.155;

  function getSizeObj() {
    return SIZES.find((s) => s.id === petSizeId) || SIZES[1];
  }

  function showBubble(text, badgeSymbol, durationMs = 1900) {
    if (!bubbleEl) return;
    bubbleEl.textContent = "";
    if (badgeSymbol) {
      const sp = document.createElement("span");
      sp.style.color = badgeSymbol === "♥" ? "#EC4899" : "#8B5CF6";
      sp.style.marginRight = "3px";
      sp.textContent = badgeSymbol;
      bubbleEl.appendChild(sp);
    }
    bubbleEl.appendChild(document.createTextNode(text));
    bubbleEl.classList.add("agy-bubble-show");
    if (bubbleTimer) {
      clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    if (durationMs > 0) {
      bubbleTimer = setTimeout(() => {
        bubbleEl.classList.remove("agy-bubble-show");
      }, durationMs);
    }
  }

  function createVidElement() {
    const v = document.createElement("video");
    v.playsInline = true;
    v.muted = true;
    v.preload = "auto";
    return v;
  }

  function ensureHomeBgVideoMounted() {
    if (!HOME_VIDEO_URL || homeBgVid || !bgStage) return;
    const homeLayer = bgStage.querySelector("#agy-xingxi-bg-home");
    if (!homeLayer) return;
    homeBgVid = document.createElement("video");
    homeBgVid.id = "agy-xingxi-bg-home-vid";
    homeBgVid.src = HOME_VIDEO_URL;
    homeBgVid.muted = true;
    homeBgVid.loop = true;
    homeBgVid.playsInline = true;
    homeBgVid.preload = "metadata";
    homeBgVid.addEventListener("playing", () => {
      if (skinEnabled && bgAnimEnabled && curScene === "home" && !document.hidden) {
        homeBgVid.classList.add("agy-bg-vid-ready");
      }
    });
    homeLayer.appendChild(homeBgVid);
  }

  function mountDom() {
    injectSkinCss();
    if (!document.body) return;

    document.documentElement.setAttribute("data-agy-os", IS_MAC ? "mac" : "win");

    if (!bgStage) {
      bgStage = document.createElement("div");
      bgStage.id = "agy-xingxi-bg-stage";
      bgStage.innerHTML =
        `<div id="agy-xingxi-bg-home" class="agy-xingxi-bg-layer"></div>` +
        `<div id="agy-xingxi-bg-chat" class="agy-xingxi-bg-layer"></div>` +
        `<div id="agy-xingxi-bg-settings" class="agy-xingxi-bg-layer"></div>`;
      document.body.prepend(bgStage);
    }

    if (!petEl) {
      petEl = document.createElement("div");
      petEl.id = "agy-xingxi-pet";
      petEl.setAttribute("data-posture", petMode === "floating" ? "standing" : "lying");
      const wrap = document.createElement("div");
      wrap.className = "agy-pet-video-wrap";

      posterEl = document.createElement("img");
      posterEl.className = "agy-pet-poster agy-vid-active";
      posterEl.src = petMode === "floating" ? `${BASE}/poster_standing.webp` : `${BASE}/poster_lying.webp`;
      posterEl.alt = "";

      vidA = createVidElement();
      vidB = createVidElement();
      activeVid = vidA;
      standbyVid = vidB;

      bubbleEl = document.createElement("div");
      bubbleEl.className = "agy-pet-bubble";

      hitboxEl = document.createElement("div");
      hitboxEl.className = "agy-pet-hitbox";
      hitboxEl.title = "摸头星芒互动 · 点身欢跳 · 按住拖拽 · 右键基米菜单";

      wrap.appendChild(posterEl);
      wrap.appendChild(vidA);
      wrap.appendChild(vidB);
      petEl.appendChild(wrap);
      petEl.appendChild(bubbleEl);
      petEl.appendChild(hitboxEl);
      document.body.appendChild(petEl);

      bindPetInteractions();
    }

    if (!petTabEl) {
      petTabEl = document.createElement("button");
      petTabEl.type = "button";
      petTabEl.id = "agy-xingxi-pet-tab";
      petTabEl.className = "agy-tab-hidden";
      petTabEl.title = "点击唤回基米桌宠 · 右键打开菜单";
      petTabEl.innerHTML =
        `<span class="agy-pet-tab-tip">唤回基米</span>` +
        `<span class="agy-pet-peek-clip">` +
          `<span class="agy-pet-peek-stage">` +
            `<img class="agy-pet-layer agy-pet-ear agy-pet-ear-left" src="${PET_EAR_LEFT_URL}" alt="" draggable="false" />` +
            `<img class="agy-pet-layer agy-pet-ear agy-pet-ear-right" src="${PET_EAR_RIGHT_URL}" alt="" draggable="false" />` +
            `<img class="agy-pet-layer agy-pet-peek-head" src="${PET_PEEK_HEAD_URL}" alt="" draggable="false" />` +
          `</span>` +
        `</span>`;
      petTabEl.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.__agyShowXingxiPet();
      });
      petTabEl.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openContextMenu(e.clientX, e.clientY);
      });
      document.body.appendChild(petTabEl);
    }

    if (!menuEl) {
      menuEl = document.createElement("div");
      menuEl.id = "agy-xingxi-pet-menu";
      document.body.appendChild(menuEl);
      document.addEventListener("pointerdown", (e) => {
        if (menuEl && !menuEl.contains(e.target)) menuEl.classList.remove("agy-menu-open");
      });
      window.addEventListener("blur", () => {
        if (menuEl) menuEl.classList.remove("agy-menu-open");
      });
    }

    document.addEventListener("visibilitychange", () => {
      syncMediaPlaybackState();
      if (!document.hidden && isEngineActive()) requestLayoutWake();
    });

    let lastFocusedInputBox = null;
    window.__agyGetLastFocusedInputBox = () => lastFocusedInputBox;
    document.addEventListener("focusin", (e) => {
      const box = e.target && e.target.closest ? e.target.closest('[data-testid="agent-input-box"]') : null;
      if (box && box !== lastFocusedInputBox) {
        lastFocusedInputBox = box;
        if (isEngineActive()) requestLayoutWake();
      }
    }, { passive: true });

    if (SYS_DARK_MQL && typeof SYS_DARK_MQL.addEventListener === "function") {
      SYS_DARK_MQL.addEventListener("change", () => {
        if (skinTonePref === "auto") {
          const nextT = resolveEffectiveTone();
          if (nextT !== skinTone) {
            skinTone = nextT;
            if (skinEnabled) {
              applySkinAttributes();
              requestLayoutWake();
              emitSkinChange();
            }
          }
        }
      });
    }

    const bumpActivity = (e) => {
      lastUserActTs = Date.now();
      if (petEl && e && e.target && petEl.contains(e.target)) return;
      if (isSleeping) {
        wakeFromSleep("activity");
      }
    };
    window.addEventListener("pointerdown", bumpActivity, { passive: true });
    window.addEventListener("keydown", bumpActivity, { passive: true });
    window.addEventListener("wheel", bumpActivity, { passive: true });

    curScene = detectScene();
    applySkinAttributes();
    setTimeout(syncNativeTitleBarOverlay, 250);
    setTimeout(syncNativeTitleBarOverlay, 900);
    if (isEngineActive() && petVisible) {
      bootInitialClip();
    }
    setupEventDrivenTrackers();
  }

  // ============================================================================
  // 3. Zero-Flicker Double-Buffered Video Switcher & State Machine
  // ============================================================================
  function shouldPetPlayNow() {
    return isEngineActive() && petVisible && curScene !== "settings" && !document.hidden;
  }

  function syncMediaPlaybackState() {
    syncHomeBgVideo();
    if (!shouldPetPlayNow()) {
      stopThinkCue();
      stopCodingCue();
      stopDragCue();
      if (activeVid && !activeVid.paused) {
        try { activeVid.pause(); } catch (e) {}
      }
      if (standbyVid && !standbyVid.paused) {
        try { standbyVid.pause(); } catch (e) {}
      }
    } else if (activeVid && activeVid.paused && currentClipKey) {
      const meta = CLIPS[currentClipKey];
      if (meta && meta.loop && !animLocked) {
        activeVid.play().catch(() => {});
      }
    }
  }

  function playClip(key, onEndedCallback) {
    const meta = CLIPS[key];
    if (!meta || !standbyVid || !activeVid) return;

    ensureClipsWarm(key);
    currentClipKey = key;
    currentPosture = meta.posture;
    if (petEl) petEl.setAttribute("data-posture", currentPosture);
    targetOverlapRatio = meta.posture === "lying" ? 0.155 : 0.028;
    requestLayoutWake();

    if (!shouldPetPlayNow()) return;

    const srcUrl = blobUrls[key] || meta.url;
    const next = standbyVid;
    const prev = activeVid;

    next.onended = null;
    next.loop = Boolean(meta.loop);
    const useSound = Boolean(petSound && meta.hasAudio && meta.gain > 0);
    next.muted = !useSound;
    if (useSound) {
      try { next.volume = meta.gain; } catch (e) {}
    }

    if (next.dataset.clipKey !== key || next.src !== srcUrl) {
      next.src = srcUrl;
      next.dataset.clipKey = key;
    }
    try {
      next.currentTime = 0;
    } catch (e) {}

    let swapped = false;
    const commitSwap = () => {
      if (swapped || currentClipKey !== key) return;
      swapped = true;
      next.classList.add("agy-vid-active");
      prev.classList.remove("agy-vid-active");
      if (posterEl) posterEl.classList.remove("agy-vid-active");
      try {
        prev.pause();
      } catch (e) {}
      activeVid = next;
      standbyVid = prev;
    };

    if (!meta.loop && onEndedCallback) {
      next.onended = () => {
        if (currentClipKey === key) onEndedCallback();
      };
    }

    const playPromise = next.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          if (typeof next.requestVideoFrameCallback === "function") {
            next.requestVideoFrameCallback(() => commitSwap());
            setTimeout(commitSwap, 65);
          } else {
            commitSwap();
          }
        })
        .catch(() => {
          next.muted = true;
          next.play().then(commitSwap).catch(() => {});
        });
    } else {
      commitSwap();
    }
  }

  function bootInitialClip() {
    const initKey = petMode === "floating"
      ? (isAgentRunning ? "stand_think" : "stand_idle")
      : (isAgentRunning ? "stand_think" : "lying_idle");
    ledgeOverlapRatio = CLIPS[initKey].posture === "lying" ? 0.155 : 0.028;
    playClip(initKey);
  }

  function enterIdleForCurrentMode() {
    clearThinkToCodeTimer();
    codingPhaseActive = false;
    waitingApprovalActive = false;
    runStartedTs = 0;
    animLocked = false;
    isSleeping = false;
    stopThinkCue();
    stopCodingCue();
    stopDragCue();
    if (isAgentRunning) {
      enterThinkingState();
      return;
    }
    if (petMode === "floating") {
      playClip("stand_idle");
    } else if (currentPosture === "standing") {
      animLocked = true;
      playClip("lie_back", () => {
        animLocked = false;
        if (isAgentRunning) enterThinkingState();
        else if (petMode === "floating") playClip("stand_idle");
        else playClip("lying_idle");
      });
    } else {
      playClip("lying_idle");
    }
  }

  function scheduleDockedCodingTransition(delayMs = THINK_STAGE_MS) {
    clearThinkToCodeTimer();
    thinkToCodeTimer = setTimeout(() => {
      thinkToCodeTimer = null;
      if (!isAgentRunning || isDragging || petMode !== "docked") return;
      if (animLocked || waitingApprovalActive) {
        scheduleDockedCodingTransition(850);
        return;
      }
      codingPhaseActive = true;
      stopThinkCue();
      if (currentPosture === "standing") {
        animLocked = true;
        playClip("lie_back", () => {
          animLocked = false;
          if (!isAgentRunning) {
            playClip("lying_idle");
            return;
          }
          if (petMode !== "docked") {
            playClip("stand_think");
            return;
          }
          showBubble("交给基米，开敲！", "✦", 2200);
          playCodingCueOnce();
          playClip("lying_coding");
        });
      } else {
        showBubble("交给基米，开敲！", "✦", 2200);
        playCodingCueOnce();
        playClip("lying_coding");
      }
    }, delayMs);
  }

  function resumeActiveAgentPose() {
    if (!isAgentRunning) {
      enterIdleForCurrentMode();
      return;
    }
    if (petMode === "floating" || waitingApprovalActive) {
      playClip("stand_think");
      return;
    }
    if (codingPhaseActive) {
      if (currentPosture === "standing") {
        animLocked = true;
        playClip("lie_back", () => {
          animLocked = false;
          if (!isAgentRunning) playClip("lying_idle");
          else if (petMode !== "docked") playClip("stand_think");
          else {
            playCodingCueOnce();
            playClip("lying_coding");
          }
        });
      } else {
        playClip("lying_coding");
      }
    } else {
      enterThinkingState();
    }
  }

  function enterThinkingState() {
    clearThinkToCodeTimer();
    stopCodingCue();
    approvalHintShown = false;
    waitingApprovalActive = false;
    codingPhaseActive = false;
    if (!runStartedTs) runStartedTs = Date.now();
    if (isSleeping) {
      isSleeping = false;
      animLocked = false;
    }
    showBubble("让我看看…", "✦", 2600);
    if (petMode === "floating") {
      animLocked = false;
      if (currentClipKey !== "stand_think") {
        playThinkCueOnce();
        playClip("stand_think");
      }
    } else {
      if (currentPosture === "lying" && currentClipKey !== "jump_up") {
        animLocked = true;
        playClip("jump_up", () => {
          animLocked = false;
          if (!isAgentRunning) {
            enterIdleForCurrentMode();
            return;
          }
          if (petMode !== "docked") {
            playClip("stand_think");
            return;
          }
          playThinkCueOnce();
          playClip("stand_think");
          scheduleDockedCodingTransition(THINK_STAGE_MS);
        });
      } else if (!animLocked) {
        if (currentClipKey !== "stand_think") {
          playThinkCueOnce();
          playClip("stand_think");
        }
        scheduleDockedCodingTransition(THINK_STAGE_MS);
      }
    }
  }

  function finishLyingEmote() {
    animLocked = false;
    if (isDragging) return;
    if (isAgentRunning) resumeActiveAgentPose();
    else if (petMode === "floating") playClip("stand_idle");
    else playClip("lying_idle");
  }

  function triggerCodingPreview() {
    if (animLocked || isDragging || isAgentRunning) return;
    isSleeping = false;
    const startPreview = () => {
      showBubble("基米码字中～", "✦", 2400);
      playCodingCueOnce();
      playClip("lying_coding");
      clearThinkToCodeTimer();
      thinkToCodeTimer = setTimeout(() => {
        thinkToCodeTimer = null;
        if (!isAgentRunning && !isDragging && !animLocked && currentClipKey === "lying_coding") {
          showBubble("演示收工啦～", "✦", 1600);
          playClip("lying_idle");
        }
      }, 6200);
    };
    if (petMode === "floating") {
      dockBackToInputLedge();
      setTimeout(() => {
        if (!isAgentRunning && !animLocked && petMode === "docked") startPreview();
      }, 900);
    } else if (currentPosture === "standing") {
      animLocked = true;
      playClip("lie_back", () => {
        animLocked = false;
        if (!isAgentRunning) startPreview();
      });
    } else {
      startPreview();
    }
  }

  function triggerLyingHeadpat() {
    if (animLocked && !isSleeping) return;
    isSleeping = false;
    const lines = [
      ["♥", "喵呜～好舒服呀"],
      ["♥", "咪～基米最喜欢摸摸头啦！"],
      ["♥", "呼噜噜～耳尖好暖呀"],
    ];
    const pick = lines[Math.floor(Math.random() * lines.length)];
    showBubble(pick[1], pick[0], 2600);
    animLocked = true;
    playClip("lying_headpat", finishLyingEmote);
  }

  function triggerLyingSpell() {
    if (animLocked && !isSleeping) return;
    isSleeping = false;
    const lines = [
      ["✦", "蹭蹭～星芒魔法绽放！"],
      ["✦", "星光祈愿，魔力满满！"],
      ["♥", "喵呜～星芒加持 100%！"],
    ];
    const pick = lines[Math.floor(Math.random() * lines.length)];
    showBubble(pick[1], pick[0], 2600);
    animLocked = true;
    playClip("lying_spell", finishLyingEmote);
  }

  function enterSleepState() {
    if (isSleeping || animLocked || isDragging || isAgentRunning || petMode !== "docked" || currentPosture !== "lying") return;
    isSleeping = true;
    showBubble("呼噜…星光好暖呀", "💤", 4500);
    playClip("sleep_in", () => {
      if (!isSleeping || isDragging || isAgentRunning || petMode !== "docked") return;
      playClip("sleep_loop");
    });
  }

  function wakeFromSleep(reason) {
    if (!isSleeping) return;
    isSleeping = false;
    animLocked = false;
    lastUserActTs = Date.now();
    if (reason === "agent_run" || isAgentRunning) {
      enterThinkingState();
    } else if (reason === "pet_click") {
      triggerLyingHeadpat();
    } else {
      showBubble("唔…醒啦醒啦！", "✦", 1800);
      if (petMode === "floating") playClip("stand_idle");
      else playClip("lying_idle");
    }
  }

  function triggerStandAlert() {
    if (!isAgentRunning || animLocked || isDragging) return;
    clearThinkToCodeTimer();
    stopThinkCue();
    stopCodingCue();
    approvalHintShown = true;
    waitingApprovalActive = true;
    showBubble("等你点确认哦～", "✦", 0);
    animLocked = true;
    playClip("stand_alert", () => {
      animLocked = false;
      if (isDragging) return;
      if (isAgentRunning) {
        if (waitingApprovalActive || petMode === "floating") {
          playClip("stand_think");
        } else {
          codingPhaseActive = true;
          resumeActiveAgentPose();
        }
      } else {
        enterIdleForCurrentMode();
      }
    });
  }

  function handlePetClick(isHeadZone) {
    lastUserActTs = Date.now();
    if (isSleeping) {
      wakeFromSleep(isAgentRunning ? "agent_run" : "pet_click");
      return;
    }
    if (animLocked) return;

    // Docked lying headpat while coding: affectionate coding boost -> returns directly to lying_coding!
    if (isHeadZone && petMode === "docked" && currentClipKey === "lying_coding" && isAgentRunning) {
      showBubble("边摸头边敲代码，效率翻倍！", "♥", 2400);
      animLocked = true;
      playClip("lying_headpat", finishLyingEmote);
      return;
    }

    // Docked lying headpat when idle: 70% gentle headpat reaction (lying_headpat) + 30% starry spell surprise (lying_spell)
    if (isHeadZone && petMode === "docked" && currentPosture === "lying" && !isAgentRunning) {
      if (Math.random() < 0.70) triggerLyingHeadpat();
      else triggerLyingSpell();
      return;
    }

    const lines = isHeadZone
      ? [["♥", "嘿嘿，摸到猫耳啦～"], ["✦", "基米充能 100%！"]]
      : [["♥", "喵～活力满满！"], ["✦", "星光加持！"], ["♥", "基米在呢！"]];
    const pick = lines[Math.floor(Math.random() * lines.length)];
    showBubble(pick[1], pick[0], 2000);

    if (petMode === "floating") {
      animLocked = true;
      playClip("stand_jump", () => {
        animLocked = false;
        if (isAgentRunning) {
          playClip("stand_think");
        } else {
          playClip("stand_idle");
        }
      });
    } else if (currentPosture === "lying") {
      animLocked = true;
      playClip("jump_up", () => {
        playClip("stand_jump", () => {
          playClip("lie_back", () => {
            animLocked = false;
            if (isAgentRunning) resumeActiveAgentPose();
            else playClip("lying_idle");
          });
        });
      });
    } else {
      animLocked = true;
      playClip("stand_jump", () => {
        animLocked = false;
        if (isAgentRunning) {
          resumeActiveAgentPose();
        } else {
          enterIdleForCurrentMode();
        }
      });
    }
  }

  // ============================================================================
  // 4. Drag-and-Drop + Magnetic Input-Box Ledge Docking
  // ============================================================================
  function resolveBoxTarget(box) {
    if (!box || !box.isConnected) return null;
    const r = box.getBoundingClientRect();
    if (r.width <= 180 || r.height <= 32 || r.bottom <= 0 || r.top >= window.innerHeight) return null;
    const composer =
      box.querySelector(".surface-composer") ||
      box.querySelector("#antigravity\\.agentSidePanelInputBox") ||
      box;
    const cr = composer.getBoundingClientRect();
    const useComp = cr.width > 160 && cr.height > 28;
    return { el: useComp ? composer : box, rect: useComp ? cr : r };
  }

  function findPrimaryInputCard() {
    const focused = window.__agyGetLastFocusedInputBox && window.__agyGetLastFocusedInputBox();
    if (focused) {
      const fHit = resolveBoxTarget(focused);
      if (fHit) return fHit;
    }
    const boxes = document.querySelectorAll('[data-testid="agent-input-box"]');
    let bestHit = null;
    let bestArea = 0;
    for (let i = 0; i < boxes.length; i++) {
      const hit = resolveBoxTarget(boxes[i]);
      if (hit) {
        const area = hit.rect.width * hit.rect.height;
        if (area > bestArea) {
          bestArea = area;
          bestHit = hit;
        }
      }
    }
    return bestHit;
  }

  function getDockAnchorPx(cardRect, petW, petH, overlapRatio) {
    const left = Math.min(window.innerWidth - petW - 4, Math.max(8, cardRect.right - petW + 16));
    const top = Math.max(24, cardRect.top - petH * (1 - overlapRatio));
    return { left, top };
  }

  function setPetPositionPx(x, y) {
    if (!petEl) return;
    const tf = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    if (petEl.style.transform !== tf) petEl.style.transform = tf;
  }

  function bindPetInteractions() {
    let startX = 0, startY = 0;
    let origLeft = 0, origTop = 0;
    let moved = false;
    let pointerId = null;

    hitboxEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (menuEl) menuEl.classList.remove("agy-menu-open");

      pointerId = e.pointerId;
      hitboxEl.setPointerCapture(pointerId);
      startX = e.clientX;
      startY = e.clientY;
      const r = petEl.getBoundingClientRect();
      origLeft = r.left;
      origTop = r.top;
      moved = false;
      isDragging = false;
    });

    hitboxEl.addEventListener("pointermove", (e) => {
      if (pointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 6) return;

      if (!moved) {
        moved = true;
        isDragging = true;
        isSleeping = false;
        animLocked = false;
        clearThinkToCodeTimer();
        stopThinkCue();
        stopCodingCue();
        petEl.classList.add("agy-pet-dragging");
        if (petMode === "docked") {
          petMode = "floating";
          petEl.classList.add("agy-pet-floating");
        }
        const dragLines = [
          ["✦", "唔哇～轻点拎呀！"],
          ["✦", "诶诶～飞起来啦！"],
        ];
        const dPick = dragLines[Math.floor(Math.random() * dragLines.length)];
        showBubble(dPick[1], dPick[0], 2200);
        playDragCueOnce();
        playClip("drag_dangle");
      }

      const sz = getSizeObj();
      const nextLeft = Math.max(-sz.w * 0.18, Math.min(window.innerWidth - sz.w * 0.82, origLeft + dx));
      const nextTop = Math.max(24, Math.min(window.innerHeight - sz.h * 0.92, origTop + dy));
      setPetPositionPx(nextLeft, nextTop);

      floatPos = {
        xRatio: (nextLeft + sz.w * 0.5) / Math.max(1, window.innerWidth),
        yRatio: (nextTop + sz.h * 0.95) / Math.max(1, window.innerHeight),
      };

      const found = findPrimaryInputCard();
      if (found) {
        const cr = found.rect;
        const footX = nextLeft + sz.w * 0.5;
        const footY = nextTop + sz.h * 0.95;
        const nearLedge =
          footX >= cr.left + cr.width * 0.45 &&
          footX <= cr.right + 48 &&
          Math.abs(footY - cr.top) <= 68;
        petEl.classList.toggle("agy-pet-snap-ready", nearLedge);
      }
    });

    const finishPointer = (e) => {
      if (pointerId !== e.pointerId) return;
      try {
        hitboxEl.releasePointerCapture(pointerId);
      } catch (err) {}
      pointerId = null;
      petEl.classList.remove("agy-pet-dragging");

      if (!moved) {
        isDragging = false;
        const hbRect = hitboxEl.getBoundingClientRect();
        const relY = hbRect.height > 1 ? (e.clientY - hbRect.top) / hbRect.height : 0.6;
        handlePetClick(relY <= 0.46);
        return;
      }

      isDragging = false;
      stopDragCue();
      const shouldSnap = petEl.classList.contains("agy-pet-snap-ready");
      petEl.classList.remove("agy-pet-snap-ready");

      if (shouldSnap) {
        dockBackToInputLedge();
      } else {
        petMode = "floating";
        petEl.classList.add("agy-pet-floating");
        savePrefs();
        if (isAgentRunning) {
          showBubble("悬浮陪读中…", "✦", 2000);
          playClip("stand_think");
        } else {
          showBubble("落地站稳啦～", "✦", 1500);
          playClip("stand_idle");
        }
        requestLayoutWake();
      }
    };

    hitboxEl.addEventListener("pointerup", finishPointer);
    hitboxEl.addEventListener("pointercancel", finishPointer);

    hitboxEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openContextMenu(e.clientX, e.clientY);
    });
  }

  function dockBackToInputLedge() {
    petMode = "docked";
    isSleeping = false;
    petEl.classList.remove("agy-pet-floating");
    savePrefs();
    requestLayoutWake();
    showBubble("回到窗台啦～", "✦", 1800);
    if (isAgentRunning) {
      codingPhaseActive = true;
      resumeActiveAgentPose();
    } else if (currentPosture === "standing") {
      animLocked = true;
      playClip("lie_back", () => {
        animLocked = false;
        if (isAgentRunning) enterThinkingState();
        else playClip("lying_idle");
      });
    } else {
      playClip("lying_idle");
    }
  }

  function openContextMenu(cx, cy) {
    if (!menuEl) return;
    const szObj = getSizeObj();
    menuEl.textContent = "";

    const addBtn = (label, rightBadge, fn) => {
      const b = document.createElement("button");
      const sL = document.createElement("span");
      sL.textContent = label;
      const sR = document.createElement("span");
      sR.style.opacity = "0.65";
      sR.style.fontSize = "11px";
      sR.textContent = rightBadge || "";
      b.appendChild(sL);
      b.appendChild(sR);
      b.onclick = (ev) => {
        ev.stopPropagation();
        menuEl.classList.remove("agy-menu-open");
        fn();
      };
      menuEl.appendChild(b);
    };
    const addSep = () => {
      const d = document.createElement("div");
      d.className = "agy-menu-sep";
      menuEl.appendChild(d);
    };

    if (!petVisible) {
      addBtn("🐾 唤回基米桌宠", "显示", () => window.__agyShowXingxiPet());
    } else {
      addBtn("✨ 立刻欢跳一下", "连招", () => handlePetClick(false));
      if (petMode === "docked" && currentPosture === "lying" && !isAgentRunning) {
        addBtn("💻 趴窗台敲星芒笔电", "码字", () => triggerCodingPreview());
        addBtn("🥰 温柔摸头互动", "摸头", () => triggerLyingHeadpat());
        addBtn("🪄 施展星芒魔法", "魔法", () => triggerLyingSpell());
      }
      if (petMode === "floating") {
        addBtn("📍 归位到输入框窗台", "吸附", () => dockBackToInputLedge());
      } else {
        addBtn("🐾 切换到站立悬浮", "自由", () => {
          const found = findPrimaryInputCard();
          if (found) {
            const r = found.rect;
            floatPos = {
              xRatio: Math.min(0.92, (r.right - 60) / Math.max(1, window.innerWidth)),
              yRatio: Math.max(0.25, (r.top - 12) / Math.max(1, window.innerHeight)),
            };
          }
          clearThinkToCodeTimer();
          stopCodingCue();
          petMode = "floating";
          petEl.classList.add("agy-pet-floating");
          savePrefs();
          animLocked = false;
          playClip(isAgentRunning ? "stand_think" : "stand_idle");
          requestLayoutWake();
        });
      }
    }

    addSep();
    if (petOnlyMode) {
      addBtn("✨ 切回基米全套 (4K视频)", "全套", () => {
        window.__agySetXingxiSkin(true);
        showBubble("已切回基米全套增强", "✦", 1600);
      });
    } else {
      const toneMenuLabel =
        skinTonePref === "auto"
          ? `🌗 色调：跟随系统 (${skinTone === "night" ? "夜" : "昼"})`
          : skinTone === "night"
            ? "🌙 色调：基米·夜幕"
            : "☀️ 色调：基米·昼窗";
      addBtn(
        toneMenuLabel,
        `${MOD_HINT}N`,
        () => {
          const order = ["day", "night", "auto"];
          const nextPref = order[(order.indexOf(skinTonePref) + 1) % order.length];
          window.__agySetXingxiTone(nextPref);
          showBubble(
            nextPref === "auto"
              ? `已设为跟随系统 (${skinTone === "night" ? "夜幕" : "昼窗"})`
              : skinTone === "night"
                ? "已切换为基米·夜幕"
                : "已切换为基米·昼窗",
            "✦",
            1600
          );
        }
      );

      if (HOME_VIDEO_URL) {
        addBtn(
          bgAnimEnabled ? "🎬 首页：动态星窗 4K" : "🖼️ 首页：异色瞳原画 4K",
          bgAnimEnabled ? "动态" : "原画",
          () => {
            bgAnimEnabled = !bgAnimEnabled;
            savePrefs();
            applySkinAttributes();
            requestLayoutWake();
            showBubble(bgAnimEnabled ? "已开启首页动态星窗" : "已切换为异色瞳静态原画", "✦", 1600);
          }
        );
      }

      addBtn("🎨 仅留基米 (随原生主题)", "解耦", () => {
        window.__agySetXingxiPetOnly(true);
        showBubble("背景已交给原生主题，基米留下来陪你～", "✦", 1800);
      });
    }

    addBtn(
      petSound ? "🔊 互动音效：已开启" : "🔇 互动音效：已静音",
      petSound ? "ON" : "OFF",
      () => {
        petSound = !petSound;
        if (!petSound) {
          stopThinkCue();
          stopCodingCue();
          stopDragCue();
        }
        if (activeVid) {
          const meta = CLIPS[currentClipKey];
          const useSnd = Boolean(petSound && meta && meta.hasAudio && meta.gain > 0);
          activeVid.muted = !useSnd;
          if (useSnd) {
            try { activeVid.volume = meta.gain; } catch (e) {}
          }
        }
        savePrefs();
        showBubble(petSound ? "互动音效已开启" : "已切换为静音", "✦", 1500);
      }
    );

    addBtn(`📏 桌宠尺寸：${szObj.label}`, "切换", () => {
      const idx = SIZES.findIndex((s) => s.id === petSizeId);
      petSizeId = SIZES[(idx + 1) % SIZES.length].id;
      savePrefs();
      requestLayoutWake();
    });

    addSep();
    if (petVisible) {
      addBtn("🙈 把基米收纳为书签", "隐藏", () => {
        petVisible = false;
        savePrefs();
        applySkinAttributes();
        requestLayoutWake();
      });
    }
    addBtn(petOnlyMode ? "💫 关闭基米 (纯净原生)" : "💫 关闭皮肤与基米", `${MOD_HINT}S`, () => {
      if (petOnlyMode) window.__agySetXingxiPetOnly(false);
      else window.__agyToggleXingxiSkin();
    });

    menuEl.style.left = "-9999px";
    menuEl.style.top = "-9999px";
    menuEl.classList.add("agy-menu-open");
    const mr = menuEl.getBoundingClientRect();
    const mw = mr.width || 196;
    const mh = mr.height || 260;
    menuEl.style.left = `${Math.max(8, Math.min(cx, window.innerWidth - mw - 8))}px`;
    menuEl.style.top = `${Math.max(8, Math.min(cy - mh * 0.5, window.innerHeight - mh - 8))}px`;
  }

  // ============================================================================
  // 5. Scene Detector + Browser-Hole Cutout + Event-Driven dt Tracker
  // ============================================================================
  function detectScene() {
    const backdrop = document.querySelector(".settings-modal-backdrop");
    if (
      backdrop &&
      backdrop.getAttribute("aria-hidden") !== "true" &&
      !backdrop.classList.contains("animate-modalFadeOut")
    ) {
      const br = backdrop.getBoundingClientRect();
      if (br.width > 100 && br.height > 100) {
        const cs = window.getComputedStyle(backdrop);
        if (cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity || "1") > 0.05) {
          return "settings";
        }
      }
    }
    const homeEl = document.querySelector('[data-testid="home-greeting"]');
    if (homeEl) {
      const hr = homeEl.getBoundingClientRect();
      if (hr.width > 20 && hr.height > 10) return "home";
    }
    return "chat";
  }

  function detectAgentRunningFallback() {
    if (typeof window.__agyAgentRun === "boolean") return window.__agyAgentRun;
    return Boolean(
      document.querySelector('[data-testid="input-cancel-button"]') ||
      document.querySelector('[data-testid="send-button-loading"]')
    );
  }

  function syncBrowserHoleClip() {
    if (!bgStage) return;
    if (!skinEnabled || !document.body || document.body.getAttribute("data-has-browser-hole") !== "true") {
      if (bgStage.style.clipPath) bgStage.style.clipPath = "";
      return;
    }
    const holes = document.querySelectorAll('[data-browser-hole]:not([data-browser-hole="false"])');
    if (!holes.length) {
      if (bgStage.style.clipPath) bgStage.style.clipPath = "";
      return;
    }
    const W = window.innerWidth;
    const H = window.innerHeight;
    let poly = `0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px, 0px 0px`;
    let anyValid = false;
    for (let i = 0; i < holes.length; i++) {
      const r = holes[i].getBoundingClientRect();
      if (r.width > 8 && r.height > 8 && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H) {
        const x1 = Math.max(0, Math.floor(r.left));
        const y1 = Math.max(0, Math.floor(r.top));
        const x2 = Math.min(W, Math.ceil(r.right));
        const y2 = Math.min(H, Math.ceil(r.bottom));
        poly += `, ${x1}px ${y1}px, ${x1}px ${y2}px, ${x2}px ${y2}px, ${x2}px ${y1}px, ${x1}px ${y1}px`;
        anyValid = true;
      }
    }
    const nextClip = anyValid ? `polygon(evenodd, ${poly})` : "";
    if (bgStage.style.clipPath !== nextClip) bgStage.style.clipPath = nextClip;
  }

  let hadSkinTitleBar = false;
  function syncNativeTitleBarOverlay() {
    try {
      const api = window.electronNative;
      if (!api || typeof api.setTitleBarOverlay !== "function") return;
      if (skinEnabled) {
        hadSkinTitleBar = true;
        const sym =
          skinTone === "night"
            ? "#F8F5FF"
            : curScene === "settings"
              ? "#4A3B7C"
              : "#F8F5FF";
        api.setTitleBarOverlay({ color: "#00000000", symbolColor: sym }).catch(() => {});
      } else if (hadSkinTitleBar) {
        hadSkinTitleBar = false;
        const isDark = document.documentElement.classList.contains("dark") || document.body.classList.contains("dark");
        api.setTitleBarOverlay({
          color: isDark ? "#131313" : "#FAFAFA",
          symbolColor: isDark ? "#FAFAFA" : "#221B3F",
        }).catch(() => {});
      }
    } catch (e) {}
  }

  function syncHomeBgVideo() {
    const shouldPlay = Boolean(HOME_VIDEO_URL && skinEnabled && bgAnimEnabled && curScene === "home" && !document.hidden);
    if (shouldPlay && !homeBgVid) {
      ensureHomeBgVideoMounted();
    }
    if (!homeBgVid) return;
    if (shouldPlay) {
      if (homeBgVid.paused) {
        homeBgVid
          .play()
          .then(() => {
            homeBgVid.classList.add("agy-bg-vid-ready");
          })
          .catch(() => {});
      } else {
        homeBgVid.classList.add("agy-bg-vid-ready");
      }
    } else {
      homeBgVid.classList.remove("agy-bg-vid-ready");
      if (!homeBgVid.paused) {
        try {
          homeBgVid.pause();
        } catch (e) {}
      }
    }
  }

  function resetHomeGreetingDom() {
    const homeEl = document.querySelector('[data-testid="home-greeting"]');
    if (!homeEl) return;
    homeEl.style.transform = "";
    homeEl.removeAttribute("data-agy-greeting-card");
    const h1 = homeEl.querySelector(".home-greeting-title");
    if (h1) {
      h1.removeAttribute("data-agy-line1");
      h1.removeAttribute("data-agy-line2");
      delete h1.dataset.agyLastSource;
    }
  }

  function syncHomeGreetingLayout() {
    const homeEl = document.querySelector('[data-testid="home-greeting"]');
    if (!homeEl || !homeEl.parentElement) return;

    // 1. React-safe 2-line greeting split via data-agy-line1 / data-agy-line2 attributes!
    const h1 = homeEl.querySelector(".home-greeting-title");
    if (h1) {
      const raw = (h1.textContent || "").trim();
      if (raw && h1.dataset.agyLastSource !== raw) {
        h1.dataset.agyLastSource = raw;
        let line1 = "";
        let line2 = "";
        const mSent = raw.match(/^(.+?[.!。！？])\s*(.+)$/);
        if (mSent) {
          line1 = mSent[1].trim();
          line2 = mSent[2].trim();
        } else {
          const mHey = raw.match(/^(Hey\b[^,，]*[,，]|嗨(?:[,，][^,，！!]+)?[,，！!])\s*(.+)$/i);
          if (mHey) {
            line1 = mHey[1].trim();
            const rest = mHey[2].trim();
            line2 = rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : "";
          }
        }
        if (line1 && line2) {
          h1.setAttribute("data-agy-line1", line1);
          h1.setAttribute("data-agy-line2", line2);
        } else {
          h1.removeAttribute("data-agy-line1");
          h1.removeAttribute("data-agy-line2");
        }
      }
    }

    // 2. Place greeting in the left starry sky corridor, or frosted glass plaque on narrow split panes
    const pr = homeEl.parentElement.getBoundingClientRect();
    if (pr.width < 120) return;
    const W = Math.max(1, window.innerWidth);
    const H = Math.max(1, window.innerHeight);
    const renderW = Math.max(W, H * getHomeBgAspect());
    const imgLeft = (W - renderW) * getHomeBgPosX();

    const skyLeftPx = pr.left + 20;
    const skyRightPx = Math.min(pr.right - 20, imgLeft + renderW * 0.515);
    const availSkyW = skyRightPx - skyLeftPx;

    if (availSkyW >= 264) {
      const halfW = Math.min(156, availSkyW * 0.46);
      const idealCenterX = imgLeft + renderW * 0.382;
      const targetCenterX = Math.max(skyLeftPx + halfW, Math.min(skyRightPx - halfW, idealCenterX));
      const naturalCenterX = pr.left + pr.width * 0.5;
      const dx = Math.round(targetCenterX - naturalCenterX);
      const nextTf = `translateX(${dx}px)`;
      if (homeEl.style.transform !== nextTf) homeEl.style.transform = nextTf;
      if (homeEl.getAttribute("data-agy-greeting-card") !== "sky") {
        homeEl.setAttribute("data-agy-greeting-card", "sky");
      }
    } else {
      if (homeEl.style.transform !== "translateX(0px)") homeEl.style.transform = "translateX(0px)";
      if (homeEl.getAttribute("data-agy-greeting-card") !== "glass") {
        homeEl.setAttribute("data-agy-greeting-card", "glass");
      }
    }
  }

  function applySkinAttributes() {
    const root = document.documentElement;
    if (skinEnabled) {
      root.setAttribute("data-agy-skin", "xingxi");
      root.setAttribute("data-agy-xingxi-tone", skinTone);
      root.setAttribute("data-agy-bg-anim", bgAnimEnabled ? "on" : "off");
      root.setAttribute("data-agy-scene", curScene);
      root.removeAttribute("data-agy-pet-only");
    } else {
      root.removeAttribute("data-agy-skin");
      root.removeAttribute("data-agy-xingxi-tone");
      root.removeAttribute("data-agy-bg-anim");
      root.removeAttribute("data-agy-scene");
      if (petOnlyMode) root.setAttribute("data-agy-pet-only", "1");
      else root.removeAttribute("data-agy-pet-only");
      resetHomeGreetingDom();
    }
    syncNativeTitleBarOverlay();
    syncBrowserHoleClip();
    const active = isEngineActive();
    if (petEl) {
      const hidePet = !active || !petVisible || curScene === "settings";
      petEl.classList.toggle("agy-pet-hidden", hidePet);
      petEl.classList.toggle("agy-pet-floating", petMode === "floating");
    }
    if (petTabEl) {
      const showTab = active && !petVisible && curScene !== "settings";
      petTabEl.classList.toggle("agy-tab-hidden", !showTab);
    }
    syncMediaPlaybackState();
  }

  // Event-driven rAF scheduler (0% CPU when static!)
  let rafId = 0;
  let lastFrameTs = 0;
  let observedCardEl = null;
  let cardResizeObs = null;

  function requestLayoutWake() {
    if (!isEngineActive() || document.hidden || rafId) return;
    lastFrameTs = performance.now();
    rafId = requestAnimationFrame(runLayoutPass);
  }

  function runLayoutPass(nowTs) {
    rafId = 0;
    if (!isEngineActive() || document.hidden) return;

    const dt = Math.min(64, Math.max(4, nowTs - (lastFrameTs || nowTs - 16.67)));
    lastFrameTs = nowTs;

    // 1. Read DOM measurements first (avoid layout thrashing!)
    const nextScene = detectScene();
    const nowRunning = detectAgentRunningFallback();
    const foundCard = curScene !== "settings" ? findPrimaryInputCard() : null;
    const popEls = document.querySelectorAll(
      '[data-testid="agy-telemetry-hud-pop"], [data-radix-popper-content-wrapper], [role="listbox"], [role="menu"]'
    );
    const popRects = [];
    for (let i = 0; i < popEls.length; i++) {
      const r = popEls[i].getBoundingClientRect();
      if (r.width > 24 && r.height > 20) popRects.push(r);
    }

    // 2. Apply state transitions
    if (nextScene !== curScene) {
      curScene = nextScene;
      applySkinAttributes();
    }
    if (skinEnabled) {
      syncBrowserHoleClip();
      if (curScene === "home") {
        syncHomeGreetingLayout();
      }
    }

    if (nowRunning !== isAgentRunning) {
      const elapsedMs = runStartedTs ? Date.now() - runStartedTs : 0;
      const wasCancelled = Date.now() - lastCancelClickTs < 4200;
      isAgentRunning = nowRunning;
      if (isAgentRunning) {
        enterThinkingState();
      } else {
        if (bubbleEl) bubbleEl.classList.remove("agy-bubble-show");
        showBubble(
          wasCancelled ? "好嘞，先停手啦～" : elapsedMs >= 90000 ? "呼～大工程搞定啦！" : "代码搞定啦！",
          "✦",
          1900
        );
        enterIdleForCurrentMode();
      }
    }

    // Observe the primary input card for height growth when typing multiline prompts
    if (cardResizeObs && foundCard && foundCard.el !== observedCardEl) {
      if (observedCardEl) {
        try { cardResizeObs.unobserve(observedCardEl); } catch (e) {}
      }
      observedCardEl = foundCard.el;
      try { cardResizeObs.observe(observedCardEl); } catch (e) {}
    }

    let keepAnimating = false;

    if (curScene !== "settings") {
      // Position hidden-pet Peeking Xingxi head right flush on the upper-right composer ledge
      if (!petVisible && petTabEl) {
        if (foundCard) {
          const cr = foundCard.rect;
          const rightX = Math.max(118, Math.min(window.innerWidth - 10, Math.round(cr.right - 16)));
          const topY = Math.max(24, Math.round(cr.top - 78 - 3));
          const xVal = `${rightX}px`;
          const yVal = `${topY}px`;
          if (petTabEl.style.getPropertyValue("--agy-tab-x") !== xVal) {
            petTabEl.style.setProperty("--agy-tab-x", xVal);
          }
          if (petTabEl.style.getPropertyValue("--agy-tab-y") !== yVal) {
            petTabEl.style.setProperty("--agy-tab-y", yVal);
          }
          const runAttr = isAgentRunning ? "1" : "0";
          if (petTabEl.getAttribute("data-agy-running") !== runAttr) {
            petTabEl.setAttribute("data-agy-running", runAttr);
          }
          petTabEl.classList.remove("agy-tab-hidden");
        } else {
          petTabEl.classList.add("agy-tab-hidden");
        }
      }

      if (petEl && petVisible && !isDragging) {
        const sz = getSizeObj();
        const wStr = `${sz.w}px`;
        const hStr = `${sz.h}px`;
        if (petEl.style.width !== wStr) petEl.style.width = wStr;
        if (petEl.style.height !== hStr) petEl.style.height = hStr;

        const diffOverlap = targetOverlapRatio - ledgeOverlapRatio;
        if (Math.abs(diffOverlap) > 0.0006) {
          const alpha = 1 - Math.pow(1 - 0.18, dt / 16.667);
          ledgeOverlapRatio += diffOverlap * alpha;
          keepAnimating = true;
        } else {
          ledgeOverlapRatio = targetOverlapRatio;
        }

        let px = 0;
        let py = 0;
        let visibleNow = true;

        if (petMode === "docked") {
          if (foundCard) {
            const pos = getDockAnchorPx(foundCard.rect, sz.w, sz.h, ledgeOverlapRatio);
            px = pos.left;
            py = pos.top;
            petEl.classList.remove("agy-pet-hidden");
          } else {
            visibleNow = false;
            petEl.classList.add("agy-pet-hidden");
          }
        } else {
          px = Math.max(-sz.w * 0.15, Math.min(window.innerWidth - sz.w * 0.85, floatPos.xRatio * window.innerWidth - sz.w * 0.5));
          py = Math.max(24, Math.min(window.innerHeight - sz.h * 0.92, floatPos.yRatio * window.innerHeight - sz.h * 0.95));
          petEl.classList.remove("agy-pet-hidden");
        }

        if (visibleNow) {
          setPetPositionPx(px, py);
          let overlapsPop = false;
          for (let i = 0; i < popRects.length; i++) {
            const pr = popRects[i];
            if (
              pr.right > px + 24 &&
              pr.left < px + sz.w - 24 &&
              pr.bottom > py + 16 &&
              pr.top < py + sz.h - 16
            ) {
              overlapsPop = true;
              break;
            }
          }
          const targetOp = overlapsPop ? "0.18" : "";
          if (petEl.style.opacity !== targetOp) petEl.style.opacity = targetOp;
          if (hitboxEl) {
            const targetPe = overlapsPop ? "none" : "";
            if (hitboxEl.style.pointerEvents !== targetPe) hitboxEl.style.pointerEvents = targetPe;
          }
        }
      }
    }

    if (keepAnimating) {
      rafId = requestAnimationFrame(runLayoutPass);
    }
  }

  function setupEventDrivenTrackers() {
    window.addEventListener("resize", requestLayoutWake, { passive: true });
    window.addEventListener("scroll", requestLayoutWake, { capture: true, passive: true });

    if (typeof ResizeObserver === "function") {
      cardResizeObs = new ResizeObserver(() => requestLayoutWake());
      try { cardResizeObs.observe(document.documentElement); } catch (e) {}
    }

    if (typeof MutationObserver === "function" && document.body) {
      let mutQueued = false;
      const mo = new MutationObserver(() => {
        if (!isEngineActive() || mutQueued) return;
        mutQueued = true;
        Promise.resolve().then(() => {
          mutQueued = false;
          requestLayoutWake();
        });
      });
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "data-has-browser-hole", "aria-hidden"],
      });
    }

    // Lightweight 1.5s background heartbeat for sleepy state machine, approval alert & video auto-resume
    const APPROVAL_RE =
      /^(Allow|Allow Once|Allow This Conversation|Approve|Approve & proceed|Approve & run|Proceed|Proceed with Plan|Proceed with implementation plan|Accept|Accept Step|允许|允许一次|仅允许一次|批准|批准并继续|批准并运行|继续|继续执行|继续执行计划|继续执行实施计划|按方案执行|接受|接受步骤|允許|允許一次|核准|核准並繼續|核准並執行|繼續|繼續執行計畫|繼續執行實作計畫|接受步驟)$/i;
    function isBtnVisible(b) {
      if (!b || b.disabled) return false;
      const r = b.getBoundingClientRect();
      return r.width > 12 && r.height > 12 && r.bottom > 0 && r.top < window.innerHeight;
    }
    function findVisibleApprovalButton() {
      const fastCands = document.querySelectorAll(
        'button[data-testid*="allow"]:not(:disabled), button[data-testid*="approve"]:not(:disabled), button[data-testid*="proceed"]:not(:disabled), [data-testid="computer-confirmation-card"] button:not(:disabled), .agy-takeover-card button:not(:disabled), [data-testid="bottom-sticky-shelves"] button:not(:disabled)'
      );
      for (let i = 0; i < fastCands.length; i++) {
        const b = fastCands[i];
        const tid = b.getAttribute("data-testid") || "";
        const txt = (b.textContent || "").trim();
        if ((/allow|approve|proceed/i.test(tid) || (txt.length <= 28 && APPROVAL_RE.test(txt))) && isBtnVisible(b)) {
          return b;
        }
      }
      const rootScope = document.querySelector("[data-main-content-body]") || document.body;
      const btns = rootScope ? rootScope.querySelectorAll("button:not(:disabled)") : [];
      const startIdx = Math.max(0, btns.length - 28);
      for (let i = btns.length - 1; i >= startIdx; i--) {
        const b = btns[i];
        const txt = (b.textContent || "").trim();
        if (txt.length > 0 && txt.length <= 28 && APPROVAL_RE.test(txt) && isBtnVisible(b)) return b;
      }
      return null;
    }

    setInterval(() => {
      if (!isEngineActive() || document.hidden) return;
      requestLayoutWake();

      if (petVisible && curScene !== "settings") {
        // Resume loop video if Chromium paused it while occluded
        if (
          petEl &&
          !petEl.classList.contains("agy-pet-hidden") &&
          activeVid &&
          activeVid.paused &&
          !animLocked &&
          CLIPS[currentClipKey] &&
          CLIPS[currentClipKey].loop
        ) {
          activeVid.play().catch(() => {});
        }

        // Alert with stand_alert ("叮～嗯？") when waiting for human approval during an agent run
        if (isAgentRunning) {
          const needsConfirm = findVisibleApprovalButton();
          if (!needsConfirm) {
            approvalHintShown = false;
            if (waitingApprovalActive) {
              waitingApprovalActive = false;
              codingPhaseActive = true;
              if (bubbleEl) bubbleEl.classList.remove("agy-bubble-show");
              showBubble("收到，继续开敲！", "✦", 2000);
              if (!animLocked && !isDragging && petMode === "docked") {
                resumeActiveAgentPose();
              }
            }
          } else if (
            !approvalHintShown &&
            !animLocked &&
            !isDragging &&
            (currentClipKey === "stand_think" || currentClipKey === "lying_coding")
          ) {
            triggerStandAlert();
          }
        }

        // Enter sleepy loop after 3 minutes of quiet inactivity while docked on ledge
        if (
          !isAgentRunning &&
          !animLocked &&
          !isDragging &&
          !isSleeping &&
          petMode === "docked" &&
          currentPosture === "lying" &&
          Date.now() - lastUserActTs >= SLEEP_IDLE_MS
        ) {
          enterSleepState();
        }
      }
    }, 1500);

    requestLayoutWake();
  }

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-testid="input-cancel-button"]')) {
        lastCancelClickTs = Date.now();
      }
    },
    { capture: true, passive: true }
  );

  window.addEventListener("agy-run", (e) => {
    const nextRun = Boolean(e.detail);
    if (nextRun !== isAgentRunning) {
      const elapsedMs = runStartedTs ? Date.now() - runStartedTs : 0;
      const wasCancelled = Date.now() - lastCancelClickTs < 4200;
      isAgentRunning = nextRun;
      if (petTabEl) petTabEl.setAttribute("data-agy-running", isAgentRunning ? "1" : "0");
      if (!isEngineActive()) return;
      if (isAgentRunning) {
        enterThinkingState();
      } else {
        if (bubbleEl) bubbleEl.classList.remove("agy-bubble-show");
        showBubble(
          wasCancelled ? "好嘞，先停手啦～" : elapsedMs >= 90000 ? "呼～大工程搞定啦！" : "代码搞定啦！",
          "✦",
          1900
        );
        enterIdleForCurrentMode();
      }
    }
  });

  window.addEventListener("agy-lang-change", () => {
    if (skinEnabled && curScene === "home") requestLayoutWake();
  });

  // Keyboard shortcuts: Alt/Option+S toggles skin, Alt/Option+N toggles Day/Night tone, Escape closes menu
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuEl && menuEl.classList.contains("agy-menu-open")) {
      menuEl.classList.remove("agy-menu-open");
      return;
    }
    if (e.altKey && !e.metaKey && !e.ctrlKey && (e.code === "KeyS" || e.code === "KeyN")) {
      if (e.target && e.target.closest && e.target.closest(".xterm, .monaco-editor")) return;
      if (e.code === "KeyS") {
        e.preventDefault();
        window.__agyToggleXingxiSkin();
      } else if (skinEnabled) {
        e.preventDefault();
        window.__agyToggleXingxiTone();
        showBubble(skinTone === "night" ? "已切换为基米·夜幕" : "已切换为基米·昼窗", "✦", 1600);
      }
    }
  });

  function emitSkinChange() {
    window.dispatchEvent(
      new CustomEvent("agy-xingxi-change", {
        detail: { enabled: skinEnabled, petOnly: petOnlyMode, tone: skinTone, tonePref: skinTonePref },
      })
    );
  }

  // Public APIs for _AgyHud & i18n_observer integration
  window.__agyIsXingxiSkinOn = () => skinEnabled;
  window.__agyIsXingxiPetOnly = () => petOnlyMode;
  window.__agyGetXingxiTone = () => skinTone;
  window.__agyGetXingxiTonePref = () => skinTonePref;
  window.__agySetXingxiTone = function (tone) {
    skinTonePref = tone === "auto" ? "auto" : (tone === "night" ? "night" : "day");
    skinTone = resolveEffectiveTone();
    skinEnabled = true;
    petOnlyMode = false;
    savePrefs();
    applySkinAttributes();
    if (petVisible && !currentClipKey) bootInitialClip();
    requestLayoutWake();
    emitSkinChange();
    return skinTone;
  };
  window.__agyToggleXingxiTone = () => window.__agySetXingxiTone(skinTone === "night" ? "day" : "night");
  window.__agySetXingxiPetOnly = function (on) {
    petOnlyMode = Boolean(on);
    if (petOnlyMode) {
      skinEnabled = false;
      if (!petVisible) petVisible = true;
    }
    savePrefs();
    applySkinAttributes();
    if (petOnlyMode && petVisible) {
      if (!currentClipKey) bootInitialClip();
      requestLayoutWake();
    }
    emitSkinChange();
    return petOnlyMode;
  };
  window.__agySetXingxiSkin = function (on) {
    skinEnabled = Boolean(on);
    petOnlyMode = false;
    if (skinEnabled && !petVisible) petVisible = true;
    savePrefs();
    applySkinAttributes();
    if (skinEnabled && petVisible) {
      if (!currentClipKey) bootInitialClip();
      requestLayoutWake();
    }
    emitSkinChange();
    return skinEnabled;
  };
  window.__agyToggleXingxiSkin = () => {
    if (skinEnabled) return window.__agySetXingxiSkin(false);
    if (petOnlyMode) return window.__agySetXingxiPetOnly(false);
    return window.__agySetXingxiSkin(true);
  };
  window.__agyShowXingxiPet = function () {
    const wasHidden = !petVisible;
    petVisible = true;
    if (!skinEnabled && !petOnlyMode) petOnlyMode = true;
    savePrefs();
    applySkinAttributes();
    if (!currentClipKey) {
      bootInitialClip();
    } else if (wasHidden && petMode === "docked" && !isAgentRunning) {
      showBubble("基米回来啦～", "♥", 1800);
      animLocked = true;
      playClip("jump_up", () => {
        playClip("lie_back", () => {
          animLocked = false;
          if (isAgentRunning) enterThinkingState();
          else playClip("lying_idle");
        });
      });
    }
    requestLayoutWake();
    emitSkinChange();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountDom);
  } else {
    mountDom();
  }
})();
