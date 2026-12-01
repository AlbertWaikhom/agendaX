import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { FontFamilies, PlanoraGradients } from '../../constants/theme';
import { HapticService } from '../../utils/haptics';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface GradientButtonProps {
  title: string;
  loadingTitle?: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Full-width Planora primary gradient CTA button with animated arrow glide,
 * tactile spring press, desktop hover lift, and duplicate-tap lock when loading.
 */
export const GradientButton: React.FC<GradientButtonProps> = ({
  title,
  loadingTitle = 'Creating Workspace...',
  onPress,
  loading = false,
  disabled = false,
  style,
}) => {
  const reduceMotion = useReducedMotion();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const arrowXAnim = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);

  const isDisabled = disabled || loading;

  useEffect(() => {
    if (reduceMotion) {
      arrowXAnim.setValue(0);
      return;
    }
    Animated.timing(arrowXAnim, {
      toValue: hovered && !isDisabled ? 5 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [arrowXAnim, hovered, isDisabled, reduceMotion]);

  const handlePressIn = () => {
    if (isDisabled) return;
    if (Platform.OS !== 'web') {
      HapticService.medium();
    }
    if (reduceMotion) return;
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        speed: 42,
        bounciness: 4,
        useNativeDriver: true,
      }),
      Animated.timing(arrowXAnim, {
        toValue: 6,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        speed: 28,
        bounciness: 6,
        useNativeDriver: true,
      }),
      Animated.timing(arrowXAnim, {
        toValue: hovered ? 5 : 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const webBtnShadow: any =
    Platform.OS === 'web'
      ? {
          transition: 'transform 180ms ease, box-shadow 220ms ease, filter 180ms ease',
          transform: hovered && !isDisabled && !reduceMotion ? 'translateY(-1px)' : 'translateY(0px)',
          boxShadow: hovered && !isDisabled
            ? '0 14px 32px -6px rgba(99, 102, 241, 0.58), 0 0 20px rgba(56, 189, 248, 0.28)'
            : '0 10px 24px -8px rgba(99, 102, 241, 0.45)',
          cursor: isDisabled ? 'not-allowed' : 'pointer',
        }
      : undefined;

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }], width: '100%' }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        // @ts-ignore web hover events
        onHoverIn={() => setHovered(true)}
        // @ts-ignore
        onHoverOut={() => setHovered(false)}
        accessibilityRole="button"
        accessibilityLabel={loading ? loadingTitle : title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
      >
        <LinearGradient
          colors={PlanoraGradients.primaryButton}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[
            styles.gradientBtn,
            isDisabled && styles.disabledBtn,
            webBtnShadow,
          ]}
        >
          {/* Subtle top specular highlight */}
          <View style={[styles.specularTop, { pointerEvents: 'none' }]} />

          {loading ? (
            <View style={styles.contentRow}>
              <ActivityIndicator size="small" color="#FFFFFF" style={styles.spinner} />
              <Text style={styles.btnText}>{loadingTitle}</Text>
            </View>
          ) : (
            <View style={styles.contentRow}>
              <Text style={styles.btnText}>{title}</Text>
              <Animated.View style={{ transform: [{ translateX: arrowXAnim }] }}>
                <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.4} />
              </Animated.View>
            </View>
          )}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  gradientBtn: {
    position: 'relative',
    overflow: 'hidden',
    height: 55,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  disabledBtn: {
    opacity: 0.72,
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  spinner: {
    marginRight: 2,
  },
  btnText: {
    fontFamily: FontFamilies.displayBold,
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
