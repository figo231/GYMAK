/* Design system v2 - one line-icon set (24x24, stroke, currentColor). */
const P = {
  home: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6.5 9.5V19a1 1 0 0 0 1 1H10v-5h4v5h2.5a1 1 0 0 0 1-1V9.5" /></>,
  chart: <><path d="M4 19h16" /><path d="M7 19v-6M12 19V6M17 19v-9" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 5.5H5.5a2.5 2.5 0 0 0 0 5H8M16 5.5h2.5a2.5 2.5 0 0 1 0 5H16" /><path d="M12 13v3M9 20h6" /></>,
  dumbbell: <><path d="M6.5 8.5v7M3.5 10.5v3M17.5 8.5v7M20.5 10.5v3M6.5 12h11" /></>,
  food: <><path d="M6 3v8a2 2 0 0 0 4 0V3M8 11v10" /><path d="M16 3c-1.7 1-2.5 2.6-2.5 4.5S14.3 11 16 11v10" /></>,
  scale: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 9.5A4.5 4.5 0 0 1 12 8a4.5 4.5 0 0 1 3.5 1.5" /><path d="M12 12v2.5" /></>,
  chat: <><path d="M20 12a7.5 7.5 0 0 1-11 6.7L4.5 20l1.3-4A7.5 7.5 0 1 1 20 12Z" /></>,
  water: <><path d="M12 3.5s6 6.2 6 10a6 6 0 0 1-12 0c0-3.8 6-10 6-10Z" /></>,
  flame: <><path d="M12 3.5c3 3.5 5 5.6 5 9a5 5 0 0 1-10 0c0-1.6.6-2.8 1.5-4 .6 1.2 1.3 1.8 2 1.8 1.2 0 1.6-1.4 1.5-6.8Z" /></>,
  bell: <><path d="M18 15.5V11a6 6 0 1 0-12 0v4.5L4.5 18h15L18 15.5Z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
  chevron: <><path d="M14.5 6.5 9 12l5.5 5.5" /></>,
  play: <><path d="M8 5.5v13l11-6.5-11-6.5Z" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  check: <><path d="m5 12.5 4.5 4.5L19 7" /></>,
  close: <><path d="M6 6l12 12M18 6 6 18" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  camera: <><rect x="3.5" y="7" width="17" height="13" rx="3.5" /><circle cx="12" cy="13.5" r="3.5" /><path d="M9 7l1-2h4l1 2" /></>,
  spark: <><path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.2 10.2 12.6 4.5 10.8 10.2 9 12 3.5Z" /></>,
};
export default function Icon({ name, size = 22, stroke = 1.8, className = "", ...rest }) {
  const path = P[name];
  if (!path) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true" focusable="false" {...rest}>
      {path}
    </svg>
  );
}
