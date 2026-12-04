import { useId } from "react";

// GYMAK hexagon-G mark, drawn in SVG so it can be animated (stroke draw-in) and
// scaled without any image file.
export default function GymakMark({ size = 96, animate = false, className = "" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={"gx-mark " + (animate ? "gx-mark-anim " : "") + className} width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="GYMAK">
      <defs>
        <linearGradient id={"mg" + id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB067" />
          <stop offset=".45" stopColor="#FF7A2B" />
          <stop offset="1" stopColor="#E04A12" />
        </linearGradient>
      </defs>
      <polygon className="gx-mark-hex" points="50,6 88,28 88,72 50,94 12,72 12,28" fill="rgba(255,106,26,.07)" stroke="rgba(255,138,61,.35)" strokeWidth="1.5" />
      <path className="gx-mark-g" pathLength="100" d="M50 19 L24.6 33.5 L24.6 66.5 L50 81 L75.4 66.5 L75.4 50 L54 50" fill="none" stroke={`url(#mg${id})`} strokeWidth="11" strokeLinejoin="miter" strokeLinecap="butt" />
    </svg>
  );
}
