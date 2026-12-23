// Public contact + social links. The values live in public/site-links.js
// (loaded by index.html and landing.html) so the static landing page and the
// React promo pages read the same single source. Nothing is hard-coded here.
const links = (typeof window !== "undefined" && window.GYMAK_LINKS) || {};

export const CONTACT_EMAIL = links.contactEmail || "";
export const INSTAGRAM_URL = links.instagram || "";
export const INSTAGRAM_HANDLE = links.instagramHandle || "";
export const CONTACT_HREF = CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=GYMAK` : "";
