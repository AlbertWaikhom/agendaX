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
  useWindowDimensions,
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
 * - Tablet Landscape / Desktop: animated right-side drawer (420–580px)
 * - Tablet Portrait: centered modern dialog with bounded height
 * - Mobile: full-width bottom sheet with explicit viewport-relative height so Yoga
 *   never collapses inner flex: 1 ScrollViews on Android edge-to-edge / New Arch.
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
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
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

  const safeWindowHeight = Math.max(480, windowHeight || 720);
  const mobileHeight = Math.round(safeWindowHeight * 0.88);
  const mobileMaxHeight = Math.round(safeWindowHeight * 0.92);
  const tabletPortraitHeight = Math.round(safeWindowHeight * 0.82);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View
          style={[
            styles.backdropContainer,
            isSplitLayout
              ? styles.backdropRight
              : isMobile
                ? styles.backdropBottom
                : styles.backdropCenter,
          ]}
        >
          {/* Sibling backdrop prevents nested Pressable touch interception on Android ScrollView */}
          <Pressable
            style={[styles.backdropTap, { backgroundColor: semantic.overlay }]}
            onPress={onClose}
            accessibilityLabel="Dismiss modal"
          />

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
                width: Math.min(560, Math.round((windowWidth || 768) * 0.9)),
                height: tabletPortraitHeight,
                maxHeight: Math.round(safeWindowHeight * 0.88),
                borderRadius: 20,
              },
              isMobile && {
                width: '100%',
                height: mobileHeight,
                maxHeight: mobileMaxHeight,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                borderBottomWidth: 0,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <View style={styles.panelInner}>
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
                  accessibilityRole="button"
                  accessibilityLabel="Close drawer"
                >
                  <X size={18} color={semantic.textSecondary} />
                </Pressable>
              </View>

              {/* Scrollable Body */}
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={styles.bodyContent}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
                scrollEventThrottle={16}
              >
                {children}
              </ScrollView>

              {/* Sticky Footer */}
              {footer && (
                <View style={[styles.footer, { borderTopColor: semantic.divider }]}>
                  {footer}
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdropContainer: {
    flex: 1,
    position: 'relative',
  },
  backdropTap: {
    ...StyleSheet.absoluteFill,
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
    zIndex: 2,
  },
  panelInner: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 15,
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
    minHeight: 0,
  },
  bodyContent: {
    padding: 18,
    paddingBottom: 32,
    gap: 14,
    flexGrow: 1,
  },
  footer: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
