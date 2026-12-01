import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { AnimatedEntrance } from '../planora/AnimatedEntrance';
import { AnimationDurations, getCappedStaggerDelay } from '../../theme/animations';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

interface StaggeredContainerProps {
  children: React.ReactNode;
  baseDelay?: number;
  staggerMs?: number;
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Wraps direct children in sequential staggered entrance containers
 * with capped item index so long lists stay instant and responsive.
 */
export const StaggeredContainer: React.FC<StaggeredContainerProps> = ({
  children,
  baseDelay = 40,
  staggerMs,
  offsetY,
  style,
}) => {
  const config = useResponsiveAnimation();
  const step = staggerMs ?? config.staggerDelay;
  const dist = offsetY ?? config.translateOffset;
  const items = React.Children.toArray(children).filter(Boolean);

  return (
    <View style={style}>
      {items.map((child, idx) => {
        const delay = baseDelay + getCappedStaggerDelay(idx, step, AnimationDurations.maxStaggerItems);
        const key = (child as React.ReactElement)?.key ?? `stagger_${idx}`;
        return (
          <AnimatedEntrance
            key={key}
            delay={config.reduceMotion ? 0 : delay}
            duration={config.containerDuration}
            offsetY={dist}
          >
            {child}
          </AnimatedEntrance>
        );
      })}
    </View>
  );
};
