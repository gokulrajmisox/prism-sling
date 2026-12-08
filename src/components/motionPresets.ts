import type { Transition, Variants } from 'motion/react';

export const EASE_PRISM: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const TRANSITION_SCREEN: Transition = {
  duration: 0.28,
  ease: EASE_PRISM,
};

export const TRANSITION_MODAL: Transition = {
  duration: 0.26,
  ease: EASE_PRISM,
};

export const screenSlideVariants: Variants = {
  initial: { opacity: 0, x: 18 },
  animate: { opacity: 1, x: 0, transition: TRANSITION_SCREEN },
  exit: { opacity: 0, x: -16, transition: { duration: 0.2, ease: EASE_PRISM } },
};

export const screenMenuVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: TRANSITION_SCREEN },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2, ease: EASE_PRISM } },
};

export const modalCardVariants: Variants = {
  initial: { opacity: 0, scale: 0.94, y: 16 },
  animate: { opacity: 1, scale: 1, y: 0, transition: TRANSITION_MODAL },
  exit: { opacity: 0, scale: 0.96, y: 10, transition: { duration: 0.18, ease: EASE_PRISM } },
};
