import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { SpringConfigs, AnimationEasings } from '../../theme/animations';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface AnimatedDrawerProps {
  visible: boolean;
  onClose?: () => void;
  side?: 'right' | 'left' | 'bottom';
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Spring-animated drawer container for tablet side drawers and mobile bottom sheets.
 */
export const AnimatedDrawer: React.FC<AnimatedDrawerProps> = ({
  visible,
  onClose,
  side = 'right',
  children,
  style,
}) => {
  const reduceMotion = useReducedMotion();
  const initialOffset = side === 'bottom' ? 60 : side === 'left' ? -48 : 48;
  const opacity = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(initialOffset)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      opacity.setValue(1);
      slide.setValue(0);
      return;
    }
    opacity.setValue(0);
    slide.setValue(initialOffset);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: AnimationEasings.easeOut,
        useNativeDriver: true,
      }),
      Animated.spring(slide, {
        toValue: 0,
        ...SpringConfigs.drawer,
      }),
    ]).start();
  }, [initialOffset, opacity, reduceMotion, slide, visible]);

  const transform =
    side === 'bottom' ? [{ translateY: slide }] : [{ translateX: slide }];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View
        style={[
          styles.backdrop,
          side === 'bottom' && styles.backdropBottom,
          side === 'left' && styles.backdropLeft,
          { opacity },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[{ transform }, style]}>{children}</Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdropLeft: {
    justifyContent: 'flex-start',
  },
  backdropBottom: {
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
});
