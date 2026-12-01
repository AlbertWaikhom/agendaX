import React, { createContext, useContext, useMemo } from 'react';
import { Animated, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { usePageAnimation } from '../../hooks/usePageAnimation';

interface PageAnimationContextValue {
  getStaggerDelay: (slotIndex: number, stepMs?: number) => number;
  reduceMotion: boolean;
}

const PageAnimationContext = createContext<PageAnimationContextValue>({
  getStaggerDelay: (idx, step = 60) => Math.min(idx, 8) * step,
  reduceMotion: false,
});

export const usePageStagger = () => useContext(PageAnimationContext);

interface AnimatedPageProps {
  children: React.ReactNode;
  pageKey?: string;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only';
}

/**
 * Coordinates top-level non-blocking entrance animation for each AgendaX screen
 * without touching the persistent GlobalHeader or CollapsibleSidebar.
 */
export const AnimatedPage: React.FC<AnimatedPageProps> = ({
  children,
  pageKey,
  style,
  pointerEvents = 'auto',
}) => {
  const { opacity, translateY, reduceMotion, getDelay } = usePageAnimation(pageKey);

  const ctxValue = useMemo<PageAnimationContextValue>(
    () => ({ getStaggerDelay: getDelay, reduceMotion }),
    [getDelay, reduceMotion]
  );

  return (
    <PageAnimationContext.Provider value={ctxValue}>
      <Animated.View
        pointerEvents={pointerEvents}
        style={[
          styles.page,
          {
            opacity,
            transform: [{ translateY }],
          },
          style,
        ]}
      >
        {children}
      </Animated.View>
    </PageAnimationContext.Provider>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    minWidth: 0,
  },
});
