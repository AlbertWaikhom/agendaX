import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Respects both native OS Reduce Motion accessibility setting
 * and Web `prefers-reduced-motion: reduce` media query.
 */
export function useReducedMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      }
    );

    let mediaQuery: MediaQueryList | null = null;
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (mounted) setReduceMotion(event.matches);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mediaQuery.matches) {
        setReduceMotion(true);
      }
      mediaQuery.addEventListener?.('change', handleMediaChange);
    }

    return () => {
      mounted = false;
      subscription?.remove?.();
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  return reduceMotion;
}
