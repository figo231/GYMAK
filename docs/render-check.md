# Render check: never screenshot the app in a state it does not boot in

A screenshot is evidence only if the page carries the same document attributes the app sets on
boot. Two renders in December were wrong because the harness skipped them: the theme tokens were
undefined (values rendered black on black) and the accent fell back to the stylesheet default
(lime instead of the brand orange). Both looked plausible.

`src/main.jsx` sets, on `<html>`:

- `class` += `pro-ui` and `ath`
- `data-theme` = `dark` or `light` (stored choice, else the system preference)
- `data-accent` = the saved accent, default `ember` (orange)

The harness must set the same three, and must fail loudly when it did not:

```js
const html = document.documentElement;
html.classList.add("pro-ui", "ath");
html.setAttribute("data-theme", "dark");
html.setAttribute("data-accent", "ember");
const missing = [];
if (!html.classList.contains("pro-ui")) missing.push("pro-ui");
if (!html.classList.contains("ath")) missing.push("ath");
if (html.getAttribute("data-theme") !== "dark") missing.push("data-theme=dark");
if (html.getAttribute("data-accent") !== "ember") missing.push("data-accent=ember");
if (missing.length) throw new Error("HARNESS BOOT STATE MISSING: " + missing.join(", "));
```

Other rules that cost a run each: the harness entry (`src/__shot.jsx`) and its html file
(`shot.html`) live at the repo root, never under `public/`, and are deleted before committing;
`localStorage.gymak_local_data_owner_v1` must be set or store writes throw `sign_in_required`;
and the screenshot is inspected by eye before it is attached to a report.
