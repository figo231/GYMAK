// Generated, faceless studio figure for the hero card. The view follows the
// muscle being trained: back day shows the back, chest/shoulders/arms/core the front.
const SRC = { back: "/hero/fig-back.webp", chest: "/hero/fig-chest.webp" };
export function figureFor(muscle) {
  const m = String(muscle || "").toLowerCase();
  if (["chest", "shoulders", "arms", "biceps", "triceps", "core", "abs"].includes(m)) return "chest";
  return "back";
}
export default function HeroFigure({ muscle }) {
  const k = figureFor(muscle);
  return <img className="gx-figure" src={SRC[k]} alt="" aria-hidden="true" draggable="false" data-figure={k} />;
}
