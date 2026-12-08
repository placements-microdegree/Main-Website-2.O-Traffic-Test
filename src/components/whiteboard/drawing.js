// Drawing helpers shared by the whiteboard canvas and the PDF slideshow.
import { SHAPE_MAP, tracePath } from "./shapes";

const imgCache = new Map();

export const fontPx = (s) => s.size * 5 + 10;

// Shared image cache. `onLoad` fires once the image has loaded (also when another caller created it first).
export function getImage(src, onLoad) {
  let img = imgCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imgCache.set(src, img);
  }
  if (onLoad && !(img.complete && img.naturalWidth)) {
    img._cbs = img._cbs || new Set();
    if (!img._cbs.has(onLoad)) {
      img._cbs.add(onLoad);
      img.addEventListener("load", () => { img._cbs.delete(onLoad); onLoad(); }, { once: true });
    }
  }
  return img;
}

// Dark theme: ink that is (nearly) black would vanish on the dark canvas, so it is shown light instead.
// Only the display changes; the stored colour is untouched.
export function inkOnDark(c) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c || "");
  if (!m) return c;
  let h = m[1];
  if (h.length === 3) h = h.replace(/./g, (x) => x + x);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.2 ? "#f3f4f6" : c;
}

export function drawShape(ctx, s, onImgLoad, mapColor) {
  const col = mapColor ? mapColor(s.color) : s.color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = s.size;
  // the eraser removes ink instead of painting white, so the grid underneath survives
  ctx.globalCompositeOperation = s.type === "eraser" ? "destination-out" : "source-over";
  switch (s.type) {
    case "pen":
    case "eraser": {
      const p = s.points;
      if (p.length === 1) {
        ctx.beginPath();
        ctx.arc(p[0].x, p[0].y, s.size / 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      for (let i = 1; i < p.length - 1; i++) {
        ctx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
      }
      ctx.lineTo(p[p.length - 1].x, p[p.length - 1].y);
      ctx.stroke();
      break;
    }
    case "line":
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.lineTo(s.x1, s.y1);
      ctx.stroke();
      break;
    case "rect":
      ctx.strokeRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
      break;
    case "circle":
      ctx.beginPath();
      ctx.ellipse((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, Math.abs(s.x1 - s.x0) / 2, Math.abs(s.y1 - s.y0) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case "text":
      ctx.font = `${fontPx(s)}px system-ui, sans-serif`;
      ctx.textBaseline = "top";
      s.text.split("\n").forEach((line, i) => ctx.fillText(line, s.x0, s.y0 + i * fontPx(s) * 1.2));
      break;
    case "image": {
      const img = getImage(s.src, onImgLoad);
      if (img.complete && img.naturalWidth) ctx.drawImage(img, s.x0, s.y0, s.w, s.h);
      break;
    }
    default:
      if (SHAPE_MAP[s.type]) {
        tracePath(ctx, SHAPE_MAP[s.type], Math.min(s.x0, s.x1), Math.min(s.y0, s.y1), Math.abs(s.x1 - s.x0), Math.abs(s.y1 - s.y0));
        ctx.stroke();
      }
  }
  ctx.globalCompositeOperation = "source-over";
}

export function bounds(ctx, s) {
  const pad = (s.size || 0) / 2 + 4;
  if (s.points) {
    const xs = s.points.map((p) => p.x), ys = s.points.map((p) => p.y);
    return { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
  }
  if (s.type === "text") {
    ctx.font = `${fontPx(s)}px system-ui, sans-serif`;
    const lines = s.text.split("\n");
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
    return { x0: s.x0 - 4, y0: s.y0 - 4, x1: s.x0 + w + 4, y1: s.y0 + lines.length * fontPx(s) * 1.2 + 4 };
  }
  if (s.type === "image") return { x0: s.x0, y0: s.y0, x1: s.x0 + s.w, y1: s.y0 + s.h };
  return { x0: Math.min(s.x0, s.x1) - pad, y0: Math.min(s.y0, s.y1) - pad, x1: Math.max(s.x0, s.x1) + pad, y1: Math.max(s.y0, s.y1) + pad };
}

export const HANDLE = 6; // half-size of a resize handle, in px

export function imageCorners(s) {
  return [
    { id: "nw", x: s.x0, y: s.y0 },
    { id: "ne", x: s.x0 + s.w, y: s.y0 },
    { id: "sw", x: s.x0, y: s.y0 + s.h },
    { id: "se", x: s.x0 + s.w, y: s.y0 + s.h },
  ];
}

// position of the red close button for a selected image (k = 1 / zoom)
export function closeBtn(s, k) {
  return { x: s.x0 + s.w, y: s.y0 - 18 * k, r: 10 * k };
}

export function moveShape(s, dx, dy) {
  if (s.points) s.points = s.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  else {
    s.x0 += dx;
    s.y0 += dy;
    if (s.x1 !== undefined) {
      s.x1 += dx;
      s.y1 += dy;
    }
  }
}


// keep the opposite corner fixed and the aspect ratio unchanged
export function resizeImage(s, corner, x, y) {
  const right = corner === "ne" || corner === "se";
  const bottom = corner === "sw" || corner === "se";
  const ax = right ? s.x0 : s.x0 + s.w;
  const ay = bottom ? s.y0 : s.y0 + s.h;
  const ratio = s.h / s.w;
  const w = Math.max(24, Math.abs(x - ax));
  const h = w * ratio;
  s.x0 = right ? ax : ax - w;
  s.y0 = bottom ? ay : ay - h;
  s.w = w;
  s.h = h;
}
