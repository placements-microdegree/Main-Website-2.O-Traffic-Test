import { SHAPE_MAP, iconData } from "./shapes";

// Simple 24x24 stroke icons used by the sidebar.
const P = {
  select: <path d="M5 3l14 7.5-6.2 1.9L10.4 19z" fill="currentColor" stroke="none" />,
  grid: (
    <g fill="currentColor" stroke="none">
      {[5, 12, 19].flatMap((x) => [5, 12, 19].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" />))}
    </g>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.5-2-.6-1.2.1-2.5 1.5-2.5H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" fill="currentColor" stroke="none" />
      <g fill="#eceff1" stroke="none">
        <circle cx="7.5" cy="11" r="1.5" /><circle cx="10" cy="7" r="1.5" /><circle cx="14.5" cy="7" r="1.5" />
      </g>
    </>
  ),
  pen: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  eraser: <path d="M14 4l6 6-9 9H6l-3-3zM8 10l6 6" fill="currentColor" fillOpacity=".85" />,
  shapes: (
    <g fill="currentColor" stroke="none">
      <path d="M8 3l5 8H3z" /><circle cx="17" cy="17" r="4" /><rect x="3" y="14" width="7" height="7" rx="1.2" />
    </g>
  ),
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" fill="currentColor" stroke="none" />
      <path d="M5 18l5-6 3 4 2-2 4 4z" fill="#eceff1" stroke="none" />
      <circle cx="16" cy="9" r="1.8" fill="#eceff1" stroke="none" />
    </>
  ),
  fullscreen: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  save: <path d="M12 4v11M7 11l5 5 5-5M4 20h16" />,
  undo: <path d="M9 7H4V2M4 7a9 9 0 1 1-1 8" />,
  redo: <path d="M15 7h5V2M20 7a9 9 0 1 0 1 8" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  line: <path d="M5 19L19 5" />,
  rect: <rect x="4" y="6" width="16" height="12" rx="1" />,
  circle: <circle cx="12" cy="12" r="8" />,
  hand: <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V12M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.7-2.3L4.5 14.5a1.6 1.6 0 0 1 2.4-2.1L8 13.5" />,
  fit: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 12h6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  more: (
    <g fill="currentColor" stroke="none">
      <circle cx="12" cy="5" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="12" cy="19" r="1.9" />
    </g>
  ),
  folder: <path d="M3 6h6l2 2h10v11H3z" />,
  present: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M12 16v4M8 20h8M10 8.5v3l3-1.5z" fill="currentColor" />
    </>
  ),
  highlighter: <path d="M4 20h6M14 4l6 6-8 8-3 1-3-3 1-3zM11 7l6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor" />,
  prev: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
};

function shapeIcon(name) {
  const def = SHAPE_MAP[name];
  if (!def) return null;
  const { points, d } = iconData(def);
  return (
    <g transform="translate(4 4) scale(16)">
      {points ? <polygon points={points} vectorEffect="non-scaling-stroke" /> : <path d={d} vectorEffect="non-scaling-stroke" />}
    </g>
  );
}

export default function Icon({ name, size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name] || shapeIcon(name)}
    </svg>
  );
}
