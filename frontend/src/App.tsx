import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import Lenis from "lenis";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  type Location,
} from "react-router-dom";

import Concierge from "./components/chat/Concierge";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { SkeletonBlock } from "./components/common/Skeleton";
import Cursor from "./components/fx/Cursor";
import Preloader from "./components/fx/Preloader";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";

// Route-level code splitting: each page ships as its own chunk.
const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Menu = lazy(() => import("./pages/Menu"));
const Reservations = lazy(() => import("./pages/Reservations"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.Privacy })),
);
const Terms = lazy(() =>
  import("./pages/Legal").then((m) => ({ default: m.Terms })),
);
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const CURTAIN_EASE = [0.76, 0, 0.24, 1] as const;

function PageFallback() {
  return (
    <main className="container-x py-40" aria-label="Loading page">
      <SkeletonBlock className="h-10 w-64" />
      <SkeletonBlock className="mt-6 h-4 w-full max-w-xl" />
      <SkeletonBlock className="mt-3 h-4 w-2/3 max-w-xl" />
    </main>
  );
}

function scrollTopNow() {
  const lenis = (window as unknown as { lenis?: Lenis }).lenis;
  if (lenis) lenis.scrollTo(0, { immediate: true });
  window.scrollTo(0, 0);
}

function Shell() {
  const location = useLocation();
  const reduce = useReducedMotion();
  const [displayLocation, setDisplayLocation] = useState<Location>(location);
  const [curtain, setCurtain] = useState<"idle" | "in" | "out">("idle");
  const latest = useRef(location);
  latest.current = location;

  // Inertial scrolling (Lenis) — desktop wheel only; touch keeps the
  // phone's own physics, reduced-motion keeps the native jump.
  useEffect(() => {
    if (reduce) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    (window as unknown as { lenis?: Lenis }).lenis = lenis;
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      (window as unknown as { lenis?: Lenis }).lenis = undefined;
    };
  }, [reduce]);

  // Warm the page chunks while the visitor reads the home page, so a
  // tap on Menu or Reservations lands instantly even on slow hotel
  // Wi-Fi — a dead-feeling click is usually a chunk still in flight.
  useEffect(() => {
    const warm = () => {
      void import("./pages/Menu");
      void import("./pages/Reservations");
      void import("./pages/About");
      void import("./pages/Gallery");
      void import("./pages/Contact");
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(warm, 2500);
    return () => clearTimeout(t);
  }, []);

  // Route change → the gold curtain. Hash-only moves (the Experience
  // link) swap quietly without it.
  useEffect(() => {
    if (location.pathname === displayLocation.pathname) {
      setDisplayLocation(location);
      return;
    }
    if (reduce) {
      setDisplayLocation(location);
      return;
    }
    setCurtain("in");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, reduce]);

  // A fresh page starts at its top (hash landings manage themselves).
  useEffect(() => {
    if (!displayLocation.hash) scrollTopNow();
  }, [displayLocation]);

  function onCurtainDone() {
    if (curtain === "in") {
      setDisplayLocation(latest.current);
      setCurtain("out");
    } else if (curtain === "out") {
      setCurtain("idle");
    }
  }

  return (
    <>
      <Preloader />
      <Cursor />
      <Navbar />
      <ErrorBoundary>
        <Suspense fallback={<PageFallback />}>
          <Routes location={displayLocation}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/reservations" element={<Reservations />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <Footer />
      <Concierge />

      {curtain !== "idle" && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center border-t-2 border-gold bg-coal"
          initial={{ y: "100%" }}
          animate={{ y: curtain === "in" ? "0%" : "-100%" }}
          transition={{
            duration: curtain === "in" ? 0.42 : 0.55,
            ease: CURTAIN_EASE,
          }}
          onAnimationComplete={onCurtainDone}
          aria-hidden
        >
          <motion.p
            className="font-serif text-4xl tracking-[0.08em] text-ivory"
            animate={{ opacity: curtain === "in" ? 1 : 0 }}
            transition={{ duration: 0.25 }}
          >
            M<span className="italic text-gold">É</span>
          </motion.p>
        </motion.div>
      )}
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
