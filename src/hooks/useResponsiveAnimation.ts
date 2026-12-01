import { Platform } from 'react-native';
import { useReducedMotion } from './useReducedMotion';
import { useResponsiveLayout } from './useResponsiveLayout';
import { AnimationDurations } from '../theme/animations';

export interface ResponsiveAnimationConfig {
  reduceMotion: boolean;
  isMobile: boolean;
  isTabletOrDesktop: boolean;
  supportsHover: boolean;
  pageDuration: number;
  containerDuration: number;
  staggerDelay: number;
  translateOffset: number;
  hoverDuration: number;
}

/**
 * Calibrates motion intensity, distance, and pointer-hover availability
 * across Mobile, Tablet, and Desktop viewports while honoring OS Reduce Motion.
 */
export function useResponsiveAnimation(): ResponsiveAnimationConfig {
  const reduceMotion = useReducedMotion();
  const layout = useResponsiveLayout();
  const isMobile = layout.isMobile;
  const supportsHover = Platform.OS === 'web' || !isMobile;

  if (reduceMotion) {
    return {
      reduceMotion: true,
      isMobile,
      isTabletOrDesktop: !isMobile,
      supportsHover,
      pageDuration: 0,
      containerDuration: 0,
      staggerDelay: 0,
      translateOffset: 0,
      hoverDuration: 0,
    };
  }

  return {
    reduceMotion: false,
    isMobile,
    isTabletOrDesktop: !isMobile,
    supportsHover,
    pageDuration: isMobile ? 280 : AnimationDurations.pageEntrance,
    containerDuration: isMobile ? 250 : AnimationDurations.containerEntrance,
    staggerDelay: isMobile ? 45 : AnimationDurations.staggerDelay,
    translateOffset: isMobile ? 10 : 16,
    hoverDuration: AnimationDurations.hover,
  };
}
