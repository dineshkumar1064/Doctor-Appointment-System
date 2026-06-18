import { useReducedMotion } from 'framer-motion';

// Standard "ease out" curve used across all entrance variants for a
// consistent, slightly-decelerated feel.
const EASE = [0.22, 1, 0.36, 1];

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: EASE } },
};

export const slideLeft = {
  hidden: { opacity: 0, x: 32 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } },
};

// Apply to a parent container; children with their own variants (e.g. fadeUp)
// will reveal one after another instead of all at once.
export const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.08 } },
};

// Same shapes as above, but reduced to opacity-only (or fully inert for
// stagger) when the user has requested less motion. Prefer this hook over
// importing the raw variants directly in any component that animates on
// scroll/mount, so reduced-motion preference is respected automatically.
export const useMotionVariants = () => {
  const shouldReduceMotion = useReducedMotion();

  if (!shouldReduceMotion) {
    return { fadeUp, scaleIn, slideLeft, stagger };
  }

  const fadeOnly = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.2 } },
  };

  return {
    fadeUp: fadeOnly,
    scaleIn: fadeOnly,
    slideLeft: fadeOnly,
    stagger: { hidden: {}, visible: { transition: { staggerChildren: 0 } } },
  };
};
