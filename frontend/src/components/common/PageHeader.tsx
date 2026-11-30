import { motion } from "framer-motion";

import ParallaxImage from "../fx/ParallaxImage";

const EASE = [0.22, 1, 0.36, 1] as const;

// Sub-page banner: the photograph drifts on scroll (parallax),
// and the title rises in as the gold curtain lifts.
export default function PageHeader({
  eyebrow,
  title,
  image,
  intro,
}: {
  eyebrow: string;
  title: string;
  image: string;
  intro?: string;
}) {
  return (
    <section className="relative flex min-h-[52vh] items-end overflow-hidden">
      <ParallaxImage src={image} alt="" amount={9} />
      <div className="absolute inset-0 bg-gradient-to-t from-coal via-coal/55 to-coal/25" aria-hidden />
      <div className="container-x relative pb-14 pt-40">
        <motion.p
          className="eyebrow"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35, ease: EASE }}
        >
          {eyebrow}
        </motion.p>
        <div className="overflow-hidden">
          <motion.h1
            className="mt-4 font-serif text-5xl leading-none text-ivory sm:text-6xl"
            initial={{ y: "105%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
          >
            {title}
          </motion.h1>
        </div>
        {intro && (
          <motion.p
            className="mt-5 max-w-xl text-[15px] leading-relaxed text-ivory/80"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6, ease: EASE }}
          >
            {intro}
          </motion.p>
        )}
      </div>
    </section>
  );
}
