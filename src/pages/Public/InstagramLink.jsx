// The app's Instagram account. One place for the URL so a rename is one edit.
export const INSTAGRAM_URL = "https://instagram.com/gymak_app";

export function InstagramIcon({ size = 20 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
  </svg>;
}

// A follow link that always opens in a new tab and never sends the visitor away
// from the page they are reading.
export default function InstagramLink({ en, withText = false, arrow = false, className = "" }) {
  return <a className={"pub-ig " + className} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer"
    aria-label={en ? "GYMAK on Instagram" : "جيمك على انستجرام"}>
    <InstagramIcon />
    {withText && <span>{en ? "Follow us on Instagram" : "تابعنا على انستجرام"}</span>}
    {arrow && <span aria-hidden="true">←</span>}
  </a>;
}
