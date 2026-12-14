// Unified GYMAK icon set: one 24px grid, 1.8 stroke, round caps, optional orange duotone accent.
const P = {
  dumbbell: ["M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"],
  // Same drawings the app already uses elsewhere: the favourite star from the
  // exercise page and the home glyph from the bottom nav, on this grid.
  star: ["m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"],
  home: ["M3 9.5 12 3l9 6.5", "M5 10v10h14V10"],
  fork: ["M7 3v7a2 2 0 0 0 2 2v9M11 3v7M5 3v4M16 21V3c-2 1-3.500 4-3.500 8H16"],
  scale: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z", "M8.500 10a4.500 4.500 0 0 1 7 0M12 10l2-2"],
  ruler: ["M3 15 15 3l6 6L9 21 3 15Z", "m7.500 10.500 2 2M10.500 7.500l2 2M13.500 4.500l1.500 1.500"],
  trend: ["M3 17l6-6 4 4 8-9", "M15 6h6v6"],
  flame: ["M12 2c1 3.500-3 5-3 9a3.500 3.500 0 0 0 7 0c1.500 1.500 3 3.500 3 6a7 7 0 0 1-14 0c0-3 2-5 3-7 1-1.500 3-3.500 4-8Z"],
  bolt: ["m13 2-9 12h7l-1 8 10-12h-7l1-8Z"],
  drop: ["M12 3c3.500 4.500 6 7.500 6 10.500a6 6 0 0 1-12 0C6 10.500 8.500 7.500 12 3Z"],
  bell: ["M12 3a6 6 0 0 0-6 6v3.500l-1.500 3h15L18 12.500V9a6 6 0 0 0-6-6Z", "M9.500 19a2.500 2.500 0 0 0 5 0"],
  chevron: ["m9 18 6-6-6-6"],
  check: ["m5 12 5 5 9-10"],
  plus: ["M12 5v14M5 12h14"],
  target: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9Z", "M12 12h.01"],
};
export default function GxIcon({ name, size = 20, className = "", ...rest }) {
  return (
    <svg className={"gx-ic " + className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {(P[name] || P.bolt).map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
