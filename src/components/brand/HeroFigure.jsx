import { useState } from "react";
import Athlete from "./Athlete";

// Generated, faceless studio figures for the hero card (home screen only; never on
// the splash). The image follows the muscle group of the exercise being shown.
// STORE_SAFE = true swaps the bare-torso shots for tank-top versions (for store review).
export const STORE_SAFE = false;
const FILES = {
  back: STORE_SAFE ? "back-tank" : "back",
  chest: STORE_SAFE ? "chest-tank" : "chest",
  legs: "legs", shoulders: "shoulders", arms: "arms", core: "core",
};
const ALIAS = { biceps: "arms", triceps: "arms", forearms: "arms", abs: "core", glutes: "legs", quads: "legs", hamstrings: "legs", calves: "legs", lats: "back", traps: "back", delts: "shoulders", pecs: "chest" };
export function figureFor(muscle) {
  const m = String(muscle || "").toLowerCase();
  const k = ALIAS[m] || m;
  return FILES[k] ? k : "back";
}
export default function HeroFigure({ muscle }) {
  const k = figureFor(muscle);
  const [failed, setFailed] = useState(false);
  if (failed) return <Athlete view={k === "chest" || k === "core" ? "front" : "back"} focus={k} pose="spread" />;
  return <img className="gx-figure" src={`/hero/fig-${FILES[k]}.webp`} alt="" aria-hidden="true" draggable="false" data-figure={k} onError={() => setFailed(true)} />;
}
