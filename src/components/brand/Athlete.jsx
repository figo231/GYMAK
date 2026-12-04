import { useId } from "react";

// Original generated athlete figure (SVG only, no photo or stock art).
// Anatomy-driven: every muscle group is its own shaded shape, so a hero can
// show the view and the muscles that match the exercise (back day = rear view
// with the back lit, chest day = front view with the chest lit, ...).
// No face: the head is always in shadow or seen from behind.
//
//   <Athlete view="back" pose="spread" focus="back" />
//   <Athlete view="front" pose="front-biceps" focus="chest" />
let defaults = { view: "back", pose: "spread", focus: "back" };
export function setAthleteDefaults(o) { defaults = { ...defaults, ...o }; }

const FOCUS = {
  back: ["trap", "mid", "lat", "teres", "erector", "rdelt"],
  chest: ["pec", "delt", "serr"],
  legs: ["glute", "ham", "calf", "quad", "shin"],
  shoulders: ["delt", "rdelt", "trap"],
  arms: ["tri", "bi", "fore"],
  core: ["abs", "obl"],
};

const LIMB = new Set(["tri", "fore", "fist", "ham", "calf", "quad", "shin", "bi"]);
function capD(a, b, r1, r2) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const f = (n) => +n.toFixed(2);
  const poly = `M${f(a[0] + nx * r1)} ${f(a[1] + ny * r1)}L${f(b[0] + nx * r2)} ${f(b[1] + ny * r2)}L${f(b[0] - nx * r2)} ${f(b[1] - ny * r2)}L${f(a[0] - nx * r1)} ${f(a[1] - ny * r1)}Z`;
  const circ = (c, r) => `M${f(c[0] - r)} ${f(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  return poly + circ(a, r1) + circ(b, r2);
}
const ellD = (cx, cy, rx, ry, rot = 0) => {
  const t = (rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), f = (n) => +n.toFixed(2);
  const p = (x, y) => `${f(cx + x * c - y * s)} ${f(cy + x * s + y * c)}`;
  return `M${p(-rx, 0)}A${rx} ${ry} ${rot} 1 1 ${p(rx, 0)}A${rx} ${ry} ${rot} 1 1 ${p(-rx, 0)}Z`;
};

// ---- parts: [id, d, highlight [cx,cy,rx,ry]] for the RIGHT half (x >= 120). Mirrored for the left.
const BACK_CORE = [
  ["trap", "M120 54C132 56 146 66 161 82C152 98 137 114 120 136Z", [138, 80, 10, 12]],
  ["mid", ellD(141, 108, 14, 10, 28), [140, 104, 7, 5]],
  ["lat", "M123 142C141 132 157 114 161 102C171 126 163 154 146 178C137 184 128 184 122 180Z", [152, 130, 8, 16]],
  ["teres", ellD(157, 111, 8, 5.5, -20), [157, 109, 4, 3]],
  ["erector", "M122 132C129 142 132 162 130 188L121 188L121 132Z", [126, 158, 3, 20]],
  ["obl", "M146 176C150 184 150 192 146 200L132 200L131 188C140 186 144 182 146 176Z", [140, 190, 4, 6]],
  ["glute", "M121 188C136 183 152 190 154 208C153 224 138 230 121 226Z", [140, 206, 9, 11]],
];
const BACK_ARM_CORE = [["rdelt", ellD(167, 95, 13, 15, 10), [166, 90, 6, 7]]];
function backLegs() {
  return [
    ["ham", capD([136, 214], [139, 254], 17, 11), [136, 232, 6, 16]],
    ["calf", capD([139, 258], [137, 294], 11, 6.5), [138, 270, 5, 10]],
  ];
}
function backArms(pose) {
  if (pose === "biceps") return [
    ["tri", capD([168, 96], [204, 98], 11, 9), [186, 96, 11, 5]],
    ["fore", capD([204, 98], [208, 62], 8.5, 7), [206, 80, 4, 12]],
    ["fist", ellD(208, 56, 8, 9), null],
  ];
  if (pose === "hang") return [
    ["tri", capD([167, 94], [188, 54], 11, 9), [177, 74, 5, 14]],
    ["fore", capD([188, 54], [182, 20], 8.5, 6.5), [185, 36, 4, 12]],
    ["fist", ellD(181, 15, 8, 7), null],
  ];
  return [
    ["tri", capD([168, 98], [196, 128], 11.5, 9), [182, 112, 6, 14]],
    ["fore", capD([196, 128], [172, 174], 9, 6.5), [186, 150, 4, 14]],
    ["fist", ellD(170, 178, 7.5, 7), null],
  ];
}

const FRONT_CORE = [
  ["pec", "M121 84C134 80 152 84 162 96C162 112 148 122 121 122Z", [140, 98, 12, 8]],
  ["serr", "M154 124C158 132 156 142 150 148L144 140C148 136 150 130 154 124Z", [152, 136, 3, 6]],
  ["abs", "M121 124L146 124C147 150 145 172 140 190L121 190Z", [133, 150, 6, 22]],
  ["obl", "M148 126C156 142 156 168 148 192L142 190C146 170 148 148 148 126Z", [150, 160, 3, 18]],
];
const FRONT_ARM_CORE = [["delt", ellD(167, 95, 14, 16, 10), [165, 90, 7, 8]]];
function frontLegs() {
  return [
    ["quad", capD([136, 202], [141, 248], 19, 12), [138, 226, 8, 20]],
    ["shin", capD([141, 252], [138, 294], 11.5, 6.5), [140, 270, 4, 12]],
  ];
}
function frontArms() {
  return [
    ["bi", capD([168, 98], [204, 98], 12, 9.5), [186, 94, 12, 5]],
    ["fore", capD([204, 98], [208, 62], 9, 7.5), [206, 80, 4, 12]],
    ["fist", ellD(208, 56, 8.5, 9), null],
  ];
}

function figure(view, pose) {
  if (view === "front") return { core: FRONT_CORE, arms: [...FRONT_ARM_CORE, ...frontArms()], legs: frontLegs(), bar: null };
  const bar = pose === "hang" ? { x: 40, y: 12, w: 160, h: 7 } : null;
  const legs = pose === "hang" ? [
    ["ham", capD([134, 214], [140, 250], 16, 11), [136, 230, 6, 16]],
    ["calf", capD([140, 254], [144, 288], 10.5, 6.5), [142, 268, 5, 10]],
  ] : backLegs();
  return { core: BACK_CORE, arms: [...BACK_ARM_CORE, ...backArms(pose)], legs, bar };
}

export default function Athlete({ className = "", view, pose, focus }) {
  const id = useId().replace(/:/g, "");
  const v = view || defaults.view, p = pose || defaults.pose, fk = focus || defaults.focus;
  const lit = new Set(FOCUS[fk] || []);
  const fig = figure(v, p);
  const parts = [...fig.legs, ...fig.arms, ...fig.core];
  const torsoD = "M120 56C140 62 160 82 164 106C165 140 152 172 146 192L146 204L94 204L94 192C88 172 75 140 76 106C80 82 100 62 120 56Z";
  const base = (
    <g>
      <path d={torsoD} />
      {parts.map(([k, d]) => <path key={k + d.length} d={d} />)}
    </g>
  );
  const half = (
    <g>
      {parts.map(([k, d, hl]) => {
        const on = lit.has(k);
        return (
          <g key={k + d.length}>
            <path d={d} fill={`url(#${on ? "L" : "D"}${id})`} stroke={LIMB.has(k) ? "none" : "rgba(0,0,0,.5)"} strokeWidth="1" strokeLinejoin="round" />
            {hl && <ellipse cx={hl[0]} cy={hl[1]} rx={hl[2]} ry={hl[3]} fill={`url(#${on ? "S" : "T"}${id})`} />}
          </g>
        );
      })}
    </g>
  );
  const mirror = "translate(240 0) scale(-1 1)";
  return (
    <svg className={"gx-athlete " + className} viewBox="0 0 240 310" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={"L" + id} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#E9A06A" /><stop offset=".35" stopColor="#B4673A" /><stop offset="1" stopColor="#4A2412" />
        </linearGradient>
        <linearGradient id={"D" + id} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#6C727D" /><stop offset=".4" stopColor="#434851" /><stop offset="1" stopColor="#1C1E23" />
        </linearGradient>
        <radialGradient id={"S" + id}><stop offset="0" stopColor="#FFE2C4" stopOpacity=".55" /><stop offset="1" stopColor="#FFE2C4" stopOpacity="0" /></radialGradient>
        <radialGradient id={"T" + id}><stop offset="0" stopColor="#FFFFFF" stopOpacity=".28" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient>
        <radialGradient id={"H" + id} cx=".5" cy=".4" r=".6"><stop offset="0" stopColor="#4B4F58" /><stop offset=".7" stopColor="#1E2025" /><stop offset="1" stopColor="#0C0D10" /></radialGradient>
        <linearGradient id={"V" + id} x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stopColor="#0C0D10" stopOpacity="0" /><stop offset=".95" stopColor="#0C0D10" stopOpacity="1" /></linearGradient>
        <filter id={"B" + id} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={"C" + id} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".6" /></filter>
      </defs>
      {/* rim light behind the body */}
      <g fill="#FF7A2B" opacity=".9" transform="translate(-3 0)" filter={`url(#B${id})`}>{base}<g transform={mirror}>{base}</g></g>
      <g fill="#FF8A3D" transform="translate(-1.300 0)">{base}<g transform={mirror}>{base}</g></g>
      {/* body: dark base, then shaded muscle groups */}
      <g fill={v === "front" ? "#3A3E46" : "#2A2D33"}><path d={torsoD} /></g>
      <g filter={`url(#C${id})`}>
        <g>{half}</g>
        <g transform={mirror}>{half}</g>
      </g>
      {/* spine groove (back) or linea alba (front) */}
      <path d={v === "back" ? "M120 62V190" : "M120 124V190"} stroke="rgba(0,0,0,.55)" strokeWidth="1.600" strokeLinecap="round" />
      {v === "front" && [138, 152, 166].map((y) => <path key={y} d={`M121 ${y}H146M119 ${y}H94`} stroke="rgba(0,0,0,.5)" strokeWidth="1.200" />)}
      {/* head: featureless, in shadow, no face. neck */}
      <path d="M110 48h20l4 14c-8 4-20 4-28 0z" fill="#2B2E34" />
      <ellipse cx="120" cy="36" rx="14.500" ry="17.500" fill={`url(#H${id})`} stroke="rgba(255,138,61,.55)" strokeWidth="1" />
      {fig.bar && <><rect x={fig.bar.x} y={fig.bar.y} width={fig.bar.w} height={fig.bar.h} rx="3.500" fill="#B9BEC6" /><rect x={fig.bar.x} y={fig.bar.y} width={fig.bar.w} height="2.400" rx="1.200" fill="#fff" opacity=".5" /></>}
      <rect width="240" height="310" fill={`url(#V${id})`} />
    </svg>
  );
}
