import { useId } from "react";

// Original vector athlete (front view, overhead barbell). Built from simple
// geometric limbs: no photo or stock art. Right half is drawn once and mirrored.
export default function Athlete({ className = "" }) {
  const id = useId().replace(/:/g, "");
  const half = (
    <g>
      {/* torso: shoulder line to waist, V-taper */}
      <path d="M120 84 C142 84 166 88 176 104 C176 130 160 150 146 176 L142 206 L120 206 Z" />
      {/* shoulder cap */}
      <circle cx="177" cy="104" r="15" />
      {/* upper arm, forearm: up to the bar */}
      <path d="M180 100 L198 62" fill="none" stroke="currentColor" strokeWidth="21" strokeLinecap="round" />
      <path d="M198 62 L192 30" fill="none" stroke="currentColor" strokeWidth="15" strokeLinecap="round" />
      {/* hip, thigh, shin */}
      <path d="M142 200 L160 246" fill="none" stroke="currentColor" strokeWidth="34" strokeLinecap="round" />
      <path d="M160 246 L152 292" fill="none" stroke="currentColor" strokeWidth="22" strokeLinecap="round" />
      <path d="M140 296 L170 296" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
      {/* plates */}
      <rect x="212" y="4" width="11" height="60" rx="4" />
      <rect x="226" y="12" width="9" height="44" rx="3.5" />
    </g>
  );
  return (
    <svg className={"gx-athlete " + className} viewBox="0 0 240 304" role="img" aria-label="" aria-hidden="true">
      <defs>
        <linearGradient id={"ab" + id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#555A64" />
          <stop offset=".55" stopColor="#1C1E23" />
          <stop offset="1" stopColor="#0E0F12" />
        </linearGradient>
        <linearGradient id={"ar" + id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FF6A1A" stopOpacity="0" />
          <stop offset="1" stopColor="#FF8A3D" stopOpacity=".95" />
        </linearGradient>
      </defs>
      {/* bar */}
      <rect x="6" y="26" width="228" height="8" rx="4" fill="#C9CDD3" />
      <g color={`url(#ab${id})`} fill={`url(#ab${id})`}>
        <g className="gx-ath-r" style={{ color: "#3A3E46" }} fill="#3A3E46">{half}</g>
        <g transform="translate(240 0) scale(-1 1)" className="gx-ath-l" style={{ color: "#3A3E46" }} fill="#3A3E46">{half}</g>
        {/* neck + head */}
        <rect x="110" y="70" width="20" height="22" rx="6" fill="#3A3E46" />
        <circle cx="120" cy="56" r="17" fill="#3A3E46" />
        {/* trapezius bridge */}
        <path d="M104 86 C112 78 128 78 136 86 L136 96 L104 96 Z" fill="#3A3E46" />
      </g>
      {/* orange rim light on the right edge */}
      <g className="gx-ath-rim" fill="none" stroke={`url(#ar${id})`} strokeLinecap="round" strokeLinejoin="round">
        <path d="M120 41 A17 17 0 0 1 134 64" strokeWidth="3" />
        <path d="M186 114 C186 134 172 150 158 178" strokeWidth="3" />
        <path d="M208 66 L202 34" strokeWidth="3" />
        <path d="M176 232 L168 292" strokeWidth="3" />
        <rect x="212" y="4" width="11" height="60" rx="4" strokeWidth="2" />
      </g>
    </svg>
  );
}
