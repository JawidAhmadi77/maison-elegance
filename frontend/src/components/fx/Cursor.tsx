import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

// A small gold dot with a slow trailing ring — desktop only
// (pointer: fine), off entirely for reduced motion. The ring grows
// over anything interactive and shows "View" over gallery photos
// (elements carrying data-cursor="view").
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [variant, setVariant] = useState<"default" | "link" | "view">("default");
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 260, damping: 26, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 260, damping: 26, mass: 0.6 });

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setEnabled(true);
    document.documentElement.classList.add("has-custom-cursor");

    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = e.target as HTMLElement | null;
      const view = t?.closest?.('[data-cursor="view"]');
      const link = t?.closest?.('a, button, [role="button"], input, select, textarea, label');
      setVariant(view ? "view" : link ? "link" : "default");
    };
    window.addEventListener("mousemove", move, { passive: true });
    return () => {
      window.removeEventListener("mousemove", move);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, [x, y]);

  if (!enabled) return null;
  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[95] h-1.5 w-1.5 rounded-full bg-gold"
        style={{ x, y, translateX: "-50%", translateY: "-50%" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[95] flex items-center justify-center rounded-full border border-gold/70"
        style={{ x: ringX, y: ringY, translateX: "-50%", translateY: "-50%" }}
        animate={{
          width: variant === "view" ? 64 : variant === "link" ? 44 : 30,
          height: variant === "view" ? 64 : variant === "link" ? 44 : 30,
          backgroundColor: variant === "view" ? "rgba(198,167,106,0.92)" : "rgba(198,167,106,0)",
        }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        {variant === "view" && (
          <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-coal">
            View
          </span>
        )}
      </motion.div>
    </>
  );
}
