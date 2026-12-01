import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SpringConfigs, AnimationEasings } from '../../theme/animations';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface AnimatedModalProps {
  visible: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  dismissOnBackdrop?: boolean;
}

/**
 * Spring-animated modal wrapper that smoothly scales & fades dialog content.
 */
export const AnimatedModal: React.FC<AnimatedModalProps> = ({
  visible,
  onClose,
  children,
  containerStyle,
  dismissOnBackdrop = true,
}) => {
  const reduceMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      opacity.setValue(1);
      scale.setValue(1);
      return;
    }
    opacity.setValue(0);
    scale.setValue(0.94);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: AnimationEasings.easeOut,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        ...SpringConfigs.modal,
      }),
    ]).start();
  }, [opacity, reduceMotion, scale, visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissOnBackdrop ? onClose : undefined}
        />
        <Animated.View
          style={[
            styles.cardWrap,
            { opacity, transform: [{ scale }] },
            containerStyle,
          ]}
        >
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '92%',
  },
});
