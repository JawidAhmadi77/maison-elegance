import { AnimatePresence, motion } from "framer-motion";
import { Menu as MenuIcon, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import Magnetic from "../fx/Magnetic";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "Our Story" },
  { to: "/menu", label: "The Menu" },
  { to: "/about#experience", label: "Experience" },
  { to: "/gallery", label: "Gallery" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `nav-link text-[11px] font-medium uppercase tracking-[0.25em] transition hover:text-gold ${
      isActive ? "text-gold" : "text-ivory/85"
    }`;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[60] transition-all duration-500 ${
          scrolled ? "border-b border-line bg-coal/95 backdrop-blur" : "bg-transparent"
        }`}
      >
        <div className="container-x flex h-20 items-center justify-between">
          <Link to="/" className="flex flex-col leading-none" aria-label="Maison Élégance — home">
            <span className="font-serif text-[26px] tracking-wide text-ivory">
              Maison <span className="italic text-gold">Élégance</span>
            </span>
            <span className="mt-1 text-[9px] uppercase tracking-widest2 text-warmgray">
              Fine Dining
            </span>
          </Link>

          <nav className="hidden items-center gap-9 lg:flex" aria-label="Primary">
            {LINKS.map((link) => (
              <NavLink key={link.label} to={link.to} className={linkCls} end={link.to === "/"}>
                {link.label}
              </NavLink>
            ))}
            <Magnetic>
              <Link to="/reservations" className="btn-gold !px-6 !py-3">
                Reserve a Table
              </Link>
            </Magnetic>
          </nav>

          <button
            className="text-ivory lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={open}
          >
            <MenuIcon size={26} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[70] flex flex-col bg-coal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="container-x flex h-20 items-center justify-between">
              <span className="font-serif text-2xl text-ivory">
                Maison <span className="italic text-gold">Élégance</span>
              </span>
              <button onClick={() => setOpen(false)} aria-label="Close navigation menu">
                <X size={28} className="text-ivory" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col items-center justify-center gap-7" aria-label="Mobile">
              {LINKS.map((link, i) => (
                <motion.div
                  key={link.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 * i }}
                >
                  <NavLink
                    to={link.to}
                    className="font-serif text-4xl text-ivory transition hover:text-gold"
                    end={link.to === "/"}
                  >
                    {link.label}
                  </NavLink>
                </motion.div>
              ))}
              <Link to="/reservations" className="btn-gold mt-4">
                Reserve a Table
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
