/* Antigravity 2.0 Bottom-Bar Telemetry Capsule & Quick Appearance Switcher (_AgyHud) */
(function () {
  if (window.__agyCreateHud) return;

  window.__agyCreateHud = function createAgyHud(R, useAgentSvc, rdom) {
    if (window.__AgyHudComp) return window.__AgyHudComp;

    window.__AgyHudComp = function AgyHud({ provider: p, convId: cid, model: m }) {
      const h = R.createElement;
      const svc = useAgentSvc();
      const [st, setSt] = R.useState(() => (p ? p.getState() : null));
      const [gms, setGms] = R.useState([]);
      const [cloudSt, setCloudSt] = R.useState(null);
      const [useCloud, setUseCloud] = R.useState(false);
      const [hov, setHov] = R.useState(false);
      const [pin, setPin] = R.useState(false);
      const [fontOpen, setFontOpen] = R.useState(false);
      const [bgOpen, setBgOpen] = R.useState(false);
      const [hovFont, setHovFont] = R.useState("");
      const [hovBg, setHovBg] = R.useState("");
      const [uiTick, setUiTick] = R.useState(0);
      const [pos, setPos] = R.useState({ left: 12, bottom: 52, fixedLeft: 12, fixedBottom: 56 });
      const ref = R.useRef(null);
      const popRef = R.useRef(null);
      const leaveTimerRef = R.useRef(null);
      const lockRef = R.useRef({ pin: false, fontOpen: false, bgOpen: false });
      lockRef.current = { pin, fontOpen, bgOpen };
      const cRef = R.useRef({ cid: "", items: [], busy: false, lastSt: -1, localFail: false });

      R.useEffect(() => {
        if (!p) {
          setSt(null);
          return;
        }
        setSt(p.getState());
        const sub = p.onDidChange((s) => setSt(s));
        return () => sub && sub.dispose && sub.dispose();
      }, [p]);

      const cidStr = cid || st?.conversationId || "";
      const totGm =
        st?.trajectorySlice?.totalGeneratorMetadataLength ||
        st?.trajectorySlice?.generatorMetadatasInSlice?.length ||
        0;
      const totSt =
        st?.trajectorySlice?.totalStepsLength ||
        st?.trajectorySlice?.stepsInSlice?.length ||
        0;
      const isRun = st?.status === 2 || st?.status === 4;

      R.useEffect(() => {
        window.__agyAgentRun = isRun;
        window.dispatchEvent(new CustomEvent("agy-run", { detail: isRun }));
      }, [isRun]);

      R.useEffect(() => {
        const fn = () => setUiTick((x) => x + 1);
        window.addEventListener("agy-xingxi-change", fn);
        window.addEventListener("agy-lang-change", fn);
        return () => {
          window.removeEventListener("agy-xingxi-change", fn);
          window.removeEventListener("agy-lang-change", fn);
        };
      }, []);

      R.useEffect(() => {
        if (!cidStr || cidStr === "_new") {
          if (cRef.current.cid) {
            cRef.current = { cid: "", items: [], busy: false, lastSt: -1, localFail: false };
            setGms([]);
            setCloudSt(null);
            setUseCloud(false);
          }
          return;
        }
        if (cRef.current.cid !== cidStr) {
          cRef.current = { cid: cidStr, items: [], busy: false, lastSt: -1, localFail: false };
          setGms([]);
          setCloudSt(null);
          setUseCloud(false);
        }
        if (cRef.current.localFail || !svc?.getGenMeta) return;
        const curLen = cRef.current.items.length;
        if (!cRef.current.busy && (totGm > curLen || curLen === 0 || (totSt > 0 && cRef.current.lastSt !== totSt && !isRun))) {
          cRef.current.busy = true;
          cRef.current.lastSt = totSt;
          const reqCid = cidStr;
          svc
            .getGenMeta(reqCid, curLen, Math.max(totGm, 99999))
            .then((res) => {
              if (cRef.current.cid !== reqCid) return;
              if (res?.length) {
                cRef.current.items = cRef.current.items.slice(0, curLen).concat(res);
                setGms(cRef.current.items.slice());
              } else if (curLen === 0 && (totGm > 0 || totSt > 0)) {
                cRef.current.localFail = true;
                setUseCloud(true);
              }
            })
            .catch(() => {
              if (cRef.current.cid === reqCid && (totSt > 0 || totGm > 0)) {
                cRef.current.localFail = true;
                setUseCloud(true);
              }
            })
            .finally(() => {
              if (cRef.current.cid === reqCid) cRef.current.busy = false;
            });
        }
      }, [cidStr, totGm, totSt, isRun, svc]);

      R.useEffect(() => {
        if (!useCloud || !cidStr || cidStr === "_new" || !svc?.openCloudMeta) return;
        let dead = false;
        let cp = null;
        let sub = null;
        const stop = () => {
          if (dead) return;
          dead = true;
          try { sub?.dispose?.(); } catch (e) {}
          try { cp?.dispose?.(); } catch (e) {}
        };
        try {
          cp = svc.openCloudMeta(cidStr, stop);
          if (!cp) return;
          const apply = (cs) => {
            if (dead || !cs) return;
            setCloudSt(cs);
            const cg = cs?.trajectorySlice?.generatorMetadatasInSlice || [];
            if (cg.length && cg.some((g) => g?.metadata?.case === "chatModel" && g.metadata.value?.usage)) {
              setGms(cg.slice());
            }
          };
          apply(cp.getState?.());
          sub = cp.onDidChange?.(apply);
        } catch (e) {
          stop();
        }
        return stop;
      }, [useCloud, cidStr, svc]);

      const updPos = R.useCallback(() => {
        if (ref.current) {
          const r = ref.current.getBoundingClientRect();
          setPos({
            left: Math.max(8 - r.left, Math.min(0, window.innerWidth - 376 - r.left)),
            bottom: 10,
            fixedLeft: Math.max(10, Math.min(Math.round(r.left), window.innerWidth - 376)),
            fixedBottom: Math.max(12, Math.round(window.innerHeight - r.top + 10)),
          });
        }
      }, []);

      const clearLeaveTimer = R.useCallback(() => {
        if (leaveTimerRef.current) {
          clearTimeout(leaveTimerRef.current);
          leaveTimerRef.current = null;
        }
      }, []);

      const enterHud = R.useCallback(() => {
        clearLeaveTimer();
        updPos();
        setHov(true);
      }, [clearLeaveTimer, updPos]);

      const leaveHud = R.useCallback(() => {
        clearLeaveTimer();
        leaveTimerRef.current = setTimeout(() => {
          leaveTimerRef.current = null;
          if (!lockRef.current.pin && !lockRef.current.fontOpen && !lockRef.current.bgOpen) {
            setHov(false);
          }
        }, 180);
      }, [clearLeaveTimer]);

      R.useEffect(() => () => clearLeaveTimer(), [clearLeaveTimer]);

      const isOpen = hov || pin || fontOpen || bgOpen;
      R.useEffect(() => {
        if (!isOpen) return;
        updPos();
        const onDocDown = (e) => {
          const t = e.target;
          if ((ref.current && ref.current.contains(t)) || (popRef.current && popRef.current.contains(t))) return;
          clearLeaveTimer();
          setFontOpen(false);
          setBgOpen(false);
          setPin(false);
          setHov(false);
        };
        const onDocKey = (e) => {
          if (e.key === "Escape") {
            if (lockRef.current.fontOpen || lockRef.current.bgOpen) {
              setFontOpen(false);
              setBgOpen(false);
            } else {
              setPin(false);
              setHov(false);
            }
          }
        };
        window.addEventListener("resize", updPos, { passive: true });
        window.addEventListener("scroll", updPos, { capture: true, passive: true });
        document.addEventListener("pointerdown", onDocDown, true);
        document.addEventListener("keydown", onDocKey, true);
        return () => {
          window.removeEventListener("resize", updPos);
          window.removeEventListener("scroll", updPos, true);
          document.removeEventListener("pointerdown", onDocDown, true);
          document.removeEventListener("keydown", onDocKey, true);
        };
      }, [isOpen, updPos, clearLeaveTimer]);

      const srcGms = gms.length
        ? gms
        : cloudSt?.trajectorySlice?.generatorMetadatasInSlice ||
          st?.trajectorySlice?.generatorMetadatasInSlice ||
          [];
      const calls = [];
      for (let i = 0; i < srcGms.length; i++) {
        const gm = srcGms[i];
        if (gm?.metadata?.case === "chatModel" && gm.metadata.value?.usage) {
          const cm = gm.metadata.value;
          const u = cm.usage;
          const inT = Number(u.inputTokens || 0);
          const outT = Number(u.outputTokens || 0);
          const caT = Number(u.cacheReadTokens || 0);
          if (inT > 0 || outT > 0 || caT > 0) {
            calls.push({
              inT,
              outT,
              caT,
              thT: Number(u.thinkingOutputTokens || 0),
              rsT: Number(u.responseOutputTokens || 0),
              ttft: cm.timeToFirstToken
                ? Number(cm.timeToFirstToken.seconds || 0) + Number(cm.timeToFirstToken.nanos || 0) / 1e9
                : 0,
              strm: cm.streamingDuration
                ? Number(cm.streamingDuration.seconds || 0) + Number(cm.streamingDuration.nanos || 0) / 1e9
                : 0,
              execId: gm.executionId || "",
              mdl: cm.responseModel || cm.modelDisplayName || "",
            });
          }
        }
      }

      const fk = (n) =>
        n >= 1e6
          ? `${(n / 1e6).toFixed(2).replace(/\.?0+$/, "")}M`
          : n >= 1e3
            ? `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, "")}k`
            : String(n);
      const fn = (n) => Number(n || 0).toLocaleString("en-US");
      const fc = (v) => (v > 0 && v < 0.01 ? `$${v.toFixed(3)}` : `$${Number(v || 0).toFixed(2)}`);
      const fd = (s) => {
        const q = Math.round(s || 0);
        return q >= 3600
          ? `${Math.floor(q / 3600)}h${String(Math.floor((q % 3600) / 60)).padStart(2, "0")}m`
          : q >= 60
            ? `${Math.floor(q / 60)}m${String(q % 60).padStart(2, "0")}s`
            : `${q}s`;
      };
      const fmtM = (raw, lbl) => {
        let s = (lbl || raw || "").replace(/\s*\([^)]*\)/g, "").replace(/^models\//, "").trim();
        if (/^gemini-/i.test(s)) s = s.replace(/^gemini-/i, "Gemini ").replace(/-preview.*$/i, "").replace(/-/g, " ");
        else if (/^genie-/i.test(s)) s = s.replace(/^genie-/i, "Genie ").replace(/-/g, " ");
        else if (/^claude-/i.test(s)) s = s.replace(/^claude-/i, "Claude ").replace(/-\d{8}$/, "").replace(/-/g, " ");
        return s.replace(/\b([a-z])/g, (x) => x.toUpperCase()) || "Model";
      };
      const costFn = (mdl, iT, cT, oT) => {
        const s = (mdl + " " + (m?.label || "")).toLowerCase();
        let pi = 0.3;
        let pc = 0.03;
        let po = 2.5;
        if (s.includes("opus")) {
          pi = 5;
          pc = 0.5;
          po = 25;
        } else if (s.includes("claude") || s.includes("sonnet")) {
          pi = 3;
          pc = 0.3;
          po = 15;
        } else if (
          s.includes("argon") ||
          s.includes("carbon") ||
          s.includes("hydrogen") ||
          s.includes("helium") ||
          s.includes("neon") ||
          s.includes("pro")
        ) {
          pi = 2.5;
          pc = 0.25;
          po = 15;
        }
        return (iT * pi + cT * pc + oT * po) / 1e6;
      };

      const cwu = st?.contextWindowUsage || cloudSt?.contextWindowUsage;
      const csum = st?.costSummary || cloudSt?.costSummary;
      const cwuTok = Number(cwu?.estimatedTokensUsed || 0);
      const srvMax = Number(cwu?.maxContextTokens || 0);
      const cumSec = csum?.total?.cumulativeTotal || null;
      const tKeys = csum?.turnCosts ? Object.keys(csum.turnCosts) : [];
      const tSec =
        (tKeys.length ? csum.turnCosts[tKeys[tKeys.length - 1]]?.turn : null) ||
        csum?.total?.turn ||
        cumSec;

      const sumSIn = Number(cumSec?.input?.tokens || 0);
      const sumSCa = Number(cumSec?.cacheRead?.tokens || 0);
      const sumSOut = Number(cumSec?.output?.tokens || 0);
      const sumSTh = Number(cumSec?.thinking?.tokens || 0);
      const sumSRs = Number(cumSec?.response?.tokens || 0);
      const sumSCost = Number(cumSec?.estimatedCostUsd || 0);
      const sumCalls = Number(cumSec?.generationCount || 0);

      const sumTIn = Number(tSec?.input?.tokens || 0);
      const sumTCa = Number(tSec?.cacheRead?.tokens || 0);
      const sumTOut = Number(tSec?.output?.tokens || 0);
      const sumTTh = Number(tSec?.thinking?.tokens || 0);
      const sumTRs = Number(tSec?.response?.tokens || 0);
      const sumTCost = Number(tSec?.estimatedCostUsd || 0);
      const sumTSteps = Number(tSec?.generationCount || 0);

      const hasCalls = calls.length > 0;
      const hasSummary = cwuTok > 0 || sumSIn > 0 || sumSCa > 0 || sumSOut > 0 || sumTOut > 0;
      const hasData = hasCalls || hasSummary;
      const last = hasCalls
        ? calls[calls.length - 1]
        : { inT: 0, outT: 0, caT: 0, thT: 0, rsT: 0, ttft: 0, strm: 0, execId: "", mdl: "" };
      const lastMdl =
        last.mdl ||
        csum?.pricing?.modelName ||
        (srcGms.length ? srcGms[srcGms.length - 1]?.plannerConfig?.modelName : "") ||
        "";

      const totDur = last.ttft + last.strm;
      const tps = totDur > 0 ? last.outT / totDur : 0;
      const strmTps = last.strm > 0.02 ? last.outT / last.strm : tps;
      const ctxCur = hasCalls ? last.inT + last.caT : cwuTok > 0 ? cwuTok : sumTIn + sumTCa;
      const dispCa = hasCalls
        ? last.caT
        : sumTCa + sumTIn > 0
          ? Math.round((ctxCur * sumTCa) / (sumTCa + sumTIn))
          : 0;
      const dispIn = hasCalls ? last.inT : Math.max(0, ctxCur - dispCa);
      const dispOut = hasCalls ? last.outT : sumTOut;
      const dispTh = hasCalls ? last.thT : sumTTh;
      const dispRs = hasCalls ? last.rsT : sumTRs;

      const mStr = ((m?.label || "") + " " + lastMdl).toLowerCase();
      const isCl =
        mStr.includes("claude") ||
        mStr.includes("sonnet") ||
        mStr.includes("opus") ||
        mStr.includes("m40");
      const is512 =
        mStr.includes("argon") ||
        mStr.includes("carbon") ||
        mStr.includes("hydrogen") ||
        mStr.includes("helium") ||
        mStr.includes("neon") ||
        mStr.includes("m41") ||
        mStr.includes("m42") ||
        mStr.includes("m43") ||
        mStr.includes("m52") ||
        mStr.includes("m53") ||
        mStr.includes("m66") ||
        mStr.includes("m67") ||
        mStr.includes("m68");
      const ctxMax = srvMax >= 64000 ? srvMax : isCl ? 840000 : is512 ? 512000 : 256000;
      const compTrig = Math.max(ctxMax - 50000, Math.round(ctxMax * 0.8));
      const cPct = Math.min(99, (compTrig / ctxMax) * 100);
      const ctxPct = Math.min(100, (ctxCur / ctxMax) * 100);
      const caPct = ctxCur > 0 ? (dispCa / ctxCur) * 100 : 0;
      const thPct = dispOut > 0 ? Math.round((dispTh / dispOut) * 100) : 0;
      const remComp = Math.max(0, compTrig - ctxCur);
      const eS = ((m?.label || "").match(/\(([^)]+)\)/)?.[1] || "").trim();
      const cwB = eS ? `${eS} · ${fk(ctxMax).toUpperCase()}` : fk(ctxMax).toUpperCase();

      let tSteps = 0, tOut = 0, tTh = 0, tRs = 0, tDur = 0, tCost = 0;
      let sIn = 0, sCa = 0, sOut = 0, sTh = 0, sRs = 0, sCost = 0;
      const execSet = new Set();
      for (let j = 0; j < calls.length; j++) {
        const c = calls[j];
        const cc = costFn(c.mdl, c.inT, c.caT, c.outT);
        sIn += c.inT;
        sCa += c.caT;
        sOut += c.outT;
        sTh += c.thT;
        sRs += c.rsT;
        sCost += cc;
        if (c.execId) execSet.add(c.execId);
        if (last.execId ? c.execId === last.execId : j === calls.length - 1) {
          tSteps++;
          tOut += c.outT;
          tTh += c.thT;
          tRs += c.rsT;
          tDur += c.ttft + c.strm;
          tCost += cc;
        }
      }
      if (!hasCalls && hasSummary) {
        tSteps = sumTSteps || 1;
        tOut = sumTOut;
        tTh = sumTTh;
        tRs = sumTRs;
        tCost = sumTCost;
        sIn = sumSIn;
        sCa = sumSCa;
        sOut = sumSOut;
        sTh = sumSTh;
        sRs = sumSRs;
        sCost = sumSCost;
      } else if (sumSCost > 0) {
        sCost = sumSCost;
        if (sumTCost > 0) tCost = sumTCost;
      }
      const callCnt = hasCalls ? calls.length : sumCalls || tKeys.length || 1;
      const tCnt = st?.turns?.length || execSet.size || tKeys.length || 1;
      const sCr = sIn + sCa > 0 ? (sCa / (sIn + sCa)) * 100 : 0;

      // Adapt palette to active Xingxi skin or native /theme surface
      const ti = (() => {
        try {
          if (document.documentElement.getAttribute("data-agy-skin") === "xingxi") {
            const xn = document.documentElement.getAttribute("data-agy-xingxi-tone") === "night";
            return { lt: !xn, sx: true, sxN: xn, pB: xn ? "#16112C" : "#FAF7FF", mB: xn ? "#1D1638" : "#FAF7FF" };
          }
          const b = window.getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
          if (b && (b.length < 4 || Number(b[3]) > 0.05)) {
            const r = Number(b[0]), g = Number(b[1]), bl = Number(b[2]);
            const lt = r + g + bl > 380;
            return {
              lt,
              sx: false,
              sxN: false,
              pB: lt
                ? `rgb(${Math.min(255, r + 3)},${Math.min(255, g + 3)},${Math.min(255, bl + 3)})`
                : `rgb(${Math.min(255, r + 10)},${Math.min(255, g + 10)},${Math.min(255, bl + 12)})`,
              mB: lt ? "#FFFDF9" : "#20242D",
            };
          }
          const dk = document.documentElement.classList.contains("dark") || document.body.classList.contains("dark");
          return { lt: !dk, sx: false, sxN: false, pB: dk ? "#181A20" : "#FFFDF9", mB: dk ? "#20242D" : "#FFFDF9" };
        } catch (e) {}
        return { lt: false, sx: false, sxN: false, pB: "#181A20", mB: "#20242D" };
      })();

      const isLt = ti.lt;
      const isSx = ti.sx;
      const isSxN = Boolean(ti.sxN);
      const isPetOnly = document.documentElement.getAttribute("data-agy-pet-only") === "1";
      const fg = isSxN ? "#EFEAFF" : isSx ? "#221B3F" : isLt ? "#1e293b" : "#f1f5f9";
      const mut = isSxN ? "#A69AC8" : isSx ? "#5E528A" : isLt ? "#64748b" : "#94a3b8";
      const em = isSxN ? "#34D399" : isSx ? "#0D9488" : isLt ? "#047857" : "#34d399";
      const vi = isSxN ? "#B59CFF" : isSx ? "#7654F6" : isLt ? "#6d28d9" : "#a78bfa";
      const wn = isLt ? "#e11d48" : "#f43f5e";
      const rg = ctxPct >= 80 ? wn : ctxPct >= 55 ? "#f59e0b" : isSxN ? "#9B7BFF" : isSx ? "#7654F6" : isLt ? "#059669" : "#10b981";
      const bCc = ctxPct >= 80 ? wn : ctxPct >= 60 ? "#f59e0b" : isSx ? "#7C5CFA" : isLt ? "#059669" : "#10b981";
      const bCb = ctxPct >= 80 ? wn : ctxPct >= 60 ? "#f59e0b" : isSx ? "linear-gradient(90deg,#7C5CFA,#A78BFA)" : isLt ? "#059669" : "#10b981";
      const bIc = isSx ? "#38BDF8" : "#0ea5e9";
      const sBg = isSxN ? "rgba(255,255,255,0.065)" : isSx ? "rgba(255,255,255,0.72)" : isLt ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.04)";
      const sBd = isSxN ? "rgba(176,152,255,0.22)" : isSx ? "rgba(138,112,228,0.22)" : isLt ? "rgba(0,0,0,0.075)" : "rgba(255,255,255,0.075)";
      const tBg = isSxN ? "rgba(176,152,255,0.16)" : isSx ? "rgba(138,112,228,0.15)" : isLt ? "rgba(0,0,0,0.09)" : "rgba(255,255,255,0.11)";
      const btB = isSxN ? "rgba(255,255,255,0.08)" : isSx ? "rgba(255,255,255,0.78)" : isLt ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.065)";
      const btD = isSxN ? "rgba(176,152,255,0.26)" : isSx ? "rgba(138,112,228,0.26)" : isLt ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.10)";
      const uF = '-apple-system,BlinkMacSystemFont,"Inter","Segoe UI","PingFang SC","Microsoft YaHei UI",sans-serif';
      const cdS = { background: sBg, border: `1px solid ${sBd}`, borderRadius: "10px", padding: "8px 10px" };
      const mkB = (pr, ...ch) => h("button", Object.assign({ type: "button", onMouseDown: (e) => e.preventDefault() }, pr), ...ch);

      const modH = window.__agyGetModHint?.() || (/Mac|iPhone|iPad|iPod/i.test(navigator.platform || "") ? "\u2325" : "Alt+");
      const menuOpen = fontOpen || bgOpen;
      const circ = 2 * Math.PI * 4.5;
      const mdlName = fmtM(lastMdl, m?.label);
      const isZh = Boolean(
        window.__agyIsNativeZh?.() ||
        (typeof window.__agyGetLang === "function" && window.__agyGetLang() !== "en") ||
        (document.documentElement?.lang || "").toLowerCase().startsWith("zh")
      );
      const tr = (zh, en) => (isZh ? zh : en);
      const cFo = window.__agyGetFontInfo?.() || { id: "system", label: "系统默认", labelEn: "System UI" };
      const fLs = window.__agyGetFontList?.() || [
        { id: "system", label: "系统默认", labelEn: "System UI" },
        { id: "serif", label: "经典衬线", labelEn: "Classic Serif" },
        { id: "wenkai", label: "霞鹜文楷", labelEn: "LXGW WenKai" },
        { id: "google-sans", label: "Google Sans", labelEn: "Google Sans" },
        { id: "inter", label: "Inter", labelEn: "Inter" },
        { id: "mono", label: "极客等宽", labelEn: "JetBrains Mono" },
        { id: "rounded", label: "现代圆体", labelEn: "Rounded UI" },
      ];
      const cBg = window.__agyGetBgFx?.() || { id: "xingxi", label: "基米全套·昼窗", labelEn: "Jimi Full · Day" };
      const bLs = window.__agyGetBgFxList?.() || [
        { id: "xingxi", label: "基米全套·昼窗", labelEn: "Jimi Full · Day", icon: "☀" },
        { id: "xingxi-night", label: "基米全套·夜幕", labelEn: "Jimi Full · Night", icon: "☾" },
        { id: "xingxi-auto", label: "基米全套·随系统", labelEn: "Jimi Full · Auto", icon: "◐" },
        { id: "pet-only", label: "仅基米·随原生", labelEn: "Jimi Pet · Native", icon: "🐾" },
        { id: "none", label: "纯净原生模式", labelEn: "Vanilla Native", icon: "○" },
      ];

      const showLegacyLangBtn =
        typeof window.__agyToggleLang === "function" &&
        !(window.__agyIsNativeZh?.() || (document.documentElement?.lang || "").toLowerCase().startsWith("zh"));

      const idleCapsuleLabel = isRun
        ? tr("思考中...", "Thinking...")
        : isSx
          ? isSxN
            ? tr("基米·夜幕", "Jimi · Night")
            : tr("基米·昼窗", "Jimi · Day")
          : isPetOnly
            ? tr("基米·原生", "Jimi · Pet")
            : showLegacyLangBtn
              ? tr("外观与语言", "Theme & Lang")
              : tr("外观与皮肤", "Theme & UI");

      const usePortal = Boolean(rdom && typeof rdom.createPortal === "function" && typeof document !== "undefined" && document.body);
      const wrapPop = (node) => (usePortal ? rdom.createPortal(node, document.body) : node);

      return h(
        "div",
        {
          ref,
          onMouseEnter: enterHud,
          onMouseLeave: leaveHud,
          onClick: (e) => {
            e.stopPropagation();
            clearLeaveTimer();
            updPos();
            setPin(!pin);
          },
          "data-testid": "agy-telemetry-hud",
          style: { fontFamily: uF },
          className:
            "relative flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-secondary/45 hover:bg-secondary/85 border border-border/50 text-[11px] font-mono tabular-nums text-secondary-foreground transition-all cursor-pointer select-none shrink-0",
        },
        isRun
          ? h("span", { className: "w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" })
          : hasData
            ? h(
                "svg",
                { viewBox: "0 0 12 12", className: "w-3 h-3 -rotate-90 shrink-0" },
                h("circle", { cx: "6", cy: "6", r: "4.5", fill: "none", stroke: "currentColor", strokeWidth: "1.6", className: "opacity-20" }),
                h("circle", {
                  cx: "6",
                  cy: "6",
                  r: "4.5",
                  fill: "none",
                  stroke: rg,
                  strokeWidth: "1.6",
                  strokeLinecap: "round",
                  strokeDasharray: circ,
                  strokeDashoffset: circ * (1 - ctxPct / 100),
                })
              )
            : h("span", { style: { color: isSx || isPetOnly ? vi : void 0 } }, isPetOnly ? "🐾" : "✦"),
        hasData
          ? h(
              R.Fragment,
              null,
              h("span", { style: { color: ctxPct >= 80 ? wn : void 0 }, className: "font-medium" }, `${fk(ctxCur)}`),
              h("span", { className: "opacity-55 text-[10px]" }, `${Math.round(ctxPct)}%`),
              h("span", { className: "opacity-25" }, "·"),
              h("span", { style: { color: em }, className: "font-medium" }, tps > 0 ? `${tps.toFixed(1)}/s` : tOut > 0 ? `${tr("出", "out ")}${fk(tOut)}` : tr("云端", "Cloud"))
            )
          : h("span", { style: { fontFamily: uF }, className: "font-medium" }, idleCapsuleLabel),
        isOpen &&
          wrapPop(
            h(
              "div",
              {
                ref: popRef,
                "data-testid": "agy-telemetry-hud-pop",
                onMouseEnter: enterHud,
                onMouseLeave: leaveHud,
                onClick: (e) => {
                  e.stopPropagation();
                  setFontOpen(false);
                  setBgOpen(false);
                },
                style: {
                  position: usePortal ? "fixed" : "absolute",
                  left: usePortal ? `${Math.round(pos.fixedLeft)}px` : `${Math.round(pos.left)}px`,
                  bottom: usePortal ? `${Math.round(pos.fixedBottom)}px` : "calc(100% + 10px)",
                  width: "364px",
                  zIndex: 100002,
                  backgroundColor: ti.pB,
                  color: fg,
                  fontFamily: uF,
                  fontSize: "11px",
                  padding: "12px",
                  borderRadius: "15px",
                  border: isLt ? "1px solid rgba(0,0,0,0.12)" : "1px solid rgba(255,255,255,0.12)",
                  boxShadow: isLt ? "0 14px 34px -4px rgba(0,0,0,0.16)" : "0 18px 38px -4px rgba(0,0,0,0.55)",
                },
                className: "no-focus-agent-input flex flex-col gap-2 cursor-default",
              },
            hasData &&
              h(
                "div",
                {
                  style: {
                    opacity: menuOpen ? 0.22 : 1,
                    filter: menuOpen ? "blur(1px)" : "none",
                    transition: "opacity 0.15s ease",
                    pointerEvents: menuOpen ? "none" : "auto",
                  },
                  className: "flex flex-col gap-2",
                },
                h(
                  "div",
                  {
                    style: {
                      borderBottom: isSx ? "none" : `1px solid ${sBd}`,
                      paddingBottom: isSx ? "2px" : "7px",
                      paddingRight: isSx ? "96px" : "0px",
                      minHeight: isSx ? "44px" : void 0,
                    },
                    className: "flex flex-col justify-center gap-1 min-w-0",
                  },
                  h(
                    "div",
                    { className: "flex items-center gap-1.5 min-w-0" },
                    h("span", {
                      style: {
                        width: "6px",
                        height: "6px",
                        borderRadius: "999px",
                        background: isRun ? "#10b981" : rg,
                        boxShadow: `0 0 6px ${isRun ? "#10b981" : rg}66`,
                      },
                      className: isRun ? "animate-pulse shrink-0" : "shrink-0",
                    }),
                    h("span", { style: { fontSize: "13px", fontWeight: 700 }, className: "tracking-tight truncate", title: lastMdl || mdlName }, mdlName),
                    h(
                      "span",
                      {
                        style: {
                          background: isSx ? "rgba(118,84,246,0.12)" : btB,
                          border: isSx ? "1px solid rgba(118,84,246,0.24)" : `1px solid ${btD}`,
                          color: isSx ? vi : mut,
                          fontSize: "9.5px",
                          padding: "0.5px 6px",
                          borderRadius: "999px",
                        },
                        className: "font-mono font-medium whitespace-nowrap shrink-0",
                      },
                      cwB
                    )
                  ),
                  h(
                    "div",
                    { style: { fontSize: "10.5px", paddingLeft: "12px" }, className: "flex items-center gap-1 font-mono tabular-nums whitespace-nowrap" },
                    h("span", { style: { color: mut, fontFamily: uF } }, tr("本轮", "Turn")),
                    h("span", { style: { color: em, fontWeight: 600 } }, fc(tCost)),
                    h("span", { style: { color: mut, opacity: 0.55 } }, "·"),
                    h("span", { style: { color: mut, fontFamily: uF } }, tr("累计", "Total")),
                    h("span", { style: { color: fg, fontWeight: 600 } }, fc(sCost))
                  )
                ),
                h(
                  "div",
                  { style: cdS, className: "flex flex-col gap-1.5" },
                  h(
                    "div",
                    { className: "flex items-center justify-between font-mono tabular-nums" },
                    h("span", { style: { color: mut, fontFamily: uF, fontSize: "11px" } }, tr("上下文水位", "Context Window")),
                    h(
                      "span",
                      { style: { fontSize: "11.5px", fontWeight: 600 } },
                      `${fn(ctxCur)} / ${fk(ctxMax)} `,
                      h("span", { style: { color: ctxPct >= 80 ? wn : mut, fontSize: "10.5px", fontWeight: 500 } }, `(${ctxPct.toFixed(1)}%)`)
                    )
                  ),
                  h(
                    "div",
                    { style: { background: tBg, height: "7px", borderRadius: "999px", position: "relative" }, className: "w-full overflow-hidden flex" },
                    h("div", { style: { width: `${Math.min(100, (dispCa / ctxMax) * 100)}%`, background: bCb } }),
                    h("div", { style: { width: `${Math.min(100, (dispIn / ctxMax) * 100)}%`, background: bIc } }),
                    h("div", {
                      title: `自动压缩阈值 (~${fk(compTrig)})`,
                      style: {
                        position: "absolute",
                        left: `${cPct.toFixed(1)}%`,
                        top: 0,
                        bottom: 0,
                        width: "1.5px",
                        background: isLt ? "rgba(94,82,138,0.36)" : "rgba(255,255,255,0.34)",
                      },
                    })
                  ),
                  h(
                    "div",
                    { style: { color: mut, fontSize: "10px" }, className: "flex items-center justify-between font-mono tabular-nums whitespace-nowrap" },
                    h(
                      "span",
                      { className: "flex items-center gap-1" },
                      h("span", { style: { width: "5px", height: "5px", borderRadius: "999px", background: bCc } }),
                      `${tr("缓存", "Cache")} ${fk(dispCa)} (${caPct.toFixed(0)}%)`,
                      h("span", { style: { opacity: 0.45 } }, "·"),
                      h("span", { style: { width: "5px", height: "5px", borderRadius: "999px", background: bIc } }),
                      `${tr("新增", "New")} ${fk(dispIn)}`
                    ),
                    h("span", { style: { color: ctxPct >= 80 ? wn : void 0 } }, `${tr("余量", "Free")} ~${fk(remComp)}`)
                  )
                ),
                h(
                  "div",
                  { className: "grid grid-cols-2 gap-2" },
                  h(
                    "div",
                    { style: cdS, className: "flex flex-col justify-between gap-1" },
                    h(
                      "div",
                      { className: "flex items-center justify-between gap-1 whitespace-nowrap" },
                      h("span", { style: { color: mut, fontSize: "10px" } }, hasCalls ? "生成速度" : "云端模式"),
                      h("span", { style: { color: em, fontSize: "10px" }, className: "font-mono font-medium tabular-nums" }, hasCalls ? `流式 ${strmTps.toFixed(0)}/s` : "状态同步")
                    ),
                    h(
                      "div",
                      { style: { fontSize: "13.5px", fontWeight: 600 }, className: "font-mono tabular-nums tracking-tight" },
                      hasCalls ? `${tps.toFixed(1)} ` : "云端统计",
                      hasCalls && h("span", { style: { color: mut, fontSize: "10px", fontWeight: 400 } }, "tok/s")
                    ),
                    h(
                      "div",
                      { style: { color: mut, fontSize: "10px" }, className: "font-mono tabular-nums whitespace-nowrap" },
                      hasCalls ? `首字 ${last.ttft.toFixed(1)}s · 总 ${totDur >= 100 ? fd(totDur) : `${totDur.toFixed(1)}s`}` : `总步数 ${totSt} · ${callCnt}次`
                    )
                  ),
                  h(
                    "div",
                    { style: cdS, className: "flex flex-col justify-between gap-1" },
                    h(
                      "div",
                      { className: "flex items-center justify-between gap-1 whitespace-nowrap" },
                      h("span", { style: { color: mut, fontSize: "10px" } }, hasCalls ? "本步输出" : "本轮输出"),
                      h("span", { style: { color: vi, fontSize: "10px" }, className: "font-mono font-medium tabular-nums" }, `思考 ${thPct}%`)
                    ),
                    h(
                      "div",
                      { style: { fontSize: "13.5px", fontWeight: 600 }, className: "font-mono tabular-nums tracking-tight" },
                      `${fn(dispOut)} `,
                      h("span", { style: { color: mut, fontSize: "10px", fontWeight: 400 } }, "tokens")
                    ),
                    h(
                      "div",
                      { style: { color: mut, fontSize: "10px" }, className: "font-mono tabular-nums whitespace-nowrap" },
                      `思考 ${dispTh >= 1e4 ? fk(dispTh) : fn(dispTh)} · 正文 ${dispRs >= 1e4 ? fk(dispRs) : fn(dispRs)}`
                    )
                  )
                ),
                h(
                  "div",
                  { style: Object.assign({}, cdS, { padding: "7px 10px", fontSize: "10.5px" }), className: "flex flex-col gap-1.5 font-mono tabular-nums" },
                  h(
                    "div",
                    { className: "flex items-center justify-between gap-2 whitespace-nowrap" },
                    h(
                      "span",
                      { style: { fontFamily: uF } },
                      h("span", { style: { fontWeight: 600, color: fg } }, "本轮"),
                      h("span", { style: { color: mut, fontSize: "10px" } }, tDur > 0 ? ` (${tSteps}步 · ${fd(tDur)})` : ` (${tSteps}步)`)
                    ),
                    h(
                      "span",
                      null,
                      h("span", { style: { fontWeight: 600, color: fg } }, `出 ${fk(tOut)}`),
                      h("span", { style: { color: mut, fontSize: "10px" } }, ` (思 ${fk(tTh)} · 文 ${fk(tRs)})`)
                    )
                  ),
                  h("div", { style: { height: "1px", background: isSx ? "rgba(138,112,228,0.14)" : sBd } }),
                  h(
                    "div",
                    { className: "flex items-center justify-between gap-2 whitespace-nowrap" },
                    h(
                      "span",
                      { style: { fontFamily: uF } },
                      h("span", { style: { fontWeight: 600, color: fg } }, "累计"),
                      h("span", { style: { color: mut, fontSize: "10px" } }, ` (${tCnt}轮 · ${callCnt}次)`)
                    ),
                    h(
                      "span",
                      null,
                      h("span", { style: { fontWeight: 600, color: fg } }, `入 ${fk(sIn + sCa)}`),
                      h("span", { style: { color: mut, fontSize: "10px" } }, ` (缓 ${sCr.toFixed(0)}%) · `),
                      h("span", { style: { fontWeight: 600, color: fg } }, `出 ${fk(sOut)}`)
                    )
                  )
                )
              ),
            !hasData &&
              h(
                "div",
                {
                  style: {
                    opacity: menuOpen ? 0.22 : 1,
                    filter: menuOpen ? "blur(1px)" : "none",
                    transition: "opacity 0.15s ease",
                    paddingRight: isSx ? "96px" : "0px",
                    minHeight: isSx ? "36px" : void 0,
                  },
                  className: "flex flex-col justify-center gap-0.5",
                },
                h("div", { style: { fontSize: "12.5px", fontWeight: 700 } }, tr("基米桌宠与外观控制台", "Jimi Pet & Appearance")),
                h(
                  "div",
                  { style: { color: mut, fontSize: "10.5px" } },
                  showLegacyLangBtn
                    ? `${modH}S ${tr("开关增强", "Toggle")} · ${modH}N ${tr("昼夜切换", "Day/Night")} · ${modH}L 中/EN`
                    : `${modH}S ${tr("开关增强", "Toggle")} · ${modH}N ${tr("昼夜切换", "Day/Night")}`
                )
              ),
            h(
              "div",
              { style: { paddingTop: "1px", fontSize: "11px" }, className: "flex items-center justify-between gap-1.5" },
              h(
                "div",
                { className: "relative shrink-0" },
                mkB(
                  {
                    onClick: (e) => {
                      e.stopPropagation();
                      setFontOpen(!fontOpen);
                      setBgOpen(false);
                    },
                    style: {
                      background: fontOpen ? (isSx ? "rgba(118,84,246,0.14)" : isLt ? "rgba(5,150,105,0.12)" : "rgba(16,185,129,0.18)") : btB,
                      border: fontOpen ? `1px solid ${isSx ? vi : em}` : `1px solid ${btD}`,
                      color: fg,
                      height: "25px",
                      padding: "0 7px",
                      borderRadius: "7px",
                      outline: "none",
                      boxShadow: "none",
                      fontSize: "11px",
                    },
                    className: "hover:opacity-85 cursor-pointer flex items-center gap-1",
                  },
                  h("span", { style: { opacity: 0.65, fontWeight: 600, fontSize: "10px" } }, "Aa"),
                  h("span", { style: { maxWidth: "68px" }, className: "truncate" }, isZh ? cFo.label : (cFo.labelEn || cFo.label)),
                  h("span", { style: { opacity: 0.55, fontSize: "9px" } }, fontOpen ? "▴" : "▾")
                ),
                fontOpen &&
                  h(
                    "div",
                    {
                      onClick: (e) => e.stopPropagation(),
                      style: {
                        position: "absolute",
                        left: 0,
                        bottom: "calc(100% + 5px)",
                        width: "176px",
                        zIndex: 100001,
                        backgroundColor: ti.mB,
                        color: fg,
                        border: isLt ? "1px solid rgba(0,0,0,0.16)" : "1px solid rgba(255,255,255,0.18)",
                        borderRadius: "11px",
                        padding: "5px",
                        boxShadow: isLt ? "0 12px 32px rgba(0,0,0,0.20)" : "0 16px 36px rgba(0,0,0,0.75)",
                      },
                      className: "flex flex-col gap-0.5",
                    },
                    fLs.map((f) => {
                      const act = f.id === cFo.id;
                      const isH = hovFont === f.id;
                      return mkB(
                        {
                          key: f.id,
                          onMouseEnter: () => setHovFont(f.id),
                          onMouseLeave: () => setHovFont(""),
                          onClick: (e) => {
                            e.stopPropagation();
                            clearLeaveTimer();
                            setHov(true);
                            if (window.__agySetFontMode) window.__agySetFontMode(f.id);
                            else window.__agyCycleFont?.();
                            setFontOpen(false);
                            setUiTick((x) => x + 1);
                          },
                          style: {
                            backgroundColor: act
                              ? isSx
                                ? "rgba(118,84,246,0.13)"
                                : isLt
                                  ? "rgba(5,150,105,0.12)"
                                  : "rgba(16,185,129,0.18)"
                              : isH
                                ? isLt
                                  ? "rgba(0,0,0,0.06)"
                                  : "rgba(255,255,255,0.08)"
                                : "transparent",
                            color: act ? (isSx ? vi : em) : fg,
                            fontWeight: act ? 600 : 400,
                            fontSize: "11.5px",
                            padding: "6px 10px",
                            borderRadius: "7px",
                            border: "none",
                            outline: "none",
                            boxShadow: "none",
                            width: "100%",
                          },
                          className: "text-left flex items-center justify-between cursor-pointer",
                        },
                        h("span", null, isZh ? f.label : (f.labelEn || f.label)),
                        act && h("span", { style: { color: isSx ? vi : em, fontSize: "11px", fontWeight: 700 }, className: "font-mono" }, "✓")
                      );
                    })
                  )
              ),
              h(
                "div",
                { className: "relative flex-1 min-w-0" },
                mkB(
                  {
                    title: tr("切换基米全套 / 仅基米(随原生主题) / 纯净原生", "Switch Jimi Full / Jimi Pet Only / Vanilla"),
                    onClick: (e) => {
                      e.stopPropagation();
                      setBgOpen(!bgOpen);
                      setFontOpen(false);
                    },
                    style: {
                      background: bgOpen ? (isSx ? "rgba(118,84,246,0.14)" : isLt ? "rgba(5,150,105,0.12)" : "rgba(16,185,129,0.18)") : btB,
                      border: bgOpen ? `1px solid ${isSx ? vi : em}` : `1px solid ${btD}`,
                      color: fg,
                      height: "25px",
                      padding: "0 7px",
                      borderRadius: "7px",
                      outline: "none",
                      boxShadow: "none",
                      fontSize: "11px",
                      width: "100%",
                    },
                    className: "hover:opacity-85 cursor-pointer flex items-center justify-center gap-1 truncate",
                  },
                  h("span", { style: { color: isSx || isPetOnly ? vi : void 0, opacity: isSx || isPetOnly ? 0.9 : 0.6, fontSize: "10px" } }, isPetOnly ? "🐾" : isSx ? "✦" : "○"),
                  h("span", { className: "truncate" }, ((isZh ? cBg.label : (cBg.labelEn || cBg.label)) || tr("纯净原生模式", "Vanilla Native")).replace(/^[^\u4e00-\u9fa5A-Za-z]+/, "")),
                  h("span", { style: { opacity: 0.55, fontSize: "9px" } }, bgOpen ? "▴" : "▾")
                ),
                bgOpen &&
                  h(
                    "div",
                    {
                      onClick: (e) => e.stopPropagation(),
                      style: {
                        position: "absolute",
                        left: "50%",
                        transform: "translateX(-50%)",
                        bottom: "calc(100% + 5px)",
                        width: "184px",
                        zIndex: 100001,
                        backgroundColor: ti.mB,
                        color: fg,
                        border: isLt ? "1px solid rgba(0,0,0,0.16)" : "1px solid rgba(255,255,255,0.18)",
                        borderRadius: "11px",
                        padding: "5px",
                        boxShadow: isLt ? "0 12px 32px rgba(0,0,0,0.20)" : "0 16px 36px rgba(0,0,0,0.75)",
                      },
                      className: "flex flex-col gap-0.5",
                    },
                    bLs.map((bm) => {
                      const act = bm.id === cBg.id;
                      const isH = hovBg === bm.id;
                      return mkB(
                        {
                          key: bm.id,
                          onMouseEnter: () => setHovBg(bm.id),
                          onMouseLeave: () => setHovBg(""),
                          onClick: (e) => {
                            e.stopPropagation();
                            clearLeaveTimer();
                            setHov(true);
                            if (window.__agySetBgFxMode) window.__agySetBgFxMode(bm.id);
                            else window.__agyCycleBgFx?.();
                            setBgOpen(false);
                            setUiTick((x) => x + 1);
                          },
                          style: {
                            backgroundColor: act
                              ? isSx
                                ? "rgba(118,84,246,0.13)"
                                : isLt
                                  ? "rgba(5,150,105,0.12)"
                                  : "rgba(16,185,129,0.18)"
                              : isH
                                ? isLt
                                  ? "rgba(0,0,0,0.06)"
                                  : "rgba(255,255,255,0.08)"
                                : "transparent",
                            color: act ? (isSx ? vi : em) : fg,
                            fontWeight: act ? 600 : 400,
                            fontSize: "11.5px",
                            padding: "5.5px 10px",
                            borderRadius: "7px",
                            border: "none",
                            outline: "none",
                            boxShadow: "none",
                            width: "100%",
                          },
                          className: "text-left flex items-center justify-between cursor-pointer",
                        },
                        h("span", { className: "flex items-center gap-1.5" }, h("span", { style: { opacity: 0.75, fontSize: "10.5px" } }, bm.icon || "✦"), h("span", null, isZh ? bm.label : (bm.labelEn || bm.label))),
                        act && h("span", { style: { color: isSx ? vi : em, fontSize: "11px", fontWeight: 700 }, className: "font-mono" }, "✓")
                      );
                    })
                  )
              ),
              showLegacyLangBtn &&
                mkB(
                  {
                    title: `切换界面中/英文 (${modH}L)`,
                    onClick: (e) => {
                      e.stopPropagation();
                      window.__agyToggleLang?.();
                      setUiTick((x) => x + 1);
                    },
                    style: {
                      background: btB,
                      border: `1px solid ${btD}`,
                      color: fg,
                      height: "25px",
                      padding: "0 7px",
                      borderRadius: "7px",
                      outline: "none",
                      boxShadow: "none",
                      fontSize: "10.5px",
                    },
                    className: "hover:opacity-85 font-mono font-medium cursor-pointer shrink-0 flex items-center justify-center",
                  },
                  window.__agyGetLang?.() === "en" ? "EN" : "中/EN"
                ),
              h(
                "div",
                { style: { background: btB, border: `1px solid ${btD}`, height: "25px", padding: "0 2px", borderRadius: "7px", fontSize: "10px" }, className: "flex items-center shrink-0 font-mono tabular-nums" },
                mkB(
                  {
                    title: "缩小界面",
                    onClick: (e) => {
                      e.stopPropagation();
                      window.__agyStepZoom?.(-5);
                      setUiTick((x) => x + 1);
                    },
                    style: { color: mut, padding: "0 5px", height: "19px", borderRadius: "4px", border: "none", outline: "none", boxShadow: "none", background: "transparent", fontSize: "11px" },
                    className: "hover:opacity-80 cursor-pointer flex items-center justify-center",
                  },
                  "−"
                ),
                mkB(
                  {
                    title: "重置缩放 100%",
                    onClick: (e) => {
                      e.stopPropagation();
                      window.__agyStepZoom?.(0);
                      setUiTick((x) => x + 1);
                    },
                    style: { color: fg, padding: "0 2px", border: "none", outline: "none", boxShadow: "none", background: "transparent", fontSize: "10px" },
                    className: "hover:opacity-80 cursor-pointer",
                  },
                  `${window.__agyGetZoom?.() || 100}%`
                ),
                mkB(
                  {
                    title: "放大界面",
                    onClick: (e) => {
                      e.stopPropagation();
                      window.__agyStepZoom?.(5);
                      setUiTick((x) => x + 1);
                    },
                    style: { color: mut, padding: "0 5px", height: "19px", borderRadius: "4px", border: "none", outline: "none", boxShadow: "none", background: "transparent", fontSize: "11px" },
                    className: "hover:opacity-80 cursor-pointer flex items-center justify-center",
                  },
                  "+"
                )
              )
            )
            )
          )
      );
    };

    return window.__AgyHudComp;
  };
})();
