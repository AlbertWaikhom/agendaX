import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { User, X } from 'lucide-react-native';
import { FontFamilies, PlanoraSurface } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ensurePlanoraWebStyles } from './webAnimations';

interface GlassInputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  onClear?: () => void;
}

/**
 * Glassmorphic Planora input with User icon, minimum 16px font size,
 * smooth animated focus ring, and keyboard-friendly ergonomics.
 */
export const GlassInput: React.FC<GlassInputProps> = ({
  label,
  error,
  value,
  onChangeText,
  onClear,
  onFocus,
  onBlur,
  containerStyle,
  ...rest
}) => {
  const reduceMotion = useReducedMotion();
  const [isFocused, setIsFocused] = useState(false);
  const focusAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    ensurePlanoraWebStyles();
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      focusAnim.setValue(isFocused ? 1 : 0);
      return;
    }
    Animated.timing(focusAnim, {
      toValue: isFocused ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [focusAnim, isFocused, reduceMotion]);

  const borderColor = error
    ? 'rgba(239, 68, 68, 0.85)'
    : focusAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(255, 255, 255, 0.13)', 'rgba(129, 140, 248, 0.85)'],
      });

  const backgroundColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [PlanoraSurface.glassInputFill, 'rgba(20, 29, 58, 0.92)'],
  });

  const webInputBoxShadow: any =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          transition: 'box-shadow 200ms ease',
          boxShadow: error
            ? '0 0 0 3px rgba(239, 68, 68, 0.18)'
            : isFocused
              ? '0 0 0 3px rgba(99, 102, 241, 0.24), 0 10px 24px -10px rgba(99, 102, 241, 0.45)'
              : 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        }
      : undefined;

  return (
    <View style={[styles.container, containerStyle]}>
      {!!label && <Text style={styles.label}>{label}</Text>}

      <Animated.View
        style={[
          styles.inputWrapper,
          {
            borderColor,
            backgroundColor,
          },
          webInputBoxShadow,
        ]}
      >
        <View style={styles.leftIconWrap}>
          <User
            size={18}
            color={error ? '#F87171' : isFocused ? '#A78BFA' : '#94A3B8'}
            strokeWidth={2}
          />
        </View>

        <TextInput
          // @ts-ignore web className removes browser default blue focus ring
          className={Platform.OS === 'web' ? 'planora-input-reset' : undefined}
          nativeID="planora-workspace-name"
          accessibilityLabel={label || 'Your Name or Alias'}
          style={styles.input}
          placeholderTextColor="#64748B"
          selectionColor="#818CF8"
          value={value}
          onChangeText={onChangeText}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />

        {!!value && (
          <Pressable
            onPress={() => {
              onChangeText?.('');
              onClear?.();
            }}
            hitSlop={10}
            style={styles.clearBtn}
            accessibilityLabel="Clear name"
            accessibilityRole="button"
          >
            <X size={16} color="#94A3B8" strokeWidth={2.2} />
          </Pressable>
        )}
      </Animated.View>

      {!!error && (
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontFamily: FontFamilies.displaySemiBold,
    fontSize: 13.5,
    color: '#E2E8F0',
    marginBottom: 8,
    letterSpacing: 0.1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1.25,
    paddingHorizontal: 14,
    minHeight: 54,
  },
  leftIconWrap: {
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 16, // Minimum 16px across mobile & web to avoid iOS zoom and ensure clarity
    color: '#F8FAFC',
    paddingVertical: 13,
  },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  errorText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
    color: '#FCA5A5',
    marginTop: 7,
    marginLeft: 2,
  },
});
