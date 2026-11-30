import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { subscribeNewsletter } from "../../api/services";
import { useRestaurant } from "../../hooks/useApi";

const FALLBACK = {
  address: "12 Rue de la Paix, Paris (sample address)",
  phone: "+33 1 42 00 00 00",
  email: "reservations@maison-elegance.example",
};

// Lucide no longer ships brand icons, so the three social marks are
// drawn as small inline SVGs in the same stroke style.
function InstagramIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function Footer() {
  const { data: restaurant } = useRestaurant();
  const [email, setEmail] = useState("");
  const [newsState, setNewsState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const info = {
    address: restaurant?.address || FALLBACK.address,
    phone: restaurant?.phone || FALLBACK.phone,
    email: restaurant?.email || FALLBACK.email,
  };
  const dinnerHours =
    restaurant?.opening_hours.filter((h) => !h.is_closed) ?? [];

  async function onSubscribe(e: FormEvent) {
    e.preventDefault();
    setNewsState("sending");
    try {
      await subscribeNewsletter(email);
      setNewsState("done");
      setEmail("");
    } catch {
      setNewsState("error");
    }
  }

  return (
    <footer className="border-t border-line bg-ink">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-serif text-3xl text-ivory">
            Maison <span className="italic text-gold">Élégance</span>
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-warmgray">
            A fine-dining room devoted to quiet luxury — charcoal fire,
            seasonal produce and service that never hurries the table.
          </p>
          <div className="mt-6 flex gap-4">
            <a href="#" aria-label="Instagram (placeholder link)" className="text-warmgray transition hover:text-gold">
              <InstagramIcon />
            </a>
            <a href="#" aria-label="Facebook (placeholder link)" className="text-warmgray transition hover:text-gold">
              <FacebookIcon />
            </a>
            <a href="#" aria-label="X (placeholder link)" className="text-warmgray transition hover:text-gold">
              <XIcon />
            </a>
          </div>
        </div>

        <nav aria-label="Footer">
          <p className="eyebrow">Explore</p>
          <ul className="mt-5 space-y-3 text-sm text-warmgray">
            {[
              ["/about", "Our Story"],
              ["/menu", "The Menu"],
              ["/gallery", "Gallery"],
              ["/reservations", "Reservations"],
              ["/contact", "Contact"],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="transition hover:text-gold">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="eyebrow">Visit</p>
          <ul className="mt-5 space-y-3 text-sm leading-relaxed text-warmgray">
            <li>{info.address}</li>
            <li>
              <a href={`tel:${info.phone.replace(/\s/g, "")}`} className="transition hover:text-gold">
                {info.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${info.email}`} className="transition hover:text-gold">
                {info.email}
              </a>
            </li>
            {dinnerHours.map((h) => (
              <li key={h.weekday}>
                {h.weekday_label}: {h.open_time?.slice(0, 5)} – {h.close_time?.slice(0, 5)}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow">The Season's Letter</p>
          <p className="mt-5 text-sm leading-relaxed text-warmgray">
            Menus, evenings and openings — a short letter, a few times a year.
          </p>
          {newsState === "done" ? (
            <p className="mt-4 border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold" role="status">
              Thank you — you are on the list.
            </p>
          ) : (
            <form onSubmit={onSubscribe} className="mt-4">
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <div className="flex">
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email"
                  className="field !border-r-0"
                />
                <button type="submit" className="btn-gold shrink-0 !px-5" disabled={newsState === "sending"}>
                  {newsState === "sending" ? "…" : "Join"}
                </button>
              </div>
              {newsState === "error" && (
                <p className="mt-2 text-sm text-red-300" role="alert">
                  That did not go through — please try again.
                </p>
              )}
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-[12px] text-warmgray/80 sm:flex-row">
          <p>© {new Date().getFullYear()} Maison Élégance — a demonstration brand. Photography: Unsplash &amp; Pexels (see README).</p>
          <p>
            Website by{" "}
            <a
              href="https://javid-ahmadi-portfolio.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="font-semibold uppercase tracking-[0.2em] text-gold/90 transition hover:text-gold"
            >
              Jawid Ahmadi
            </a>
          </p>
          <p className="flex gap-5">
            <Link to="/privacy" className="transition hover:text-gold">Privacy</Link>
            <Link to="/terms" className="transition hover:text-gold">Terms</Link>
          </p>
          <Link to="/reservations" className="uppercase tracking-[0.25em] transition hover:text-gold">
            Reserve a Table
          </Link>
        </div>
      </div>
    </footer>
  );
}
