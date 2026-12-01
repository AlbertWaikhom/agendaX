import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ThemeShadows, ThemeTypography } from '../../theme';

interface ResponsiveModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  drawerWidth?: number;
}

/**
 * Adaptive form/detail container:
 * - Tablet Landscape / Desktop: animated right-side drawer (420–500px)
 * - Tablet Portrait: centered modern dialog
 * - Mobile: expandable bottom sheet with sticky header & footer
 */
export const ResponsiveModal: React.FC<ResponsiveModalProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  drawerWidth = 460,
}) => {
  const insets = useSafeAreaInsets();
  const { semantic, isDark } = useTheme();
  const { isSplitLayout, isTabletPortrait, isMobile } = useResponsiveLayout();
  const reduceMotion = useReducedMotion();

  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      anim.setValue(0);
      return;
    }
    if (reduceMotion) {
      anim.setValue(1);
      return;
    }
    Animated.timing(anim, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim, reduceMotion, visible]);

  const containerTransform = isSplitLayout
    ? [
        {
          translateX: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [drawerWidth, 0],
          }),
        },
      ]
    : isMobile
      ? [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [80, 0],
            }),
          },
        ]
      : [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.95, 1],
            }),
          },
        ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <Pressable
          style={[
            styles.backdrop,
            { backgroundColor: semantic.overlay },
            isSplitLayout
              ? styles.backdropRight
              : isMobile
                ? styles.backdropBottom
                : styles.backdropCenter,
          ]}
          onPress={onClose}
        >
          <Animated.View
            style={[
              styles.panel,
              {
                backgroundColor: semantic.surface,
                borderColor: semantic.border,
                opacity: anim,
                transform: containerTransform,
                ...(isDark ? {} : ThemeShadows.lg),
              },
              isSplitLayout && {
                width: drawerWidth,
                maxWidth: '92%',
                height: '100%',
                borderTopLeftRadius: 20,
                borderBottomLeftRadius: 20,
                borderRightWidth: 0,
              },
              isTabletPortrait && {
                width: '90%',
                maxWidth: 540,
                maxHeight: '86%',
                borderRadius: 20,
              },
              isMobile && {
                width: '100%',
                maxHeight: '92%',
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <Pressable
              style={styles.flex}
              onPress={(e) => e.stopPropagation?.()}
            >
              {/* Sticky Header */}
              <View style={[styles.header, { borderBottomColor: semantic.divider }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.title, { color: semantic.textPrimary }]} numberOfLines={1}>
                    {title}
                  </Text>
                  {!!subtitle && (
                    <Text style={[styles.subtitle, { color: semantic.textSecondary }]} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={onClose}
                  hitSlop={10}
                  style={[styles.closeBtn, { backgroundColor: semantic.surfaceSecondary }]}
                  accessibilityLabel="Close drawer"
                >
                  <X size={18} color={semantic.textSecondary} />
                </Pressable>
              </View>

              {/* Scrollable Body */}
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={styles.bodyContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>

              {/* Sticky Footer */}
              {footer && (
                <View style={[styles.footer, { borderTopColor: semantic.divider }]}>
                  {footer}
                </View>
              )}
            </Pressable>
          </Animated.View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
  },
  backdropRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  backdropCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  backdropBottom: {
    justifyContent: 'flex-end',
  },
  panel: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 18,
  },
  subtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flex: 1,
  },
  bodyContent: {
    padding: 20,
    gap: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
