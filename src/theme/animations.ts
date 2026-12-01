import { Easing } from 'react-native';

/**
 * Centralized AgendaX Animation Timings, Easings & Motion Presets.
 * Follows responsive durations calibrated for Tablet, Mobile, and Web,
 * with automatic Reduce Motion short-circuiting.
 */
export const AnimationDurations = {
  /** Subtle pointer hover transitions (150-200ms) */
  hover: 170,
  /** Press-in / press-out spring settle */
  press: 120,
  /** Segmented control / page tab switch (200-300ms) */
  tabSwitch: 240,
  /** Sidebar collapse / expand width & label transition (250-350ms) */
  sidebarToggle: 280,
  /** Individual card / container entrance (250-400ms) */
  containerEntrance: 310,
  /** Coordinated page root entrance (300-450ms) */
  pageEntrance: 360,
  /** Stagger delay between sequential sibling containers (50-80ms) */
  staggerDelay: 60,
  /** Fast list item stagger capped for long lists */
  listItemStagger: 40,
  /** Chart bar/ring & numeric counter animation (400-700ms) */
  chart: 560,
  /** Progress bar fill duration */
  progressFill: 480,
  /** Maximum number of children to stagger so large lists never lag */
  maxStaggerItems: 8,
  /** Maximum number of visible list rows to stagger progressively */
  maxListStaggerItems: 12,
} as const;

export const AnimationEasings = {
  easeOut: Easing.out(Easing.cubic),
  easeInOut: Easing.inOut(Easing.cubic),
  decelerate: Easing.bezier(0.22, 1, 0.36, 1),
  sharp: Easing.bezier(0.4, 0, 0.2, 1),
} as const;

export const SpringConfigs = {
  modal: {
    damping: 22,
    stiffness: 260,
    mass: 0.85,
    useNativeDriver: true,
  },
  drawer: {
    damping: 24,
    stiffness: 240,
    mass: 0.9,
    useNativeDriver: true,
  },
  button: {
    damping: 18,
    stiffness: 340,
    mass: 0.7,
    useNativeDriver: true,
  },
  tab: {
    damping: 20,
    stiffness: 290,
    mass: 0.8,
    useNativeDriver: true,
  },
} as const;

export function getCappedStaggerDelay(
  index: number,
  stepMs: number = AnimationDurations.staggerDelay,
  maxItems: number = AnimationDurations.maxStaggerItems
): number {
  if (index <= 0) return 0;
  return Math.min(index, maxItems) * stepMs;
}
