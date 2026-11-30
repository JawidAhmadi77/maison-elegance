// A very slow ceremonial band between sections. Outlined serif
// words drifting left; pure CSS animation, paused for
// reduced-motion visitors by the media query in index.css.
const WORDS = ["Fine Dining", "Paris", "Seasonal", "Maison Élégance", "Est. Tonight", "Charcoal & Patience"];

export default function Marquee() {
  const line = (
    <>
      {WORDS.map((w) => (
        <span key={w} className="mx-8 inline-flex items-center gap-16">
          <span className="marquee-word">{w}</span>
          <span className="text-gold/60" aria-hidden>·</span>
        </span>
      ))}
    </>
  );
  return (
    <div className="overflow-hidden border-y border-line/70 py-7" aria-hidden>
      <div className="marquee-track flex w-max whitespace-nowrap">
        <div className="flex items-center">{line}</div>
        <div className="flex items-center">{line}</div>
      </div>
    </div>
  );
}
