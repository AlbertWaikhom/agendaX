import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarDays,
  CheckSquare,
  FileText,
  Home,
  LayoutGrid,
  Link2,
  Wallet,
} from 'lucide-react-native';
import { FontFamilies } from '../../constants/theme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useWorkspace } from '../../context/WorkspaceContext';
import { HapticService } from '../../utils/haptics';

const ROUTE_META: Record<
  string,
  { label: string; Icon: any; showOnMobile: boolean }
> = {
  Home: { label: 'Home', Icon: Home, showOnMobile: true },
  Tasks: { label: 'Tasks', Icon: CheckSquare, showOnMobile: true },
  Events: { label: 'Events', Icon: CalendarDays, showOnMobile: true },
  Expenses: { label: 'Expenses', Icon: Wallet, showOnMobile: true },
  URLs: { label: 'URLs', Icon: Link2, showOnMobile: false },
  Notepad: { label: 'Notes', Icon: FileText, showOnMobile: false },
  More: { label: 'More', Icon: LayoutGrid, showOnMobile: true },
};

/**
 * Floating glassmorphism bottom navigation dock.
 * - Tablet & Desktop (>=768px): displays all 7 workspace suites.
 * - Mobile (<768px): displays 5 primary suites (URLs & Notes remain in More).
 */
export const BottomNavigation: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const { isMobile } = useResponsiveLayout();
  const { tasks } = useWorkspace();

  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  const visibleRoutes = state.routes.filter((route) => {
    const meta = ROUTE_META[route.name];
    if (!meta) return true;
    return isMobile ? meta.showOnMobile : true;
  });

  const webGlass: any =
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 16px 36px -10px rgba(0, 0, 0, 0.72)',
        }
      : undefined;

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          paddingHorizontal: isMobile ? 12 : 24,
        },
        { pointerEvents: 'box-none' },
      ]}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0.16)', 'rgba(139,92,246,0.22)', 'rgba(255,255,255,0.08)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.dockBorder, isMobile ? styles.dockMobile : styles.dockTablet]}
      >
        <View style={[styles.dockInner, webGlass]}>
          {visibleRoutes.map((route) => {
            const routeIdx = state.routes.findIndex((r) => r.key === route.key);
            const isFocused = state.index === routeIdx;
            const meta = ROUTE_META[route.name] || {
              label: route.name,
              Icon: Home,
              showOnMobile: true,
            };
            const IconComp = meta.Icon;
            const { options } = descriptors[route.key];

            const onPress = () => {
              if (Platform.OS !== 'web') HapticService.selection();
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel || meta.label}
                style={({ pressed }) => [
                  styles.tabItem,
                  isMobile && styles.tabItemMobile,
                  pressed && { transform: [{ scale: 0.95 }] },
                ]}
              >
                {isFocused ? (
                  <LinearGradient
                    colors={['rgba(124, 58, 237, 0.85)', 'rgba(99, 102, 241, 0.72)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.activePill,
                      isMobile && styles.activePillMobile,
                    ]}
                  >
                    <View style={styles.iconBadgeWrap}>
                      <IconComp size={17} color="#FFFFFF" strokeWidth={2.2} />
                      {route.name === 'Tasks' && pendingTasksCount > 0 && (
                        <View style={styles.countDot}>
                          <Text style={styles.countDotText}>
                            {pendingTasksCount > 9 ? '9+' : pendingTasksCount}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.labelActive} numberOfLines={1}>
                      {meta.label}
                    </Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.inactivePill, isMobile && styles.activePillMobile]}>
                    <View style={styles.iconBadgeWrap}>
                      <IconComp size={17} color="#94A3B8" strokeWidth={2} />
                      {route.name === 'Tasks' && pendingTasksCount > 0 && (
                        <View style={styles.countDot}>
                          <Text style={styles.countDotText}>
                            {pendingTasksCount > 9 ? '9+' : pendingTasksCount}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.labelInactive} numberOfLines={1}>
                      {meta.label}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dockBorder: {
    borderRadius: 24,
    padding: 1,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 22,
    elevation: 16,
  },
  dockTablet: {
    maxWidth: 960,
  },
  dockMobile: {
    maxWidth: 520,
  },
  dockInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(11, 16, 33, 0.90)',
    borderRadius: 23,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    justifyContent: 'center',
  },
  tabItemMobile: {
    minHeight: 48,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 44,
    borderRadius: 18,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: 'rgba(224, 231, 255, 0.28)',
  },
  inactivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 44,
    borderRadius: 18,
    paddingHorizontal: 8,
  },
  activePillMobile: {
    flexDirection: 'column',
    gap: 3,
    paddingHorizontal: 4,
    height: 48,
  },
  iconBadgeWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countDot: {
    position: 'absolute',
    top: -6,
    right: -9,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  countDotText: {
    fontFamily: FontFamilies.displayBold,
    fontSize: 8.5,
    color: '#FFFFFF',
  },
  labelActive: {
    fontFamily: FontFamilies.displaySemiBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  labelInactive: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 11,
    color: '#94A3B8',
  },
});
