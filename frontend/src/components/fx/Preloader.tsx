import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

// First-visit brand moment: the MÉ monogram over a thin gold line,
// then the whole panel lifts like a curtain. Once per session, and
// never longer than ~1.6s; reduced-motion visitors skip it entirely.
const KEY = "me-preloader-seen";

export default function Preloader() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (reduce) return;
    try {
      if (sessionStorage.getItem(KEY)) return;
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode — still show once for this mount */
    }
    setShow(true);
    const t = setTimeout(() => setShow(false), 1250);
    return () => clearTimeout(t);
  }, [reduce]);

  if (!show) return null;
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-coal"
      initial={{ y: 0 }}
      animate={{ y: "-100%" }}
      transition={{ delay: 1.05, duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
      aria-hidden
    >
      <motion.p
        className="font-serif text-6xl tracking-[0.08em] text-ivory"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        M<span className="italic text-gold">É</span>
      </motion.p>
      <motion.p
        className="mt-3 text-[10px] uppercase tracking-widest2 text-warmgray"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.5 }}
      >
        Maison Élégance
      </motion.p>
      <div className="mt-8 h-px w-44 overflow-hidden bg-ivory/15">
        <motion.div
          className="h-full bg-gold"
          initial={{ scaleX: 0, originX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.95, ease: [0.65, 0, 0.35, 1] }}
        />
      </div>
    </motion.div>
  );
}
