/* Stylised body figure with the trained muscle lit in brand orange.
   Vector only: no stock photos, no faces, scales to any card size.
   Groups: chest | back | shoulders | arms | legs | core */
import "./ui.css";

const ARM_L = "M41 39c-7 3-10 11-11 21l-2 22c-1 8 2 13 6 13s6-4 6-10l2-23c1-10 3-18 5-22Z";
const ARM_R = "M79 39c7 3 10 11 11 21l2 22c1 8-2 13-6 13s-6-4-6-10l-2-23c-1-10-3-18-5-22Z";
const LEG_L = "M44 100l-1 24c-1 14 1 26 4 28h8c3-2 4-12 4-24v-28Z";
const LEG_R = "M76 100l1 24c1 14-1 26-4 28h-8c-3-2-4-12-4-24v-28Z";
const TORSO = "M60 30c-10 0-16 3-19 9l-4 19c-2 10 0 22 4 32l3 10h32l3-10c4-10 6-22 4-32l-4-19c-3-6-9-9-19-9Z";

const MUSCLE = {
  chest: (
    <>
      <path d="M46 44c4-2 9-3 13-2v13c-4 2-9 1-13-1-3-2-4-6-3-8 1-2 2-2 3-2Z" />
      <path d="M74 44c-4-2-9-3-13-2v13c4 2 9 1 13-1 3-2 4-6 3-8-1-2-2-2-3-2Z" />
    </>
  ),
  back: (
    <>
      <path d="M42 40c6-3 12-4 18-4v42c-6 0-12-4-15-10l-5-18c-1-4 0-8 2-10Z" />
      <path d="M78 40c-6-3-12-4-18-4v42c6 0 12-4 15-10l5-18c1-4 0-8-2-10Z" />
      <path d="M52 84h16v8H52z" opacity=".7" />
    </>
  ),
  shoulders: (
    <>
      <path d="M41 39c-6 2-9 7-10 12l-1 5c5 2 10 1 13-2l3-4c1-5-1-9-5-11Z" />
      <path d="M79 39c6 2 9 7 10 12l1 5c-5 2-10 1-13-2l-3-4c-1-5 1-9 5-11Z" />
    </>
  ),
  arms: (
    <>
      <path d="M37 60c-2 4-3 9-3 13l-1 12c0 3 1 5 3 5s3-2 3-5l1-12c0-5 1-9 2-12Z" />
      <path d="M83 60c2 4 3 9 3 13l1 12c0 3-1 5-3 5s-3-2-3-5l-1-12c0-5-1-9-2-12Z" />
    </>
  ),
  legs: (
    <>
      <path d="M45 102l-1 22c0 9 1 16 3 18l6-1c1-4 1-11 1-18v-21Z" />
      <path d="M75 102l1 22c0 9-1 16-3 18l-6-1c-1-4-1-11-1-18v-21Z" />
    </>
  ),
  core: (
    <>
      <path d="M52 62h7v8h-7zM61 62h7v8h-7zM52 72h7v8h-7zM61 72h7v8h-7zM52 82h7v6h-7zM61 82h7v6h-7z" />
    </>
  ),
};

export default function MuscleFigure({ group = "chest", size = 96, className = "" }) {
  const id = `mf-${group}`;
  return (
    <svg viewBox="0 0 120 160" width={size} height={size * (160 / 120)} className={className}
      role="img" aria-label={group} focusable="false">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--text-dim)" stopOpacity=".55" />
          <stop offset="100%" stopColor="var(--text-dim)" stopOpacity=".28" />
        </linearGradient>
        <linearGradient id={`${id}-hot`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent-solid)" />
          <stop offset="100%" stopColor="var(--fire-2)" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <circle cx="60" cy="16" r="9" fill={`url(#${id}-body)`} />
      <path d="M54 24h12v8H54z" fill={`url(#${id}-body)`} />
      <path d={TORSO} fill={`url(#${id}-body)`} />
      <path d={ARM_L} fill={`url(#${id}-body)`} />
      <path d={ARM_R} fill={`url(#${id}-body)`} />
      <path d={LEG_L} fill={`url(#${id}-body)`} />
      <path d={LEG_R} fill={`url(#${id}-body)`} />
      <g fill={`url(#${id}-hot)`} filter={`url(#${id}-glow)`}>{MUSCLE[group] || MUSCLE.chest}</g>
    </svg>
  );
}
