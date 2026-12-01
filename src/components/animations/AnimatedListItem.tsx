import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleProp, ViewStyle } from 'react-native';
import { AnimationDurations, AnimationEasings, getCappedStaggerDelay } from '../../theme/animations';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

interface AnimatedListItemProps {
  children: React.ReactNode;
  index?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  hoverBackgroundColor?: string;
}

/**
 * Progressive list/row item animation. Caps stagger at the first 12 visible rows
 * so 1,000+ record workspaces stay instant and responsive.
 */
export const AnimatedListItem: React.FC<AnimatedListItemProps> = React.memo(
  ({ children, index = 0, onPress, style, hoverBackgroundColor }) => {
    const config = useResponsiveAnimation();
    const shouldAnimate = !config.reduceMotion && index < AnimationDurations.maxListStaggerItems;
    const delay = shouldAnimate
      ? getCappedStaggerDelay(index, AnimationDurations.listItemStagger, AnimationDurations.maxListStaggerItems)
      : 0;

    const opacity = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
    const translateY = useRef(new Animated.Value(shouldAnimate ? 8 : 0)).current;
    const pressScale = useRef(new Animated.Value(1)).current;
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
      if (!shouldAnimate) {
        opacity.setValue(1);
        translateY.setValue(0);
        return;
      }

      const anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 240,
          delay,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 240,
          delay,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }, [delay, opacity, shouldAnimate, translateY]);

    const animatedStyle: any = [
      {
        opacity,
        transform: [{ translateY }, { scale: pressScale }],
      },
      hovered && hoverBackgroundColor ? { backgroundColor: hoverBackgroundColor } : undefined,
      Platform.OS === 'web'
        ? {
            transition: 'background-color 160ms ease, border-color 160ms ease',
          }
        : undefined,
      style,
    ];

    if (!onPress) {
      return (
        <Animated.View
          style={animatedStyle}
          // @ts-ignore web hover
          onMouseEnter={config.supportsHover ? () => setHovered(true) : undefined}
          // @ts-ignore web hover
          onMouseLeave={config.supportsHover ? () => setHovered(false) : undefined}
        >
          {children}
        </Animated.View>
      );
    }

    return (
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          if (!config.reduceMotion) {
            Animated.timing(pressScale, {
              toValue: 0.99,
              duration: 100,
              useNativeDriver: true,
            }).start();
          }
        }}
        onPressOut={() => {
          if (!config.reduceMotion) {
            Animated.timing(pressScale, {
              toValue: 1,
              duration: 140,
              useNativeDriver: true,
            }).start();
          }
        }}
        // @ts-ignore web hover
        onHoverIn={config.supportsHover ? () => setHovered(true) : undefined}
        // @ts-ignore web hover
        onHoverOut={config.supportsHover ? () => setHovered(false) : undefined}
      >
        <Animated.View style={animatedStyle}>{children}</Animated.View>
      </Pressable>
    );
  }
);
