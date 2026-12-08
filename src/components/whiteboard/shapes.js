// Extra outline shapes, defined in a unit box (0..1) and scaled to the dragged rectangle.
// Polygons are point lists; the heart is a list of path commands.
const star = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.2 : 0.5;
    const a = ((-90 + 36 * i) * Math.PI) / 180;
    pts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
  }
  // stretch to fill the unit box
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return pts.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
})();

export const SHAPES = [
  { id: "triangle", label: "Triangle", pts: [[0.5, 0], [1, 1], [0, 1]] },
  { id: "rtriangle", label: "Right triangle", pts: [[0, 0], [1, 1], [0, 1]] },
  { id: "diamond", label: "Diamond", pts: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]] },
  { id: "parallelogram", label: "Parallelogram", pts: [[0.25, 0], [1, 0], [0.75, 1], [0, 1]] },
  { id: "trapezoid", label: "Trapezoid", pts: [[0.2, 0], [0.8, 0], [1, 1], [0, 1]] },
  { id: "pentagon", label: "Pentagon", pts: [[0.5, 0], [1, 0.38], [0.81, 1], [0.19, 1], [0, 0.38]] },
  { id: "hexagon", label: "Hexagon", pts: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]] },
  { id: "star", label: "Star", pts: star },
  { id: "arrow", label: "Arrow", pts: [[0, 0.3], [0.6, 0.3], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.7], [0, 0.7]] },
  {
    id: "cross",
    label: "Cross",
    pts: [[0.35, 0], [0.65, 0], [0.65, 0.35], [1, 0.35], [1, 0.65], [0.65, 0.65], [0.65, 1], [0.35, 1], [0.35, 0.65], [0, 0.65], [0, 0.35], [0.35, 0.35]],
  },
  {
    id: "heart",
    label: "Heart",
    cmds: [
      ["M", 0.5, 1],
      ["C", 0.1, 0.7, 0, 0.45, 0, 0.28],
      ["C", 0, 0.1, 0.15, 0, 0.28, 0],
      ["C", 0.4, 0, 0.47, 0.07, 0.5, 0.15],
      ["C", 0.53, 0.07, 0.6, 0, 0.72, 0],
      ["C", 0.85, 0, 1, 0.1, 1, 0.28],
      ["C", 1, 0.45, 0.9, 0.7, 0.5, 1],
    ],
  },
];

export const SHAPE_MAP = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

// Trace the shape's outline into the current canvas path.
export function tracePath(ctx, def, x, y, w, h) {
  ctx.beginPath();
  if (def.pts) {
    def.pts.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * w, y + py * h) : ctx.moveTo(x + px * w, y + py * h)));
  } else {
    def.cmds.forEach(([c, ...n]) => {
      const m = n.map((v, i) => (i % 2 ? y + v * h : x + v * w));
      c === "M" ? ctx.moveTo(...m) : ctx.bezierCurveTo(...m);
    });
  }
  ctx.closePath();
}

// SVG path / points strings for the sidebar icons (unit box).
export function iconData(def) {
  if (def.pts) return { points: def.pts.map((p) => p.join(",")).join(" ") };
  return { d: def.cmds.map(([c, ...n]) => c + n.join(" ")).join("") + "Z" };
}
