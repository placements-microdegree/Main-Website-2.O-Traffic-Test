import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./icons";
import * as store from "./boardStore";
import { SHAPES } from "./shapes";
import { inkOnDark, fontPx, getImage, drawShape, bounds, HANDLE, imageCorners, closeBtn, moveShape, resizeImage } from "./drawing";
import Presenter from "./Presenter";
import "./whiteboard.css";

const COLORS = ["#111827", "#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#2563eb", "#7c3aed", "#db2777"];
const BG = "#ffffff";
const SHAPE_TOOLS = ["line", "rect", "circle", ...SHAPES.map((s) => s.id)];
const SIZE_TOOLS = ["pen", "eraser", "text", "highlighter"];
// [min, max, label] for each tool's own size setting
const SIZE_INFO = {
  pen: [1, 30, "Pencil size"],
  eraser: [4, 80, "Eraser size"],
  highlighter: [4, 60, "Highlighter size"], // used while a PDF slideshow is open
  line: [1, 30, "Line thickness"],
  rect: [1, 30, "Rectangle thickness"],
  circle: [1, 30, "Circle thickness"],
  text: [1, 20, "Text size"],
};
const DEFAULT_SIZES = { pen: 4, eraser: 20, highlighter: 16, line: 4, rect: 4, circle: 4, text: 4 };
SHAPES.forEach((s) => {
  SIZE_INFO[s.id] = [1, 30, `${s.label} thickness`];
  DEFAULT_SIZES[s.id] = 4;
});
// keyboard shortcuts: single letters pick a tool, like Excalidraw / Figma
const TOOL_KEYS = { v: "select", h: "hand", p: "pen", e: "eraser", t: "text", r: "rect", o: "circle", l: "line", d: "diamond", a: "arrow" };
const KEY_OF_TOOL = Object.fromEntries(Object.entries(TOOL_KEYS).map(([k, t]) => [t, k.toUpperCase()]));
const SEO_TITLE = "Free Online Whiteboard – No Login, No Sign-up | MicroDegree";
const SEO_H1 = "Free Online Whiteboard";
const SEO_BODY = "Draw, sketch and explain ideas on MicroDegree's free online whiteboard. Use the pen, eraser, shapes, text and images on an infinite canvas, zoom and pan with your mouse or fingers, undo and redo, save boards in your browser and download them as PNG. No login or installation needed. It works on laptop, iPad and phone.";
const STORE_KEY = "whiteboard-autosave";

export default function Whiteboard() {
  // Hide the site-wide floating WhatsApp / call buttons (not rendered by whiteboard.astro; kept as a safeguard)
  // and set the page title while the whiteboard is open.
  useEffect(() => {
    const prevTitle = document.title;
    document.title = SEO_TITLE;
    const els = ["fixedWALink", "fixedPhoneLink"].map((id) => document.getElementById(id)).filter(Boolean);
    const prev = els.map((el) => el.style.display);
    els.forEach((el) => (el.style.display = "none"));
    return () => {
      document.title = prevTitle;
      els.forEach((el, i) => (el.style.display = prev[i]));
    };
  }, []);
  const canvasRef = useRef(null);
  const themeRef = useRef("light"); // read by the canvas renderer
  const wrapRef = useRef(null);
  const fileRef = useRef(null);
  const deckRef = useRef(null);
  const [deck, setDeck] = useState(null); // PDF opened in slideshow mode
  const [deckImage, setDeckImage] = useState(null); // image to drop onto the current slide
  // light / dark theme (switch at the top right), remembered between visits
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("whiteboard-theme") === "dark" ? "dark" : "light"; } catch { return "light"; }
  });
  // the little arrow at the screen edge widens the left tool bar to show a name next to each icon
  const [sbWide, setSbWide] = useState(() => {
    try { return localStorage.getItem("whiteboard-sidebar-wide") === "1"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("whiteboard-sidebar-wide", sbWide ? "1" : "0"); } catch { /* storage blocked */ }
    // the canvas listens for window resizes to refit itself to the new width
    window.dispatchEvent(new Event("resize"));
  }, [sbWide]);
  const shapes = useRef([]);
  const hist = useRef({ stack: ["[]"], i: 0 });
  const current = useRef(null);
  const sel = useRef(-1);
  const drag = useRef(null);
  const textPending = useRef(null);
  // phone: narrow screen. tablet: touch-first device (iPad) wider than a phone. Both get the floating touch UI.
  const MOBILE_Q = "(max-width: 700px)";
  const TABLET_Q = "(pointer: coarse) and (min-width: 701px)";
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_Q).matches);
  const [tablet, setTablet] = useState(() => window.matchMedia(TABLET_Q).matches);
  const compact = mobile || tablet;
  // on touch devices the board opens in "Pan board" mode so a swipe moves the canvas instead of drawing
  const [tool, setTool] = useState(() => (window.matchMedia(MOBILE_Q).matches || window.matchMedia(TABLET_Q).matches ? "hand" : "pen"));
  const [offscreen, setOffscreen] = useState(false); // content exists but none is in view
  const [color, setColor] = useState(COLORS[0]);
  const [sizes, setSizes] = useState(DEFAULT_SIZES);
  const [grid, setGrid] = useState(false);
  const sizeKey = tool === "select" || tool === "hand" ? "pen" : tool;
  const size = sizes[sizeKey];
  const setSizeFor = (key, v) => setSizes((s) => ({ ...s, [key]: v }));
  const [, bump] = useState(0);
  const [textBox, setTextBox] = useState(null);
  const [panel, setPanel] = useState(null); // {id, top}
  const [board, setBoard] = useState(null);
  const [list, setList] = useState(null);
  const [status, setStatus] = useState("");
  // in-page replacement for window.confirm / prompt (the browser versions always print "<site> says")
  const [dlg, setDlg] = useState(null);
  function ask({ message, input = false, defaultValue = "", okLabel = "OK" }) {
    return new Promise((resolve) => setDlg({ message, input, value: defaultValue, okLabel, resolve }));
  }
  function closeDlg(result) {
    dlg.resolve(result);
    setDlg(null);
  }
  const gridRef = useRef(false);
  gridRef.current = grid;
  // infinite board: shapes live in world coordinates; view maps world -> screen
  const view = useRef({ x: 0, y: 0, s: 1 });
  const panDrag = useRef(null);
  const touches = useRef(new Map()); // active touch pointers (for pinch zoom / two-finger pan)
  const pinch = useRef(null);
  const editIdx = useRef(-1); // index of the text shape being edited (hidden while the editor is open)
  const [spaceDown, setSpaceDown] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);
  const spaceRef = useRef(false);
  const loaded = useRef(false);
  const boardRef = useRef(null);
  boardRef.current = board;
  const prefs = useRef({});
  prefs.current = { grid, color, sizes };

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const v = view.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * v.s, 0, 0, dpr * v.s, dpr * v.x, dpr * v.y);
    const map = themeRef.current === "dark" ? inkOnDark : undefined;
    shapes.current.forEach((s, i) => i !== editIdx.current && drawShape(ctx, s, render, map));
    if (current.current) drawShape(ctx, current.current, render, map);
    const sh = shapes.current[sel.current];
    if (sh) {
      const b = bounds(ctx, sh);
      const k = 1 / v.s; // keep UI chrome a constant screen size
      ctx.save();
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 1.5 * k;
      ctx.setLineDash([6 * k, 4 * k]);
      ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      ctx.restore();
      if (sh.type === "image") {
        imageCorners(sh).forEach((c) => {
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = "#2563eb";
          ctx.lineWidth = 2 * k;
          ctx.fillRect(c.x - HANDLE * k, c.y - HANDLE * k, HANDLE * 2 * k, HANDLE * 2 * k);
          ctx.strokeRect(c.x - HANDLE * k, c.y - HANDLE * k, HANDLE * 2 * k, HANDLE * 2 * k);
        });
        // red close button above the top-right corner
        const cb = closeBtn(sh, k);
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(cb.x, cb.y, cb.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2 * k;
        ctx.lineCap = "round";
        const d = cb.r * 0.4;
        ctx.beginPath();
        ctx.moveTo(cb.x - d, cb.y - d);
        ctx.lineTo(cb.x + d, cb.y + d);
        ctx.moveTo(cb.x + d, cb.y - d);
        ctx.lineTo(cb.x - d, cb.y + d);
        ctx.stroke();
      }
    }
    // keep the dotted grid locked to the board while panning / zooming
    const wrap = wrapRef.current;
    if (wrap) {
      const g = 28 * v.s;
      wrap.style.backgroundSize = `${g}px ${g}px`;
      wrap.style.backgroundPosition = `${v.x + 19 * v.s}px ${v.y + 19 * v.s}px`;
    }
  }, []);

  useEffect(() => {
    themeRef.current = theme;
    try { localStorage.setItem("whiteboard-theme", theme); } catch { /* storage blocked */ }
    render();
  }, [theme, render]);

  // ---- pan / zoom ----------------------------------------------------
  const MIN_Z = 0.05, MAX_Z = 8;
  function checkOffscreen() {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const items = shapes.current.filter((s) => s.type !== "eraser");
    if (!items.length) return setOffscreen(false);
    const ctx = canvas.getContext("2d");
    const r = wrap.getBoundingClientRect(), v = view.current;
    const visible = items.some((s) => {
      const b = bounds(ctx, s);
      return b.x1 * v.s + v.x > 0 && b.x0 * v.s + v.x < r.width && b.y1 * v.s + v.y > 0 && b.y0 * v.s + v.y < r.height;
    });
    setOffscreen(!visible);
  }
  function setView(next) {
    view.current = next;
    render();
    setZoomPct(Math.round(next.s * 100));
    checkOffscreen();
  }
  function zoomAt(factor, cx, cy) {
    const v = view.current;
    const s = Math.min(MAX_Z, Math.max(MIN_Z, v.s * factor));
    const k = s / v.s;
    setView({ s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
  }
  function zoomCenter(factor) {
    const r = wrapRef.current.getBoundingClientRect();
    zoomAt(factor, r.width / 2, r.height / 2);
  }
  function fitAll() {
    const ctx = canvasRef.current.getContext("2d");
    const list = shapes.current.filter((s) => s.type !== "eraser");
    const r = wrapRef.current.getBoundingClientRect();
    if (!list.length) return setView({ x: 0, y: 0, s: 1 });
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    list.forEach((s) => {
      const b = bounds(ctx, s);
      x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
    });
    const pad = 60;
    const s = Math.min(MAX_Z, Math.max(MIN_Z, Math.min((r.width - pad * 2) / (x1 - x0 || 1), (r.height - pad * 2) / (y1 - y0 || 1), 1)));
    setView({ s, x: (r.width - (x1 - x0) * s) / 2 - x0 * s, y: (r.height - (y1 - y0) * s) / 2 - y0 * s });
  }

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    function onWheel(e) {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        // pinch-zoom on trackpads reports ctrl+wheel
        zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      } else {
        const v = view.current;
        setView({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
      }
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    const down = (e) => {
      if (e.code !== "Space" || e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
      e.preventDefault();
      spaceRef.current = true;
      setSpaceDown(true);
    };
    const up = (e) => {
      if (e.code !== "Space") return;
      spaceRef.current = false;
      setSpaceDown(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = wrap.getBoundingClientRect();
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    render();
  }, [render]);

  useEffect(() => {
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [resize]);

  useEffect(render, [grid, render]);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_Q);
    const tq = window.matchMedia(TABLET_Q);
    const on = () => {
      setMobile(mq.matches);
      setTablet(tq.matches);
    };
    mq.addEventListener("change", on);
    tq.addEventListener("change", on);
    return () => {
      mq.removeEventListener("change", on);
      tq.removeEventListener("change", on);
    };
  }, []);

  // ---- autosave (survives page refresh) -------------------------------
  function persist() {
    if (!loaded.current) return;
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ shapes: shapes.current, board: boardRef.current, ...prefs.current })
      );
    } catch {
      // storage full or blocked (e.g. big images) - drawing still works, just not auto-restored
    }
  }

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (saved) {
        if (Array.isArray(saved.shapes)) {
          shapes.current = saved.shapes;
          hist.current = { stack: [JSON.stringify(saved.shapes)], i: 0 };
        }
        if (saved.board) setBoard(saved.board);
        if (typeof saved.grid === "boolean") setGrid(saved.grid);
        if (typeof saved.color === "string") setColor(saved.color);
        if (saved.sizes && typeof saved.sizes === "object") setSizes({ ...DEFAULT_SIZES, ...saved.sizes });
        render();
        bump((n) => n + 1);
      }
    } catch {}
    loaded.current = true;
  }, [render]);

  useEffect(persist, [board, grid, color, sizes]);

  // ---- history -------------------------------------------------------
  function snapshot() {
    const h = hist.current;
    h.stack = h.stack.slice(0, h.i + 1);
    h.stack.push(JSON.stringify(shapes.current));
    h.i = h.stack.length - 1;
    persist();
    bump((n) => n + 1);
    checkOffscreen();
  }
  function resetHistory(newShapes) {
    shapes.current = newShapes;
    hist.current = { stack: [JSON.stringify(newShapes)], i: 0 };
    sel.current = -1;
    persist();
    render();
    bump((n) => n + 1);
  }
  const goto = useCallback((i) => {
    const h = hist.current;
    if (i < 0 || i >= h.stack.length) return;
    h.i = i;
    shapes.current = JSON.parse(h.stack[i]);
    sel.current = -1;
    persist();
    render();
    bump((n) => n + 1);
  }, [render]);
  const undo = useCallback(() => goto(hist.current.i - 1), [goto]);
  const redo = useCallback(() => goto(hist.current.i + 1), [goto]);

  function deleteSelected() {
    if (sel.current < 0) return;
    shapes.current.splice(sel.current, 1);
    sel.current = -1;
    snapshot();
    render();
  }

  useEffect(() => {
    function onKey(e) {
      if (dlg || e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && sel.current >= 0) {
        e.preventDefault();
        deleteSelected();
      } else if (!mod && !e.altKey && !e.repeat && !list && e.key.length === 1) {
        const k = e.key.toLowerCase();
        if (TOOL_KEYS[k]) {
          choose(TOOL_KEYS[k]);
        } else if (k === "g") setGrid((g) => !g);
        else if (k === "f") toggleFullscreen();
        else if (k === "c") openPanelByKey("color", "c");
        else if (k === "i") openPanelByKey("image", "i");
        else if (k === "b") openPanelByKey("shapes", "b");
        else if (k === "w") deckRef.current && deckRef.current.click();
        else if (k === "s") openPanelByKey("save", "s");
        else return;
        e.preventDefault();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---- drawing -------------------------------------------------------
  const screenPos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  // pointer position in board (world) coordinates
  const pos = (e) => {
    const p = screenPos(e);
    const v = view.current;
    return { x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s };
  };

  function commit(shape) {
    shapes.current.push(shape);
    snapshot();
    render();
  }

  function commitText() {
    if (!textBox) return;
    const idx = editIdx.current;
    editIdx.current = -1;
    if (idx >= 0 && shapes.current[idx]) {
      // editing an existing text: update it in place (or remove it if emptied)
      if (textBox.value.trim()) shapes.current[idx].text = textBox.value;
      else shapes.current.splice(idx, 1);
      sel.current = -1;
      snapshot();
      render();
    } else if (textBox.value.trim()) {
      commit({ type: "text", color, size, x0: textBox.x, y0: textBox.y, text: textBox.value });
    }
    setTextBox(null);
  }

  function cancelText() {
    editIdx.current = -1;
    setTextBox(null);
    render();
  }

  function startEdit(i) {
    const s = shapes.current[i];
    editIdx.current = i;
    sel.current = -1;
    render();
    setTextBox({ x: s.x0, y: s.y0, value: s.text, color: s.color, size: s.size });
  }

  function onDoubleClick(e) {
    if (textBox) return;
    const { x, y } = pos(e);
    const i = pick(x, y);
    if (i >= 0 && shapes.current[i].type === "text") startEdit(i);
  }

  function handleAt(x, y) {
    const sh = shapes.current[sel.current];
    if (!sh || sh.type !== "image") return null;
    const tol = (HANDLE + 4) / view.current.s;
    return imageCorners(sh).find((c) => Math.abs(x - c.x) <= tol && Math.abs(y - c.y) <= tol) || null;
  }

  function onCloseBtn(x, y) {
    const sh = shapes.current[sel.current];
    if (!sh || sh.type !== "image") return false;
    const c = closeBtn(sh, 1 / view.current.s);
    return Math.hypot(x - c.x, y - c.y) <= c.r + 2 / view.current.s;
  }

  function pick(x, y) {
    const ctx = canvasRef.current.getContext("2d");
    for (let i = shapes.current.length - 1; i >= 0; i--) {
      const s = shapes.current[i];
      if (s.type === "eraser") continue;
      const b = bounds(ctx, s);
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return i;
    }
    return -1;
  }

  function pinchStart() {
    const [a, b] = [...touches.current.values()];
    const v = view.current;
    pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, v: { ...v } };
  }

  function onPointerDown(e) {
    if (e.pointerType === "touch") {
      const p = screenPos(e);
      touches.current.set(e.pointerId, p);
      if (touches.current.size === 2) {
        // second finger: abandon whatever the first finger started and switch to pinch / pan
        current.current = null;
        drag.current = null;
        panDrag.current = null;
        textPending.current = null;
        canvasRef.current.setPointerCapture(e.pointerId);
        pinchStart();
        render();
        return;
      }
      if (touches.current.size > 2) return;
    }
    const panning = tool === "hand" || spaceRef.current || (e.button === 1 && e.pointerType === "mouse");
    if (e.button !== 0 && e.pointerType === "mouse" && !panning) return;
    setPanel(null);
    if (panning) {
      e.preventDefault();
      canvasRef.current.setPointerCapture(e.pointerId);
      const p = screenPos(e);
      panDrag.current = { sx: p.x, sy: p.y, vx: view.current.x, vy: view.current.y };
      canvasRef.current.style.cursor = "grabbing";
      return;
    }
    const { x, y } = pos(e);
    if (tool === "text") {
      // Open the editor on pointer-up: the browser moves focus on mousedown,
      // which would immediately blur (and close) a textarea created here.
      // clicking an existing text with the text tool edits it
      const hit = pick(x, y);
      textPending.current = { x, y, idx: hit >= 0 && shapes.current[hit].type === "text" ? hit : -1 };
      return;
    }
    canvasRef.current.setPointerCapture(e.pointerId);
    if (tool === "select") {
      if (onCloseBtn(x, y)) {
        deleteSelected();
        return;
      }
      const hnd = handleAt(x, y);
      if (hnd) {
        drag.current = { mode: "resize", corner: hnd.id, moved: false };
        return;
      }
      sel.current = pick(x, y);
      drag.current = sel.current >= 0 ? { x, y, moved: false } : null;
      render();
      return;
    }
    if (tool === "pen" || tool === "eraser") {
      current.current = {
        type: tool,
        color: tool === "eraser" ? BG : color,
        size,
        points: [{ x, y }],
      };
    } else {
      current.current = { type: tool, color, size, x0: x, y0: y, x1: x, y1: y };
    }
    render();
  }

  function onPointerMove(e) {
    if (e.pointerType === "touch" && touches.current.has(e.pointerId)) {
      touches.current.set(e.pointerId, screenPos(e));
      if (pinch.current && touches.current.size >= 2) {
        const [a, b] = [...touches.current.values()];
        const g = pinch.current;
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        const s = Math.min(MAX_Z, Math.max(MIN_Z, g.v.s * (d / g.d)));
        const k = s / g.v.s;
        // keep the world point under the start midpoint under the current midpoint
        setView({ s, x: cx - (g.cx - g.v.x) * k, y: cy - (g.cy - g.v.y) * k });
        return;
      }
    }
    if (pinch.current) return;
    if (panDrag.current) {
      const p = screenPos(e), d = panDrag.current;
      setView({ ...view.current, x: d.vx + p.x - d.sx, y: d.vy + p.y - d.sy });
      return;
    }
    const { x, y } = pos(e);
    if (tool === "select" && !drag.current) {
      const hnd = handleAt(x, y);
      canvasRef.current.style.cursor = onCloseBtn(x, y) ? "pointer" : hnd ? (hnd.id === "nw" || hnd.id === "se" ? "nwse-resize" : "nesw-resize") : "";
    }
    if (drag.current?.mode === "resize") {
      resizeImage(shapes.current[sel.current], drag.current.corner, x, y);
      drag.current.moved = true;
      render();
      return;
    }
    if (tool === "select" && drag.current) {
      moveShape(shapes.current[sel.current], x - drag.current.x, y - drag.current.y);
      drag.current.x = x;
      drag.current.y = y;
      drag.current.moved = true;
      render();
      return;
    }
    const c = current.current;
    if (!c) return;
    if (c.points) c.points.push({ x, y });
    else {
      c.x1 = x;
      c.y1 = y;
    }
    render();
  }

  function onPointerUp(e) {
    if (e && e.pointerType === "touch") {
      touches.current.delete(e.pointerId);
      if (pinch.current) {
        // stay in "gesture" mode until every finger is lifted so the last finger doesn't start a stroke
        if (touches.current.size === 0) pinch.current = null;
        else if (touches.current.size >= 2) pinchStart();
        return;
      }
    }
    if (panDrag.current) {
      panDrag.current = null;
      canvasRef.current.style.cursor = "";
      return;
    }
    if (textPending.current) {
      const { x, y, idx } = textPending.current;
      textPending.current = null;
      if (textBox) commitText();
      else if (idx >= 0) startEdit(idx);
      else setTextBox({ x, y, value: "" });
      return;
    }
    if (drag.current) {
      if (drag.current.moved) snapshot();
      drag.current = null;
      return;
    }
    const c = current.current;
    if (!c) return;
    current.current = null;
    commit(c);
  }

  // ---- images --------------------------------------------------------
  function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return flash("Please choose an image file.");
    if (file.size > 3 * 1024 * 1024) return flash("Image is too large (max 3 MB).");
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result;
      if (deck) {
        // a PDF slideshow is open: the image goes onto the current slide, not the board
        setDeckImage({ id: Date.now(), src });
        return;
      }
      const img = getImage(src, render);
      const place = () => {
        const maxW = 420;
        const k = Math.min(1, maxW / img.naturalWidth);
        const w = img.naturalWidth * k, h = img.naturalHeight * k;
        const rect = wrapRef.current.getBoundingClientRect();
        const v = view.current;
        const cx = (rect.width / 2 - v.x) / v.s, cy = (rect.height / 2 - v.y) / v.s;
        shapes.current.push({ type: "image", src, x0: cx - w / 2, y0: cy - h / 2, w, h });
        sel.current = shapes.current.length - 1;
        setTool("select");
        snapshot();
        render();
      };
      img.complete && img.naturalWidth ? place() : img.addEventListener("load", place, { once: true });
    };
    reader.readAsDataURL(file);
    setPanel(null);
  }

  // ---- misc actions --------------------------------------------------
  function onDeckFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (/\.pptx?$/i.test(file.name)) {
      return flash("PowerPoint files can't be opened directly. In PowerPoint use File > Save as > PDF, then upload that PDF.");
    }
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return flash("Please choose a PDF file.");
    setPanel(null);
    setTool((t) => (["pen", "eraser", "highlighter"].includes(t) ? t : "pen"));
    setDeck(file);
  }

  function flash(msg) {
    setStatus(msg);
    setTimeout(() => setStatus(""), 3000);
  }

  async function clearAll() {
    if (!shapes.current.length || !(await ask({ message: "Clear the whole board?", okLabel: "Clear" }))) return;
    shapes.current = [];
    sel.current = -1;
    snapshot();
    render();
  }

  function downloadPng() {
    const prev = sel.current;
    sel.current = -1;
    // always export with the real (light theme) colours on a white page
    const prevTheme = themeRef.current;
    themeRef.current = "light";
    render();
    const src = canvasRef.current;
    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height;
    const octx = out.getContext("2d");
    octx.fillStyle = BG;
    octx.fillRect(0, 0, out.width, out.height);
    if (grid) {
      const dpr = window.devicePixelRatio || 1;
      const v = view.current, g = 28 * v.s;
      octx.fillStyle = "#c5cad6";
      if (g >= 6) {
        const ox = (((v.x + 19 * v.s) % g) + g) % g, oy = (((v.y + 19 * v.s) % g) + g) % g;
        for (let x = ox; x < out.width / dpr; x += g)
          for (let y = oy; y < out.height / dpr; y += g) octx.fillRect((x - 1) * dpr, (y - 1) * dpr, 2 * dpr, 2 * dpr);
      }
    }
    octx.drawImage(src, 0, 0);
    const a = document.createElement("a");
    a.download = "whiteboard.png";
    a.href = out.toDataURL("image/png");
    a.click();
    sel.current = prev;
    themeRef.current = prevTheme;
    render();
    setPanel(null);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  async function saveBoard(saveAs = false) {
    setPanel(null);
    if (textBox) commitText();
    try {
      let name = board?.name;
      if (!board || saveAs) {
        name = await ask({ message: "Board name:", input: true, defaultValue: board?.name || "Untitled board", okLabel: "Save" });
        if (!name || !name.trim()) return;
      }
      const saved = await store.saveBoard({ id: board && !saveAs ? board.id : undefined, name, shapes: shapes.current });
      setBoard({ id: saved.id, name: saved.name });
      flash(`Saved "${saved.name}"`);
    } catch (e) {
      flash(`Save failed: ${e.message}`);
    }
  }

  async function openList() {
    setPanel(null);
    try {
      setList(await store.listBoards());
    } catch (e) {
      flash(`Could not load boards: ${e.message}`);
    }
  }

  async function loadBoard(id) {
    try {
      const b = await store.getBoard(id);
      resetHistory(b.shapes);
      setBoard({ id: b.id, name: b.name });
      setList(null);
    } catch (e) {
      flash(`Load failed: ${e.message}`);
    }
  }

  async function deleteBoard(id, name) {
    if (!(await ask({ message: `Delete "${name}"?`, okLabel: "Delete" }))) return;
    try {
      await store.deleteBoard(id);
      setList((l) => l.filter((b) => b.id !== id));
      if (board?.id === id) setBoard(null);
    } catch (e) {
      flash(`Delete failed: ${e.message}`);
    }
  }

  async function newBoard() {
    setPanel(null);
    if (shapes.current.length && !(await ask({ message: "Start a new board? Unsaved changes will be lost.", okLabel: "New board" }))) return;
    resetHistory([]);
    setBoard(null);
  }

  // ---- sidebar -------------------------------------------------------
  function choose(t, e) {
    if (textBox) commitText();
    setTool(t);
    if (t !== "select") sel.current = -1;
    render();
    if (e && SIZE_TOOLS.includes(t)) {
      // selecting pen / eraser / text opens its own size slider
      const r = e.currentTarget.getBoundingClientRect();
      const top = Math.max(8, Math.min(r.top - 6, window.innerHeight - 120));
      setPanel((p) => (p?.id === "size" && tool === t ? null : { id: "size", top }));
    } else {
      setPanel(null);
    }
  }
  function openPanelByKey(id, key) {
    const el = document.querySelector(`.sb-btn[data-key="${key}"]`);
    if (el) openPanel(id, { currentTarget: el });
  }
  function openPanel(id, e) {
    const r = e.currentTarget.getBoundingClientRect();
    setPanel((p) => (p?.id === id ? null : { id, top: Math.max(8, Math.min(r.top - 6, window.innerHeight - 280)) }));
  }

  const Btn = ({ icon, title, active, onClick, disabled, children, k, label }) => (
    <button className={`sb-btn ${active ? "active" : ""}`} title={k ? `${title} (${k})` : title} aria-label={title} data-key={k ? k.toLowerCase() : undefined} onClick={onClick} disabled={disabled}>
      <Icon name={icon} />
      {label && <span className="sb-label">{label}</span>}
      {k && <span className="sb-key">{k}</span>}
      {children}
    </button>
  );

  const sizeSlider = (k) => {
    const [min, max, label] = SIZE_INFO[k];
    return (
      <label className="wb-size">
        <span className="wb-size-label">{label}</span>
        <input type="range" min={min} max={max} value={sizes[k]} onChange={(e) => setSizeFor(k, +e.target.value)} />
        <span className="wb-size-val">{sizes[k]}</span>
        {k !== "text" && (
          <i className="wb-size-dot" style={{ width: Math.min(sizes[k], 36), height: Math.min(sizes[k], 36), background: k === "eraser" ? "#fff" : color }} />
        )}
      </label>
    );
  };

  const h = hist.current;
  const shapeActive = SHAPE_TOOLS.includes(tool);

  return (
    <>
    <div className={`wb ${mobile ? "phone" : ""} ${tablet ? "tablet" : ""} ${!compact && sbWide ? "sb-wide" : ""} ${theme === "dark" ? "dark" : ""}`}>
      {!compact && (
      <nav className={`sb ${sbWide ? "wide" : ""}`}>
        <a className="sb-logo" href="https://www.microdegree.work" title="MicroDegree home" aria-label="MicroDegree home">
          <img className="sb-logo-sq" src="/img/whiteboard/logo192.png" alt="MicroDegree" />
          <img className="sb-logo-wide" src="/img/whiteboard/microdegree-logo.png" alt="MicroDegree" />
        </a>
        <Btn icon="select" title="Select / move (Delete removes)" k="V" label="Select" active={tool === "select"} onClick={() => choose("select")} />
        <Btn icon="hand" title="Pan board (or hold Space / middle mouse)" k={deck ? "M" : "H"} label="Pan" active={tool === "hand"} onClick={() => choose("hand")} />
        <Btn icon="grid" title="Toggle grid" k="G" label="Grid" active={grid} onClick={() => setGrid((g) => !g)} />
        <Btn icon="palette" title="Color & size" k="C" label="Colour & size" active={panel?.id === "color"} onClick={(e) => openPanel("color", e)}>
          <span className="sb-dot" style={{ background: color }} />
        </Btn>
        <Btn icon="pen" title="Pen" k="P" label="Pen" active={tool === "pen"} onClick={(e) => choose("pen", e)} />
        {deck && <Btn icon="highlighter" title="Highlighter (slideshow)" k="H" label="Highlighter" active={tool === "highlighter"} onClick={(e) => choose("highlighter", e)} />}
        <Btn icon="eraser" title="Eraser" k="E" label="Eraser" active={tool === "eraser"} onClick={(e) => choose("eraser", e)} />
        <Btn icon="shapes" title="Shapes" k="B" label="Shapes" active={shapeActive || panel?.id === "shapes"} onClick={(e) => openPanel("shapes", e)} />
        <Btn icon="text" title="Text" k="T" label="Text" active={tool === "text"} onClick={(e) => choose("text", e)} />
        <Btn icon="image" title="Image" k="I" label="Image" active={panel?.id === "image"} onClick={(e) => openPanel("image", e)} />
        <Btn icon="present" title="Present a PDF slideshow (export PowerPoint to PDF first)" k="W" label="Present PDF" onClick={() => deckRef.current.click()} />
        <Btn icon="fullscreen" title="Full screen" k="F" label="Full screen" onClick={toggleFullscreen} />
        <Btn icon="save" title="Save / Open / Export" k="S" label="Save / Open" active={panel?.id === "save"} onClick={(e) => openPanel("save", e)} />
        <div className="sb-spacer" />
        <Btn icon="undo" title="Undo (Ctrl+Z)" label="Undo" onClick={undo} disabled={h.i === 0} />
        <Btn icon="redo" title="Redo (Ctrl+Y)" label="Redo" onClick={redo} disabled={h.i >= h.stack.length - 1} />
        <Btn icon="trash" title="Clear board" onClick={clearAll} label="Clear board" />
      </nav>
      )}

      <button
        className="wb-theme"
        title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
      </button>

      {!compact && (
        <button
          className="sb-toggle"
          title={sbWide ? "Collapse tool bar" : "Expand tool bar"}
          aria-label={sbWide ? "Collapse tool bar" : "Expand tool bar"}
          aria-expanded={sbWide}
          onClick={() => { setPanel(null); setSbWide((v) => !v); }}
        >
          <Icon name={sbWide ? "prev" : "next"} size={14} />
        </button>
      )}

      {panel && (
        <div className={`sb-panel pn-${panel.id}`} style={{ top: panel.top }}>
          {panel.id === "color" && (
            <div className="pn-col">
              <div className="pn-row wrap">
                {COLORS.map((c) => (
                  <button key={c} className={`wb-swatch ${color === c ? "active" : ""}`} style={{ background: c }} aria-label={`Color ${c}`} onClick={() => setColor(c)} />
                ))}
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} title="Custom color" />
              </div>
              {compact && sizeSlider(sizeKey)}
            </div>
          )}
          {panel.id === "size" && sizeSlider(sizeKey)}
          {panel.id === "shapes" && (
            <div className="pn-col">
              <div className="pn-row wrap shapes-grid">
                {[["line", "Line"], ["rect", "Rectangle"], ["circle", "Circle"], ...SHAPES.map((s) => [s.id, s.label])].map(([t, label]) => (
                  <button
                    key={t}
                    className={`pn-btn ${tool === t ? "active" : ""}`}
                    title={KEY_OF_TOOL[t] ? `${label} (${KEY_OF_TOOL[t]})` : label}
                    aria-label={label}
                    onClick={() => {
                      if (textBox) commitText();
                      setTool(t);
                      sel.current = -1;
                      render();
                    }}
                  >
                    <Icon name={t} />
                    {KEY_OF_TOOL[t] && <span className="pn-key">{KEY_OF_TOOL[t]}</span>}
                  </button>
                ))}
              </div>
              {sizeSlider(SHAPE_TOOLS.includes(tool) ? tool : "line")}
            </div>
          )}
          {panel.id === "image" && (
            <div className="pn-col">
              <button className="pn-btn" title="Upload image" aria-label="Upload image" onClick={() => fileRef.current.click()}><Icon name="upload" /></button>
              <button className="pn-btn" title="Delete selected" aria-label="Delete selected" onClick={() => { deleteSelected(); setPanel(null); }}><Icon name="trash" /></button>
            </div>
          )}
          {panel.id === "more" && (
            <div className="pn-menu">
              <button onClick={() => { setGrid((g) => !g); setPanel(null); }}>{grid ? "Hide grid" : "Show grid"}</button>
              <button onClick={() => { fitAll(); setPanel(null); }}>Fit all content</button>
              <button onClick={() => { setPanel(null); deckRef.current.click(); }}>Present PDF slideshow…</button>
              <button onClick={() => { setPanel(null); clearAll(); }}>Clear board</button>
            </div>
          )}
          {panel.id === "save" && (
            <div className="pn-menu">
              <button onClick={() => saveBoard(false)}>Save board</button>
              <button onClick={() => saveBoard(true)}>Save as…</button>
              <button onClick={openList}>Open…</button>
              <button onClick={newBoard}>New board</button>
              <button onClick={downloadPng}>Download PNG</button>
              <button onClick={() => { setPanel(null); deckRef.current.click(); }}>Present PDF slideshow…</button>
            </div>
          )}
        </div>
      )}
      <section className="wb-sr">
        <h1>{SEO_H1}</h1>
        <p>{SEO_BODY}</p>
      </section>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      <input ref={deckRef} type="file" accept=".pdf,.ppt,.pptx,application/pdf" hidden onChange={onDeckFile} />

      {compact && !deck && (
        <>
          <a className="mb-logo" href="https://www.microdegree.work" title="MicroDegree home" aria-label="MicroDegree home"><img src="/img/whiteboard/logo192.png" alt="MicroDegree" /></a>
          <button className="mb-fab mb-tl" title="Menu" aria-label="Menu" onClick={(e) => openPanel("save", e)}><Icon name="menu" /></button>
          <button className="mb-fab mb-tr" title="Colour & size" aria-label="Colour & size" onClick={(e) => openPanel("color", e)}>
            <Icon name="palette" size={22} />
            <span className="sb-dot" style={{ background: color }} />
          </button>
          {offscreen && <button className="mb-scrollback" onClick={fitAll}>Scroll back to content</button>}
          <div className="mb-actions">
            <Btn icon="undo" title="Undo" onClick={undo} disabled={h.i === 0} />
            <Btn icon="redo" title="Redo" onClick={redo} disabled={h.i >= h.stack.length - 1} />
            <Btn icon="trash" title="Clear board" onClick={clearAll} />
          </div>
          <div className="mb-bar">
            <Btn icon="hand" title="Pan board" active={tool === "hand"} onClick={() => choose("hand")} />
            <Btn icon="select" title="Select / move" active={tool === "select"} onClick={() => choose("select")} />
            <Btn icon="pen" title="Pen" active={tool === "pen"} onClick={(e) => choose("pen", e)} />
            <Btn icon="eraser" title="Eraser" active={tool === "eraser"} onClick={(e) => choose("eraser", e)} />
            <Btn icon="rect" title="Shapes" active={(shapeActive && tool !== "arrow") || panel?.id === "shapes"} onClick={(e) => openPanel("shapes", e)} />
            <Btn icon="arrow" title="Arrow" active={tool === "arrow"} onClick={() => choose("arrow")} />
            {tablet && <Btn icon="line" title="Line" active={tool === "line"} onClick={() => choose("line")} />}
            <Btn icon="text" title="Text" active={tool === "text"} onClick={(e) => choose("text", e)} />
            <Btn icon="image" title="Image" active={panel?.id === "image"} onClick={(e) => openPanel("image", e)} />
            <Btn icon="more" title="More" active={panel?.id === "more"} onClick={(e) => openPanel("more", e)} />
          </div>
        </>
      )}

      <div className={`wb-canvas-wrap ${grid ? "grid-on" : ""}`} ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className={`wb-canvas tool-${spaceDown ? "hand" : tool}`}
          onDoubleClick={onDoubleClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        {textBox && (
          <textarea
            autoFocus
            className="wb-text"
            style={{
              left: textBox.x * view.current.s + view.current.x,
              top: textBox.y * view.current.s + view.current.y,
              color: theme === "dark" ? inkOnDark(textBox.color ?? color) : textBox.color ?? color,
              fontSize: fontPx({ size: textBox.size ?? size }) * view.current.s,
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
        {board && <div className="wb-title">{board.name}</div>}
        <div className="wb-zoom">
          <button title="Zoom out" aria-label="Zoom out" onClick={() => zoomCenter(1 / 1.25)}>−</button>
          <button className="pct" title="Reset to 100%" onClick={() => setView({ ...view.current, s: 1 })}>{zoomPct}%</button>
          <button title="Zoom in" aria-label="Zoom in" onClick={() => zoomCenter(1.25)}>+</button>
          <button title="Fit all content" aria-label="Fit all content" onClick={fitAll}><Icon name="fit" size={18} /></button>
        </div>
        {deck && (
          <Presenter
            file={deck}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            colors={COLORS}
            sizes={sizes}
            sizeInfo={SIZE_INFO}
            setSizeFor={setSizeFor}
            onDraw={() => setPanel(null)}
            onPickImage={() => fileRef.current && fileRef.current.click()}
            incomingImage={deckImage}
            onClose={() => { setDeck(null); setDeckImage(null); setTool((t) => (t === "highlighter" ? "pen" : t)); }}
          />
        )}
        <div className="wb-hint">Scroll to pan · Ctrl + scroll to zoom · Space + drag to pan · Press the letter on a tool to select it</div>
      </div>

      {status && <div className="wb-toast">{status}</div>}
      {dlg && (
        <div className="wb-modal wb-modal-top" onClick={() => closeDlg(dlg.input ? null : false)}>
          <div
            className="wb-dialog wb-confirm"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeDlg(dlg.input ? null : false);
              if (e.key === "Enter") closeDlg(dlg.input ? dlg.value : true);
            }}
          >
            <p className="wb-confirm-msg">{dlg.message}</p>
            {dlg.input && <input className="wb-confirm-input" autoFocus value={dlg.value} onChange={(e) => setDlg({ ...dlg, value: e.target.value })} onFocus={(e) => e.target.select()} />}
            <div className="wb-confirm-btns">
              <button className="wb-btn" onClick={() => closeDlg(dlg.input ? null : false)}>Cancel</button>
              <button className="wb-btn primary" autoFocus={!dlg.input} onClick={() => closeDlg(dlg.input ? dlg.value : true)}>{dlg.okLabel}</button>
            </div>
          </div>
        </div>
      )}
      {list && (
        <div className="wb-modal" onClick={() => setList(null)}>
          <div className="wb-dialog" onClick={(e) => e.stopPropagation()}>
            <h2>Saved boards</h2>
            {list.length === 0 && <p className="wb-empty">No saved boards yet.</p>}
            <ul>
              {list.map((b) => (
                <li key={b.id}>
                  <button className="wb-open" onClick={() => loadBoard(b.id)}>
                    <strong>{b.name}</strong>
                    <small>{new Date(b.updatedAt).toLocaleString()}</small>
                  </button>
                  <button className="pn-btn" onClick={() => deleteBoard(b.id, b.name)} title="Delete"><Icon name="trash" size={18} /></button>
                </li>
              ))}
            </ul>
            <button className="pn-menu-close" onClick={() => setList(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
