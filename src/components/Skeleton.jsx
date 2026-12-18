import './skeleton.css';

// A quiet placeholder for the moment between "page opened" and "data arrived",
// so a network screen never shows an empty frame.
export default function Skeleton({ rows = 3, label = "" }) {
  return <div className="sk-list" role="status" aria-live="polite" aria-busy="true" aria-label={label || undefined}>
    {Array.from({ length: rows }).map((_, i) => <div className="sk-row" key={i}>
      <span className="sk-dot" />
      <span className="sk-lines"><span className="sk-line sk-w1" /><span className="sk-line sk-w2" /></span>
    </div>)}
  </div>;
}

// One block, for a grid tile or a media frame that is still loading.
export function SkeletonBlock({ className = "" }) {
  return <span className={"sk-block " + className} aria-hidden="true" />;
}
