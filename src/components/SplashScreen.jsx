import { Capacitor } from "@capacitor/core";
import { tx } from "../lib/i18n/tx";
import GymakMark from "./brand/GymakMark";

// Splash: charcoal stage, hex lattice, orange light that sweeps in, the
// hexagon-G draws itself, then the wordmark letters rise one by one.
export default function SplashScreen() {
  return (
    <div className="splash-screen gx-splash" role="status" aria-label="GYMAK">
      <div className="gx-splash-lattice" />
      <div className="gx-splash-beam" />
      <div className="gx-splash-orb" />
      <div className="gx-splash-center">
        <div className="gx-splash-markwrap">
          <span className="gx-splash-ring" />
          <GymakMark size={112} animate />
        </div>
        <p className="splash-wordmark gx-wordmark" dir="ltr" aria-hidden="true">
          {"GYMAK".split("").map((c, i) => <span key={i} style={{ animationDelay: `${0.75 + i * 0.07}s` }}>{c}</span>)}
        </p>
        <p className="splash-tagline gx-splash-tag">{tx("جسمك اللي هتفتخر بيه")}</p>
        <div className="splash-bar gx-splash-bar"><div className="splash-bar-fill" /></div>
        {Capacitor.isNativePlatform() && <p className="ota-launch-label">{tx("جاري البحث عن تحديث")}</p>}
      </div>
    </div>
  );
}
