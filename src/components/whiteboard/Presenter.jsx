import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./icons";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.js?url";
import { SHAPES, SHAPE_MAP } from "./shapes";
import { drawShape, getImage, bounds, imageCorners, moveShape, resizeImage, fontPx, HANDLE } from "./drawing";

// PDF slideshow shown inside the whiteboard's canvas area. Every slide has its own list of
// annotations: pen / highlighter strokes, shapes, text and images. Everything runs in the
// browser (pdf.js); nothing is uploaded anywhere.
//
// Coordinates: pen / highlighter strokes are stored as fractions of the page. Shapes, text and
// images use "slide units" (the page is 1000 units wide), so they scale with the window and export.

const SLIDE_W = 1000;
const PX = 0.001; // pen / highlighter / eraser: size in px on a 1000px-wide page, as a fraction of width
const MAX_BYTES = 60 * 1024 * 1024;
const INK_TOOLS = ["pen", "highlighter", "eraser"];
const SHAPE_TOOLS = ["line", "rect", "circle", ...SHAPES.map((s) => s.id)];
const SHAPE_MENU = [["line", "Line"], ["rect", "Rectangle"], ["circle", "Circle"], ...SHAPES.map((s) => [s.id, s.label])];
const TOOL_KEYS = { v: "select", m: "hand", p: "pen", h: "highlighter", e: "eraser", t: "text", r: "rect", o: "circle", l: "line", d: "diamond", a: "arrow" };

async function loadPdfjs() {
  const mod = await import("pdfjs-dist/build/pdf");
  const pdfjs = mod.getDocument ? mod : mod.default;
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  }
  return pdfjs;
}

function drawStroke(ctx, st, w, h) {
  const pts = st.pts;
  if (!pts.length) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = st.color;
  ctx.fillStyle = st.color;
  ctx.globalAlpha = st.tool === "highlighter" ? 0.35 : 1;
  ctx.lineWidth = Math.max(1, st.size * w);
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0][0] * w, pts[0][1] * h, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = ((pts[i][0] + pts[i + 1][0]) / 2) * w;
      const my = ((pts[i][1] + pts[i + 1][1]) / 2) * h;
      ctx.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0] * w, last[1] * h);
    ctx.stroke();
  }
  ctx.restore();
}

// strokes have `pts`; everything else (shape / text / image) is in slide units
function drawItem(ctx, it, w, h, onImg) {
  if (it.pts) return drawStroke(ctx, it, w, h);
  ctx.save();
  ctx.scale(w / SLIDE_W, w / SLIDE_W);
  drawShape(ctx, it, onImg);
  ctx.restore();
}

// Partial erase: cut away only the part of a stroke inside the eraser circle.
// Returns null when the stroke is untouched, otherwise the pieces that remain (possibly none).
// x, y, r are in page-width units; y distances are scaled by `aspect` (h / w) so the circle stays round.
function eraseStroke(st, x, y, r, aspect) {
  const thr = r + st.size / 2;
  const t2 = thr * thr;
  const pts = st.pts;
  const d2 = (px, py) => {
    const dx = px - x;
    const dy = (py - y) * aspect;
    return dx * dx + dy * dy;
  };
  const segD2 = (a, b) => {
    const ax = a[0], ay = a[1] * aspect, bx = b[0], by = b[1] * aspect, cx = x, cy = y * aspect;
    const vx = bx - ax, vy = by - ay;
    const len2 = vx * vx + vy * vy;
    let t = len2 ? ((cx - ax) * vx + (cy - ay) * vy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const dx = ax + t * vx - cx, dy = ay + t * vy - cy;
    return dx * dx + dy * dy;
  };
  let touched = false;
  if (pts.length === 1) touched = d2(pts[0][0], pts[0][1]) <= t2;
  else for (let i = 0; i < pts.length - 1 && !touched; i++) touched = segD2(pts[i], pts[i + 1]) <= t2;
  if (!touched) return null;

  // add points so each piece can be cut close to the eraser's edge
  const step = Math.max(thr / 3, 0.0004);
  const dense = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], (b[1] - a[1]) * aspect) / step));
    for (let k = 1; k <= n; k++) dense.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const out = [];
  let run = [];
  for (const q of dense) {
    if (d2(q[0], q[1]) <= t2) {
      if (run.length) out.push({ ...st, pts: run });
      run = [];
    } else run.push(q);
  }
  if (run.length) out.push({ ...st, pts: run });
  return out;
}

// Turn a shape (line / rectangle / circle / polygon / heart) into an equivalent pen stroke so the
// eraser can cut pieces out of it. Shapes are in slide units, strokes are fractions of the page.
function shapeToStroke(it, aspect) {
  const x = Math.min(it.x0, it.x1), y = Math.min(it.y0, it.y1);
  const w = Math.abs(it.x1 - it.x0), h = Math.abs(it.y1 - it.y0);
  let pts = [];
  if (it.type === "line") pts = [[it.x0, it.y0], [it.x1, it.y1]];
  else if (it.type === "rect") pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  else if (it.type === "circle") {
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push([x + w / 2 + (Math.cos(a) * w) / 2, y + h / 2 + (Math.sin(a) * h) / 2]);
    }
  } else {
    const def = SHAPE_MAP[it.type];
    if (def && def.pts) {
      pts = def.pts.map(([px, py]) => [x + px * w, y + py * h]);
      pts.push(pts[0]);
    } else if (def && def.cmds) {
      let cur = null;
      def.cmds.forEach(([c, ...n]) => {
        const m = n.map((v, i) => (i % 2 ? y + v * h : x + v * w));
        if (c === "M") { cur = [m[0], m[1]]; pts.push(cur); return; }
        for (let k = 1; k <= 24; k++) {
          const t = k / 24, u = 1 - t;
          pts.push([
            u * u * u * cur[0] + 3 * u * u * t * m[0] + 3 * u * t * t * m[2] + t * t * t * m[4],
            u * u * u * cur[1] + 3 * u * u * t * m[1] + 3 * u * t * t * m[3] + t * t * t * m[5],
          ]);
        }
        cur = [m[4], m[5]];
      });
    }
  }
  return { tool: "pen", color: it.color, size: (it.size * PX), pts: pts.map(([px, py]) => [px / SLIDE_W, py / (SLIDE_W * aspect)]) };
}

// delete button of a selected item (slide units; K = slide units per screen px)
const closeAt = (b, K) => ({ x: b.x1, y: b.y0 - 18 * K, r: 10 * K });

function drawSelection(ctx, it, w, K) {
  ctx.save();
  ctx.scale(w / SLIDE_W, w / SLIDE_W);
  const b = bounds(ctx, it);
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 1.5 * K;
  ctx.setLineDash([6 * K, 4 * K]);
  ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  ctx.setLineDash([]);
  if (it.type === "image") {
    ctx.fillStyle = "#fff";
    imageCorners(it).forEach((c) => {
      ctx.beginPath();
      ctx.rect(c.x - HANDLE * K, c.y - HANDLE * K, HANDLE * 2 * K, HANDLE * 2 * K);
      ctx.fill();
      ctx.stroke();
    });
  }
  const c = closeAt(b, K);
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2 * K;
  const q = c.r * 0.4;
  ctx.beginPath();
  ctx.moveTo(c.x - q, c.y - q);
  ctx.lineTo(c.x + q, c.y + q);
  ctx.moveTo(c.x + q, c.y - q);
  ctx.lineTo(c.x - q, c.y + q);
  ctx.stroke();
  ctx.restore();
}

export default function Presenter({
  file, onClose, tool, setTool, color, setColor, colors, sizes, sizeInfo, setSizeFor, onDraw, onPickImage, incomingImage,
}) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const pageWrap = useRef(null);
  const pageCanvas = useRef(null);
  const inkCanvas = useRef(null);
  const pdfRef = useRef(null);
  const annRef = useRef({}); // pageNo -> { stack: [items[]], idx }
  const tokenRef = useRef(0);
  const taskRef = useRef(null);
  const dimsRef = useRef({ pw: 1, ph: 1, cw: 1, baseW: 1, baseH: 1 });
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 }); // page offset from the stage centre, in css px
  const panDrag = useRef(null);
  const zoomTimer = useRef(0);
  const drawRef = useRef(null); // item being drawn (stroke or shape)
  const workRef = useRef(null); // working item list while erasing / moving / resizing
  const dirtyRef = useRef(false);
  const lastErase = useRef(null);
  const dragRef = useRef(null); // select tool: { mode: "move" | "resize", x, y, corner }
  const selRef = useRef(-1); // index of the selected item on this page
  const textPending = useRef(null);
  const editIdx = useRef(-1); // index of the text item being edited (hidden while editing)
  const ringRef = useRef(null); // circle that shows the eraser size
  const rafRef = useRef(0);

  const [numPages, setNumPages] = useState(0);
  const [pageNo, setPageNo] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [loading, setLoading] = useState("Opening PDF…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [full, setFull] = useState(false);
  const [askClose, setAskClose] = useState(false);
  const [shapeMenu, setShapeMenu] = useState(false);
  const [zoom, setZoomState] = useState(1);
  const [textBox, setTextBox] = useState(null); // { x, y, value, color, size }
  const [, bump] = useState(0);

  // tool, colour and sizes live in the whiteboard so the left sidebar and this bar stay in sync
  const inkTool = INK_TOOLS.includes(tool) ? tool : null;
  const shapeTool = SHAPE_TOOLS.includes(tool) ? tool : null;
  const sizeKey = tool in sizes ? tool : "pen";
  const hasSize = tool in sizes;
  const [rMin, rMax] = sizeInfo[sizeKey];
  const swatches = [...colors, "#ffffff"];

  const pageAnn = (n) => (annRef.current[n] = annRef.current[n] || { stack: [[]], idx: 0 });
  const strokesOf = (n) => {
    const a = pageAnn(n);
    return a.stack[a.idx];
  };

  const redrawInk = useCallback(() => {
    const c = inkCanvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    const list = workRef.current || strokesOf(pageNo);
    const onImg = () => scheduleInkRef.current();
    list.forEach((it, i) => {
      if (i !== editIdx.current) drawItem(ctx, it, c.width, c.height, onImg);
    });
    if (drawRef.current) drawItem(ctx, drawRef.current, c.width, c.height, onImg);
    const sel = list[selRef.current];
    if (sel && !drawRef.current) drawSelection(ctx, sel, c.width, SLIDE_W / dimsRef.current.cw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNo]);

  const scheduleInkRef = useRef(() => {});
  const scheduleInk = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      redrawInk();
    });
  }, [redrawInk]);
  scheduleInkRef.current = scheduleInk;

  // ---- load the PDF -------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (file.size > MAX_BYTES) throw new Error("This PDF is too large (max 60 MB).");
        const [pdfjs, data] = await Promise.all([loadPdfjs(), file.arrayBuffer()]);
        // isEvalSupported: false closes the pdf.js 3.x script-execution flaw (CVE-2024-4367)
        const pdf = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
        if (cancelled) return pdf.destroy();
        pdfRef.current = pdf;
        setNumPages(pdf.numPages);
        setLoading("");
      } catch (e) {
        if (cancelled) return;
        const msg = e && e.name === "PasswordException" ? "This PDF is password protected." : e?.message || "";
        setError(msg.startsWith("This PDF") ? msg : "Could not open this PDF. Please check the file and try again.");
        setLoading("");
      }
    })();
    return () => {
      cancelled = true;
      if (pdfRef.current) pdfRef.current.destroy();
      pdfRef.current = null;
      cancelAnimationFrame(rafRef.current);
    };
  }, [file]);

  // ---- zoom & pan -------------------------------------------------------------
  function clampPan(p) {
    const st = stageRef.current;
    const { baseW, baseH } = dimsRef.current;
    if (!st) return p;
    const pw = baseW * zoomRef.current, ph = baseH * zoomRef.current;
    const mx = pw > st.clientWidth ? (pw - st.clientWidth) / 2 + 80 : 0;
    const my = ph > st.clientHeight ? (ph - st.clientHeight) / 2 + 80 : 0;
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  }
  function applyPan() {
    if (pageWrap.current) pageWrap.current.style.transform = `translate(${panRef.current.x}px, ${panRef.current.y}px)`;
  }
  // zoom keeping the point under (clientX, clientY) fixed; no anchor = stage centre
  function setZoom(next, anchor) {
    const z = Math.max(1, Math.min(5, next));
    const old = zoomRef.current;
    if (z === old) return;
    const st = stageRef.current;
    const r = st.getBoundingClientRect();
    const cx = anchor ? anchor.x - r.left - r.width / 2 : 0;
    const cy = anchor ? anchor.y - r.top - r.height / 2 : 0;
    const k = z / old;
    const pan = panRef.current;
    zoomRef.current = z;
    const { baseW, baseH } = dimsRef.current;
    dimsRef.current = { ...dimsRef.current, cw: baseW * z };
    panRef.current = clampPan({ x: cx - (cx - pan.x) * k, y: cy - (cy - pan.y) * k });
    // stretch the current bitmap straight away, then re-render sharply
    [pageCanvas.current, inkCanvas.current].forEach((c) => {
      c.style.width = `${baseW * z}px`;
      c.style.height = `${baseH * z}px`;
    });
    applyPan();
    setZoomState(z);
    clearTimeout(zoomTimer.current);
    zoomTimer.current = setTimeout(() => renderPageRef.current(), 120);
  }
  const resetView = () => {
    panRef.current = { x: 0, y: 0 };
    if (zoomRef.current !== 1) setZoom(1);
    else applyPan();
  };
  const renderPageRef = useRef(() => {});

  // ---- render the current page (to an off-screen canvas first: no flicker) ----
  const renderPage = useCallback(async () => {
    const pdf = pdfRef.current;
    const stage = stageRef.current;
    if (!pdf || !stage || !numPages) return;
    const token = ++tokenRef.current;
    if (taskRef.current) {
      try { taskRef.current.cancel(); } catch { /* already finished */ }
    }
    try {
      const page = await pdf.getPage(pageNo);
      if (token !== tokenRef.current) return;
      const base = page.getViewport({ scale: 1 });
      const availW = Math.max(100, stage.clientWidth - 12);
      const availH = Math.max(100, stage.clientHeight - 12);
      const fit = Math.min(availW / base.width, availH / base.height);
      const z = zoomRef.current;
      // cap the bitmap size so deep zoom doesn't exhaust memory
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5, 3600 / (Math.max(base.width, base.height) * fit * z));
      const vp = page.getViewport({ scale: fit * z * dpr });
      const off = document.createElement("canvas");
      off.width = Math.floor(vp.width);
      off.height = Math.floor(vp.height);
      const task = page.render({ canvasContext: off.getContext("2d"), viewport: vp, background: "#ffffff" });
      taskRef.current = task;
      await task.promise;
      if (token !== tokenRef.current) return;
      const cssW = base.width * fit * z;
      const cssH = base.height * fit * z;
      [pageCanvas.current, inkCanvas.current].forEach((c) => {
        c.width = off.width;
        c.height = off.height;
        c.style.width = `${cssW}px`;
        c.style.height = `${cssH}px`;
      });
      pageCanvas.current.getContext("2d").drawImage(off, 0, 0);
      dimsRef.current = { pw: off.width, ph: off.height, cw: cssW, baseW: base.width * fit, baseH: base.height * fit };
      panRef.current = clampPan(panRef.current);
      applyPan();
      redrawInk();
      bump((n) => n + 1); // text boxes are positioned from the page size
    } catch (e) {
      if (e && e.name === "RenderingCancelledException") return;
      setError("Could not display this page.");
    }
  }, [pageNo, numPages, redrawInk]);

  renderPageRef.current = renderPage;
  useEffect(() => {
    renderPage();
  }, [renderPage]);

  // Ctrl + wheel zooms, plain wheel pans a zoomed slide
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    function onWheel(e) {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setZoom(zoomRef.current * Math.exp(-e.deltaY * 0.0025), { x: e.clientX, y: e.clientY });
      } else if (zoomRef.current > 1) {
        e.preventDefault();
        panRef.current = clampPan({ x: panRef.current.x - e.deltaX, y: panRef.current.y - e.deltaY });
        applyPan();
      }
    }
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      clearTimeout(zoomTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return undefined;
    let t;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(renderPage, 150);
    });
    ro.observe(stage);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [renderPage]);

  useEffect(() => setPageInput(String(pageNo)), [pageNo]);

  // changing tool deselects
  useEffect(() => {
    if (tool !== "select" && selRef.current >= 0) {
      selRef.current = -1;
      redrawInk();
    }
    setShapeMenu(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool]);

  // ---- navigation & history -----------------------------------------------
  const go = useCallback((n) => {
    drawRef.current = null;
    workRef.current = null;
    selRef.current = -1;
    // a new slide starts fitted to the window
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomState(1);
    setPageNo((p) => Math.min(Math.max(1, typeof n === "function" ? n(p) : n), numPages || 1));
  }, [numPages]);

  const commit = (list, n = pageNo) => {
    const a = pageAnn(n);
    a.stack = a.stack.slice(0, a.idx + 1).concat([list]);
    a.idx = a.stack.length - 1;
    bump((x) => x + 1);
  };
  const undo = () => {
    const a = pageAnn(pageNo);
    if (a.idx > 0) { a.idx--; selRef.current = -1; bump((n) => n + 1); redrawInk(); }
  };
  const redo = () => {
    const a = pageAnn(pageNo);
    if (a.idx < a.stack.length - 1) { a.idx++; selRef.current = -1; bump((n) => n + 1); redrawInk(); }
  };
  const clearPage = () => {
    if (!strokesOf(pageNo).length) return;
    selRef.current = -1;
    commit([]);
    redrawInk();
  };
  const deleteSelected = () => {
    const list = strokesOf(pageNo);
    if (selRef.current < 0 || !list[selRef.current]) return;
    commit(list.filter((_, i) => i !== selRef.current));
    selRef.current = -1;
    redrawInk();
  };

  // ---- images coming from the whiteboard's Image button -----------------------------
  const lastImage = useRef(null);
  const actions = useRef({});
  actions.current = { commit, strokesOf, redrawInk, setTool, pageNo };
  useEffect(() => {
    if (!incomingImage || !numPages || lastImage.current === incomingImage.id) return;
    lastImage.current = incomingImage.id;
    const n0 = actions.current.pageNo;
    const place = () => {
      const a = actions.current;
      const img = getImage(incomingImage.src);
      const k = Math.min(1, 420 / img.naturalWidth);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      const H = (SLIDE_W * dimsRef.current.ph) / dimsRef.current.pw;
      const list = a.strokesOf(n0);
      a.commit([...list, { type: "image", src: incomingImage.src, x0: SLIDE_W / 2 - w / 2, y0: H / 2 - h / 2, w, h }], n0);
      if (n0 === actions.current.pageNo) {
        selRef.current = list.length;
        a.setTool("select");
        a.redrawInk();
      }
    };
    const img = getImage(incomingImage.src, place);
    if (img.complete && img.naturalWidth) place();
  }, [incomingImage, numPages]);

  // ---- text ------------------------------------------------------------------------
  function startEdit(idx) {
    const it = strokesOf(pageNo)[idx];
    if (!it) return;
    editIdx.current = idx;
    setTextBox({ x: it.x0, y: it.y0, value: it.text, color: it.color, size: it.size });
    redrawInk();
  }
  function commitText() {
    if (!textBox) return;
    const idx = editIdx.current;
    editIdx.current = -1;
    const list = strokesOf(pageNo);
    if (idx >= 0 && list[idx]) {
      commit(textBox.value.trim() ? list.map((it, i) => (i === idx ? { ...it, text: textBox.value } : it)) : list.filter((_, i) => i !== idx));
    } else if (textBox.value.trim()) {
      commit([...list, { type: "text", color: textBox.color, size: textBox.size, x0: textBox.x, y0: textBox.y, text: textBox.value }]);
    }
    setTextBox(null);
    setTimeout(redrawInk, 0);
  }
  function cancelText() {
    editIdx.current = -1;
    setTextBox(null);
    setTimeout(redrawInk, 0);
  }

  // ---- fullscreen ------------------------------------------------------------
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else rootRef.current?.requestFullscreen?.().catch(() => {});
  };
  useEffect(() => {
    const on = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", on);
    return () => {
      document.removeEventListener("fullscreenchange", on);
      if (document.fullscreenElement) document.exitFullscreen?.();
    };
  }, []);

  // ---- keyboard (captured first so the whiteboard's own shortcuts stay quiet) ---
  const keyRef = useRef();
  keyRef.current = { go, undo, redo, onClose, setTool, numPages, askClose, setAskClose, toggleFull, deleteSelected, onPickImage, toggleShapes: () => setShapeMenu((v) => !v), zoomBy: (f) => setZoom(zoomRef.current * f), resetView };
  useEffect(() => {
    function onKey(e) {
      // typing in the page box / text box / sliders: leave the event alone (the whiteboard ignores it too)
      if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
      e.stopImmediatePropagation();
      const k = keyRef.current;
      const key = e.key.toLowerCase();
      if (k.askClose) {
        // confirm dialog is open: only Enter / Escape do anything
        if (key === "escape") k.setAskClose(false);
        else if (key === "enter") { e.preventDefault(); k.onClose(); }
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (key === "z") { e.preventDefault(); e.shiftKey ? k.redo() : k.undo(); }
        else if (key === "y") { e.preventDefault(); k.redo(); }
        return;
      }
      if (key === "arrowright" || key === "pagedown" || key === "arrowdown") { e.preventDefault(); k.go((p) => p + 1); }
      else if (key === "arrowleft" || key === "pageup" || key === "arrowup") { e.preventDefault(); k.go((p) => p - 1); }
      else if (key === " ") { e.preventDefault(); k.go((p) => p + (e.shiftKey ? -1 : 1)); }
      else if (key === "home") { e.preventDefault(); k.go(1); }
      else if (key === "end") { e.preventDefault(); k.go(k.numPages); }
      else if (key === "delete" || key === "backspace") { e.preventDefault(); k.deleteSelected(); }
      else if (key === "f") k.toggleFull();
      else if (key === "+" || key === "=") k.zoomBy(1.25);
      else if (key === "-" || key === "_") k.zoomBy(0.8);
      else if (key === "0") k.resetView();
      else if (key === "i") k.onPickImage?.();
      else if (key === "b") k.toggleShapes();
      else if (TOOL_KEYS[key]) k.setTool(TOOL_KEYS[key]);
      else if (key === "escape" && !document.fullscreenElement) k.setAskClose(true);
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  // ---- pointer helpers -------------------------------------------------------------
  function point(e) {
    const r = inkCanvas.current.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }
  // slide units (page is 1000 wide)
  function slidePt(e) {
    const [nx, ny] = point(e);
    const { pw, ph } = dimsRef.current;
    return { x: nx * SLIDE_W, y: ((ny * ph) / pw) * SLIDE_W };
  }
  const K = () => SLIDE_W / dimsRef.current.cw; // slide units per screen px

  function pick(list, x, y) {
    const ctx = inkCanvas.current.getContext("2d");
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].pts) continue;
      const b = bounds(ctx, list[i]);
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return i;
    }
    return -1;
  }

  function eraseAt(p) {
    const { pw, ph } = dimsRef.current;
    const r = (sizes.eraser * PX) / 2;
    const from = lastErase.current || p;
    const aspect = ph / pw;
    // sweep the eraser along the pointer's path so fast strokes don't skip anything
    const dist = Math.hypot(p[0] - from[0], (p[1] - from[1]) * aspect);
    const n = Math.max(1, Math.ceil(dist / (r / 2)));
    let list = workRef.current;
    for (let k = 1; k <= n; k++) {
      const x = from[0] + ((p[0] - from[0]) * k) / n;
      const y = from[1] + ((p[1] - from[1]) * k) / n;
      let changed = false;
      const next = [];
      for (const st of list) {
        // pen / highlighter ink and shapes can be cut; text and images are removed with Select + Delete
        let res = null;
        if (st.pts) res = eraseStroke(st, x, y, r, aspect);
        else if (st.type !== "text" && st.type !== "image") res = eraseStroke(shapeToStroke(st, aspect), x, y, r, aspect);
        if (res === null) next.push(st);
        else { next.push(...res); changed = true; }
      }
      if (changed) { list = next; dirtyRef.current = true; }
    }
    lastErase.current = p;
    if (list !== workRef.current) {
      workRef.current = list;
      scheduleInk();
    }
  }

  function moveRing(e) {
    const ring = ringRef.current;
    if (!ring) return;
    if (inkTool !== "eraser") { ring.style.display = "none"; return; }
    const r = inkCanvas.current.getBoundingClientRect();
    const d = sizes.eraser * PX * r.width;
    ring.style.display = "block";
    ring.style.width = ring.style.height = `${d}px`;
    ring.style.transform = `translate(${e.clientX - r.left - d / 2}px, ${e.clientY - r.top - d / 2}px)`;
  }
  const hideRing = () => { if (ringRef.current) ringRef.current.style.display = "none"; };

  function onDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const mode = inkTool || shapeTool || (tool === "text" ? "text" : tool === "select" ? "select" : tool === "hand" ? "pan" : null);
    if (!mode) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    onDraw?.();
    if (mode === "pan") {
      panDrag.current = { sx: e.clientX, sy: e.clientY, px: panRef.current.x, py: panRef.current.y };
      e.currentTarget.classList.add("panning");
      return;
    }
    const list = strokesOf(pageNo);

    if (mode === "text") {
      const { x, y } = slidePt(e);
      // creating the text box on pointer-up keeps it from losing focus straight away
      const hit = pick(list, x, y);
      textPending.current = { x, y, idx: hit >= 0 && list[hit].type === "text" ? hit : -1 };
      return;
    }
    if (mode === "select") {
      const { x, y } = slidePt(e);
      const k = K();
      const sel = list[selRef.current];
      if (sel) {
        const b = bounds(inkCanvas.current.getContext("2d"), sel);
        const cb = closeAt(b, k);
        if (Math.hypot(x - cb.x, y - cb.y) <= cb.r + 2 * k) { deleteSelected(); return; }
        if (sel.type === "image") {
          const tol = (HANDLE + 4) * k;
          const hnd = imageCorners(sel).find((c) => Math.abs(x - c.x) <= tol && Math.abs(y - c.y) <= tol);
          if (hnd) {
            workRef.current = list.slice();
            workRef.current[selRef.current] = { ...sel };
            dragRef.current = { mode: "resize", corner: hnd.id, moved: false };
            return;
          }
        }
      }
      selRef.current = pick(list, x, y);
      if (selRef.current >= 0) {
        workRef.current = list.slice();
        workRef.current[selRef.current] = { ...list[selRef.current] };
        dragRef.current = { mode: "move", x, y, moved: false };
      }
      redrawInk();
      return;
    }
    if (mode === "eraser") {
      workRef.current = list.slice();
      dirtyRef.current = false;
      lastErase.current = null;
      eraseAt(point(e));
      return;
    }
    if (shapeTool) {
      const { x, y } = slidePt(e);
      drawRef.current = { type: shapeTool, color, size: sizes[shapeTool], x0: x, y0: y, x1: x, y1: y };
    } else {
      drawRef.current = { tool: inkTool, color, size: sizes[inkTool] * PX, pts: [point(e)] };
    }
    scheduleInk();
  }

  function onMove(e) {
    moveRing(e);
    if (panDrag.current) {
      const d = panDrag.current;
      panRef.current = clampPan({ x: d.px + e.clientX - d.sx, y: d.py + e.clientY - d.sy });
      applyPan();
      return;
    }
    if (dragRef.current && workRef.current) {
      const { x, y } = slidePt(e);
      const d = dragRef.current;
      const it = workRef.current[selRef.current];
      if (d.mode === "resize") resizeImage(it, d.corner, x, y);
      else { moveShape(it, x - d.x, y - d.y); d.x = x; d.y = y; }
      d.moved = true;
      scheduleInk();
      return;
    }
    if (inkTool === "eraser" && workRef.current) return eraseAt(point(e));
    const cur = drawRef.current;
    if (!cur) return;
    if (cur.pts) {
      const p = point(e);
      const last = cur.pts[cur.pts.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 0.0008) return;
      cur.pts.push(p);
    } else {
      const { x, y } = slidePt(e);
      cur.x1 = x;
      cur.y1 = y;
    }
    scheduleInk();
  }

  function onUp(e) {
    if (e && e.type === "pointercancel") hideRing();
    if (panDrag.current) {
      panDrag.current = null;
      e.currentTarget.classList.remove("panning");
      return;
    }
    if (textPending.current) {
      const { x, y, idx } = textPending.current;
      textPending.current = null;
      if (textBox) commitText();
      else if (idx >= 0) startEdit(idx);
      else setTextBox({ x, y, value: "", color, size: sizes.text });
      return;
    }
    if (dragRef.current) {
      const moved = dragRef.current.moved;
      const next = workRef.current;
      dragRef.current = null;
      workRef.current = null;
      if (moved && next) commit(next);
      redrawInk();
      return;
    }
    if (drawRef.current) {
      const it = drawRef.current;
      drawRef.current = null;
      const tiny = !it.pts && Math.hypot(it.x1 - it.x0, it.y1 - it.y0) < 3;
      if (!tiny) commit([...strokesOf(pageNo), it]);
      redrawInk();
    } else if (workRef.current) {
      const next = workRef.current;
      workRef.current = null;
      lastErase.current = null;
      if (dirtyRef.current) commit(next);
      redrawInk();
    }
  }

  // ---- export every slide, with annotations, as a new PDF -------------------------------
  async function downloadPdf() {
    const pdf = pdfRef.current;
    if (!pdf || busy) return;
    try {
      const { jsPDF } = await import("jspdf");
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setBusy(`Preparing PDF… ${i}/${pdf.numPages}`);
        const page = await pdf.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: Math.min(2, 1800 / base.width) });
        const c = document.createElement("canvas");
        c.width = Math.floor(vp.width);
        c.height = Math.floor(vp.height);
        const ctx = c.getContext("2d");
        await page.render({ canvasContext: ctx, viewport: vp, background: "#ffffff" }).promise;
        strokesOf(i).forEach((it) => drawItem(ctx, it, c.width, c.height));
        const orientation = base.width > base.height ? "l" : "p";
        if (!doc) doc = new jsPDF({ orientation, unit: "pt", format: [base.width, base.height], compress: true });
        else doc.addPage([base.width, base.height], orientation);
        doc.addImage(c.toDataURL("image/jpeg", 0.88), "JPEG", 0, 0, base.width, base.height);
        c.width = c.height = 0;
      }
      doc.save(`${file.name.replace(/\.pdf$/i, "") || "slides"}-annotated.pdf`);
    } catch {
      setError("Could not create the annotated PDF.");
    } finally {
      setBusy("");
    }
  }

  const ann = pageAnn(pageNo);
  const canUndo = ann.idx > 0;
  const canRedo = ann.idx < ann.stack.length - 1;
  const hasInk = ann.stack[ann.idx].length > 0;
  const modeClass = inkTool || (shapeTool ? "shape" : tool === "text" ? "text" : tool === "select" ? "select" : tool === "hand" ? "hand" : "none");
  const cw = dimsRef.current.cw;

  const ToolBtn = ({ id, icon, title, k }) => (
    <button className={`pr-btn ${tool === id ? "active" : ""}`} title={k ? `${title} (${k})` : title} aria-label={title} aria-pressed={tool === id} onClick={() => setTool(id)}>
      <Icon name={icon} />
      {k && <span className="pr-key">{k}</span>}
    </button>
  );

  return (
    <div className="pr" ref={rootRef} role="dialog" aria-modal="true" aria-label="Slideshow">
      <div className="pr-bar">
        <button className="pr-btn" title="Close PDF (Esc)" aria-label="Close PDF" onClick={() => setAskClose(true)}><Icon name="close" /></button>
        <span className="pr-name" title={file.name}>{file.name}</span>
        <div className="pr-group">
          <button className="pr-btn" title="Previous slide (←)" aria-label="Previous slide" onClick={() => go((p) => p - 1)} disabled={pageNo <= 1}><Icon name="prev" /></button>
          <form
            className="pr-pager"
            onSubmit={(e) => {
              e.preventDefault();
              const n = parseInt(pageInput, 10);
              if (n) go(n);
              else setPageInput(String(pageNo));
              e.target.querySelector("input").blur();
            }}
          >
            <input value={pageInput} inputMode="numeric" aria-label="Slide number" onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ""))} onFocus={(e) => e.target.select()} onBlur={() => setPageInput(String(pageNo))} />
            <span>/ {numPages || "–"}</span>
          </form>
          <button className="pr-btn" title="Next slide (→)" aria-label="Next slide" onClick={() => go((p) => p + 1)} disabled={pageNo >= numPages}><Icon name="next" /></button>
        </div>
        <div className="pr-group">
          <ToolBtn id="select" icon="select" title="Select / move" k="V" />
          <ToolBtn id="hand" icon="hand" title="Pan (drag a zoomed slide)" k="M" />
          <ToolBtn id="pen" icon="pen" title="Pen" k="P" />
          <ToolBtn id="highlighter" icon="highlighter" title="Highlighter" k="H" />
          <ToolBtn id="eraser" icon="eraser" title="Eraser" k="E" />
          <div className="pr-menu-wrap">
            <button className={`pr-btn ${shapeTool || shapeMenu ? "active" : ""}`} title="Shapes (B)" aria-label="Shapes" aria-expanded={shapeMenu} onClick={() => setShapeMenu((v) => !v)}>
              <Icon name={shapeTool || "shapes"} />
              <span className="pr-key">B</span>
            </button>
            {shapeMenu && (
              <div className="pr-menu">
                {SHAPE_MENU.map(([id, label]) => (
                  <button key={id} className={`pr-btn ${tool === id ? "active" : ""}`} title={label} aria-label={label} onClick={() => { setTool(id); setShapeMenu(false); }}>
                    <Icon name={id} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <ToolBtn id="text" icon="text" title="Text" k="T" />
          <button className="pr-btn" title="Add image (I)" aria-label="Add image" onClick={() => onPickImage?.()}>
            <Icon name="image" />
            <span className="pr-key">I</span>
          </button>
        </div>
        <div className="pr-group pr-colors">
          {swatches.map((c) => (
            <button key={c} className={`pr-swatch ${color === c ? "active" : ""}`} style={{ background: c }} aria-label={`Color ${c}`} onClick={() => { setColor(c); if (!hasSize || tool === "eraser") setTool("pen"); }} />
          ))}
        </div>
        {hasSize && (
          <label className="pr-size" title={sizeInfo[sizeKey][2]}>
            <input type="range" min={rMin} max={rMax} value={sizes[sizeKey]} aria-label={sizeInfo[sizeKey][2]} onChange={(e) => setSizeFor(sizeKey, +e.target.value)} />
          </label>
        )}
        <div className="pr-group">
          <button className="pr-btn" title="Undo (Ctrl+Z)" aria-label="Undo" onClick={undo} disabled={!canUndo}><Icon name="undo" /></button>
          <button className="pr-btn" title="Redo (Ctrl+Y)" aria-label="Redo" onClick={redo} disabled={!canRedo}><Icon name="redo" /></button>
          <button className="pr-btn" title="Clear everything on this slide" aria-label="Clear this slide" onClick={clearPage} disabled={!hasInk}><Icon name="trash" /></button>
        </div>
        <div className="pr-group pr-zoom">
          <button className="pr-btn" title="Zoom out (-)" aria-label="Zoom out" onClick={() => setZoom(zoomRef.current * 0.8)} disabled={zoom <= 1}>−</button>
          <button className="pr-btn pr-pct" title="Fit slide to window (0)" aria-label="Reset zoom" onClick={resetView}>{Math.round(zoom * 100)}%</button>
          <button className="pr-btn" title="Zoom in (+, or Ctrl + scroll)" aria-label="Zoom in" onClick={() => setZoom(zoomRef.current * 1.25)} disabled={zoom >= 5}>+</button>
        </div>
        <div className="pr-group">
          <button className="pr-btn" title={`${full ? "Exit full screen" : "Full screen"} (F)`} aria-label="Full screen" onClick={toggleFull}><Icon name="fullscreen" /><span className="pr-key">F</span></button>
          <button className="pr-btn" title="Download annotated PDF" aria-label="Download annotated PDF" onClick={downloadPdf} disabled={!numPages || Boolean(busy)}><Icon name="save" /></button>
        </div>
      </div>

      <div className="pr-stage" ref={stageRef}>
        {(loading || busy) && <div className="pr-msg">{busy || loading}</div>}
        {error && (
          <div className="pr-msg pr-err">
            {error}
            <button className="pr-text-btn" onClick={() => (numPages ? setError("") : onClose())}>{numPages ? "Dismiss" : "Close"}</button>
          </div>
        )}
        <div className="pr-page" ref={pageWrap} style={{ visibility: numPages ? "visible" : "hidden" }}>
          <canvas ref={pageCanvas} />
          <canvas
            ref={inkCanvas}
            className={`pr-ink tool-${modeClass}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerEnter={moveRing}
            onPointerLeave={hideRing}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
          <div className="pr-ring" ref={ringRef} />
          {textBox && (
            <textarea
              autoFocus
              className="wb-text"
              style={{
                left: (textBox.x * cw) / SLIDE_W,
                top: (textBox.y * cw) / SLIDE_W,
                color: textBox.color,
                fontSize: (fontPx({ size: textBox.size }) * cw) / SLIDE_W,
              }}
              value={textBox.value}
              placeholder="Type…"
              onChange={(e) => setTextBox({ ...textBox, value: e.target.value })}
              onBlur={commitText}
              onKeyDown={(e) => {
                if (e.key === "Escape") cancelText();
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  commitText();
                }
              }}
            />
          )}
        </div>
        {numPages > 1 && (
          <>
            <button className="pr-edge pr-edge-l" aria-label="Previous slide" onClick={() => go((p) => p - 1)} disabled={pageNo <= 1}><Icon name="prev" size={28} /></button>
            <button className="pr-edge pr-edge-r" aria-label="Next slide" onClick={() => go((p) => p + 1)} disabled={pageNo >= numPages}><Icon name="next" size={28} /></button>
          </>
        )}
      </div>

      {askClose && (
        <div className="wb-modal wb-modal-top" onClick={() => setAskClose(false)}>
          <div className="wb-dialog wb-confirm" role="alertdialog" aria-modal="true" aria-labelledby="pr-close-msg" onClick={(e) => e.stopPropagation()}>
            <p className="wb-confirm-msg" id="pr-close-msg">
              Close this PDF? Your scribbles on the slides will be lost unless you download the annotated PDF first.
            </p>
            <div className="wb-confirm-btns">
              <button className="wb-btn" onClick={() => setAskClose(false)}>Cancel</button>
              <button className="wb-btn primary" autoFocus onClick={onClose}>Close PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
