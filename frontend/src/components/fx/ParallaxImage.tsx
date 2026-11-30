import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

// A banner photograph that drifts a few percent slower than the
// page — the quiet parallax of printed lookbooks. Transform only,
// and still for reduced-motion visitors.
export default function ParallaxImage({
  src,
  alt,
  className = "",
  amount = 12,
}: {
  src: string;
  alt: string;
  className?: string;
  amount?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [`-${amount}%`, `${amount}%`]);

  return (
    <div ref={ref} className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden={alt === ""}>
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
        style={reduce ? undefined : { y, scale: 1.25 }}
      />
    </div>
  );
}
