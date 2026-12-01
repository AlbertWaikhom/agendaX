import { useCallback, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { AnimationDurations, AnimationEasings, getCappedStaggerDelay } from '../theme/animations';
import { useResponsiveAnimation } from './useResponsiveAnimation';

export interface PageAnimationState {
  opacity: Animated.Value;
  translateY: Animated.Value;
  reduceMotion: boolean;
  getDelay: (slotIndex: number, stepMs?: number) => number;
  replay: () => void;
}

/**
 * Coordinates top-level page entrance animation without blocking pointer interaction
 * or repeatedly re-animating persistent global chrome.
 */
export function usePageAnimation(pageKey?: string): PageAnimationState {
  const config = useResponsiveAnimation();
  const opacity = useRef(new Animated.Value(config.reduceMotion ? 1 : 0)).current;
  const translateY = useRef(
    new Animated.Value(config.reduceMotion ? 0 : config.translateOffset)
  ).current;

  const runEntrance = useCallback(() => {
    if (config.reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    opacity.setValue(0);
    translateY.setValue(config.translateOffset);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: config.pageDuration,
        easing: AnimationEasings.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: config.pageDuration,
        easing: AnimationEasings.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [config.pageDuration, config.reduceMotion, config.translateOffset, opacity, translateY]);

  useEffect(() => {
    runEntrance();
  }, [pageKey, runEntrance]);

  const getDelay = useCallback(
    (slotIndex: number, stepMs: number = config.staggerDelay) => {
      if (config.reduceMotion) return 0;
      return getCappedStaggerDelay(slotIndex, stepMs, AnimationDurations.maxStaggerItems);
    },
    [config.reduceMotion, config.staggerDelay]
  );

  return {
    opacity,
    translateY,
    reduceMotion: config.reduceMotion,
    getDelay,
    replay: runEntrance,
  };
}
