import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BarChart3,
  BellRing,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  CloudUpload,
  FileText,
  HelpCircle,
  Home,
  Link2,
  Moon,
  Settings,
  Sun,
  Wallet,
  WifiOff,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ThemeTypography } from '../../theme';
import { AnimationDurations, AnimationEasings } from '../../theme/animations';
import { BrandGradients } from '../../theme/gradients';
import { BrandLogo } from '../ui/BrandLogo';
import { AnimatedSidebarItem } from '../animations/AnimatedSidebarItem';
import { AnimatedTooltip } from '../animations/AnimatedTooltip';
import { useResponsiveAnimation } from '../../hooks/useResponsiveAnimation';

export type WorkspaceRouteName =
  | 'Home'
  | 'Tasks'
  | 'Events'
  | 'Expenses'
  | 'URLs'
  | 'Notepad'
  | 'Alarms'
  | 'Reports'
  | 'More';

interface SidebarProps {
  activeRoute: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (route: WorkspaceRouteName) => void;
  onOpenBackup: () => void;
  onOpenAbout: () => void;
  isOffline?: boolean;
}

const WORKSPACE_ITEMS: Array<{ route: WorkspaceRouteName; label: string; Icon: any; accent: string }> = [
  { route: 'Home', label: 'Home Dashboard', Icon: Home, accent: '#635BDB' },
  { route: 'Tasks', label: 'My Tasks', Icon: CheckSquare, accent: '#9B6BE8' },
  { route: 'Events', label: 'Calendar & Events', Icon: CalendarDays, accent: '#4379DE' },
  { route: 'Expenses', label: 'Expense Tracker', Icon: Wallet, accent: '#27BF91' },
  { route: 'URLs', label: 'Saved URLs', Icon: Link2, accent: '#22D3EE' },
  { route: 'Notepad', label: 'Notes', Icon: FileText, accent: '#F5B942' },
  { route: 'Alarms', label: 'Alarms & Reminders', Icon: BellRing, accent: '#EF6575' },
];

export const CollapsibleSidebar: React.FC<SidebarProps> = React.memo(
  ({
    activeRoute,
    collapsed,
    onToggleCollapse,
    onNavigate,
    onOpenBackup,
    onOpenAbout,
    isOffline = false,
  }) => {
    const { semantic, isDark, toggleLightDark } = useTheme();
    const { user, tasks } = useWorkspace();
    const animConfig = useResponsiveAnimation();

    const targetWidth = collapsed ? 72 : 242;
    const widthAnim = useRef(new Animated.Value(targetWidth)).current;
    const chevronRot = useRef(new Animated.Value(collapsed ? 1 : 0)).current;
    const headerHeightRef = useRef(66);
    const scrollOffsetRef = useRef(0);

    const [tooltipState, setTooltipState] = useState<{
      visible: boolean;
      label: string;
      top: number;
      badge?: number;
    }>({ visible: false, label: '', top: 80 });

    const [collapseBtnHovered, setCollapseBtnHovered] = useState(false);

    useEffect(() => {
      if (animConfig.reduceMotion) {
        widthAnim.setValue(targetWidth);
        chevronRot.setValue(collapsed ? 1 : 0);
        return;
      }

      Animated.parallel([
        Animated.timing(widthAnim, {
          toValue: targetWidth,
          duration: AnimationDurations.sidebarToggle,
          easing: AnimationEasings.decelerate,
          useNativeDriver: false,
        }),
        Animated.timing(chevronRot, {
          toValue: collapsed ? 1 : 0,
          duration: AnimationDurations.sidebarToggle,
          easing: AnimationEasings.decelerate,
          useNativeDriver: true,
        }),
      ]).start();

      if (!collapsed) {
        setTooltipState((prev) => ({ ...prev, visible: false }));
      }
    }, [animConfig.reduceMotion, chevronRot, collapsed, targetWidth, widthAnim]);

    const pendingCount = useMemo(
      () => tasks.filter((t) => !t.completed && !t.archived).length,
      [tasks]
    );

    const handleTooltipHover = useCallback(
      (hovered: boolean, label: string, itemTop: number, badge?: number) => {
        if (!collapsed) return;
        if (!hovered) {
          setTooltipState((prev) =>
            prev.label === label ? { ...prev, visible: false } : prev
          );
          return;
        }
        const computedTop = Math.max(
          54,
          headerHeightRef.current + itemTop - scrollOffsetRef.current + 6
        );
        setTooltipState({
          visible: true,
          label,
          top: computedTop,
          badge,
        });
      },
      [collapsed]
    );

    const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
    }, []);

    const rotateChevron = chevronRot.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '180deg'],
    });

    return (
      <Animated.View
        style={[
          styles.sidebar,
          {
            width: widthAnim,
            backgroundColor: semantic.sidebar,
            borderRightColor: semantic.sidebarBorder,
          },
        ]}
      >
        {/* Subtle Deep Navy Gradient Backdrop */}
        <LinearGradient
          colors={BrandGradients.sidebarSurface}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Top Brand + Animated Collapse Toggle */}
        <View
          onLayout={(e) => {
            headerHeightRef.current = e.nativeEvent.layout.height;
          }}
          style={[styles.brandRow, collapsed && styles.brandRowCollapsed]}
        >
          <Pressable
            onPress={() => onNavigate('Home')}
            style={styles.brandTap}
            accessibilityLabel="Go to Home Dashboard"
          >
            <BrandLogo
              variant={collapsed ? 'symbol' : 'wordmark'}
              mode="dark"
              size={34}
            />
          </Pressable>

          <Pressable
            onPress={onToggleCollapse}
            // @ts-ignore web pointer hover
            onHoverIn={animConfig.supportsHover ? () => setCollapseBtnHovered(true) : undefined}
            // @ts-ignore web pointer hover
            onHoverOut={animConfig.supportsHover ? () => setCollapseBtnHovered(false) : undefined}
            style={({ pressed }) => [
              styles.collapseBtn,
              collapseBtnHovered && styles.collapseBtnHover,
              pressed && { opacity: 0.85, transform: [{ scale: 0.94 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Animated.View style={{ transform: [{ rotate: rotateChevron }] }}>
              <ChevronLeft size={15} color="#DCE6F7" />
            </Animated.View>
          </Pressable>
        </View>

        {/* Scrollable Navigation Sections */}
        <ScrollView
          style={styles.navScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.navScrollContent}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {!collapsed && <Text style={styles.sectionHeading}>WORKSPACE</Text>}

          {WORKSPACE_ITEMS.map((item) => (
            <AnimatedSidebarItem
              key={item.route}
              label={item.label}
              Icon={item.Icon}
              active={activeRoute === item.route}
              collapsed={collapsed}
              accentColor={item.accent}
              badge={item.route === 'Tasks' ? pendingCount : undefined}
              onPress={() => onNavigate(item.route)}
              onTooltipHover={handleTooltipHover}
            />
          ))}

          <View style={styles.sectionDivider} />
          {!collapsed && <Text style={styles.sectionHeading}>PREFERENCES</Text>}

          <AnimatedSidebarItem
            label="Productivity Reports"
            Icon={BarChart3}
            active={activeRoute === 'Reports'}
            collapsed={collapsed}
            accentColor="#4379DE"
            onPress={() => onNavigate('Reports')}
            onTooltipHover={handleTooltipHover}
          />
          <AnimatedSidebarItem
            label="Settings"
            Icon={Settings}
            active={activeRoute === 'More'}
            collapsed={collapsed}
            accentColor="#9B6BE8"
            onPress={() => onNavigate('More')}
            onTooltipHover={handleTooltipHover}
          />
          <AnimatedSidebarItem
            label="Backup & Restore"
            Icon={CloudUpload}
            active={false}
            collapsed={collapsed}
            accentColor="#27BF91"
            onPress={onOpenBackup}
            onTooltipHover={handleTooltipHover}
          />
          <AnimatedSidebarItem
            label="Help & Info"
            Icon={HelpCircle}
            active={false}
            collapsed={collapsed}
            accentColor="#60A5FA"
            onPress={onOpenAbout}
            onTooltipHover={handleTooltipHover}
          />
        </ScrollView>

        {/* Bottom Profile & Offline/Theme Footer */}
        <View style={[styles.footer, collapsed && styles.footerCollapsed]}>
          <View style={styles.footerTopRow}>
            <Pressable
              onPress={toggleLightDark}
              style={({ pressed }) => [
                styles.footerIconBtn,
                collapsed && styles.footerIconOnly,
                pressed && { opacity: 0.85 },
              ]}
              accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            >
              {isDark ? (
                <Sun size={15} color="#F5B942" />
              ) : (
                <Moon size={15} color="#CBD5E1" />
              )}
              {!collapsed && (
                <Text style={styles.footerMetaText}>
                  {isDark ? 'Light Mode' : 'Dark Mode'}
                </Text>
              )}
            </Pressable>

            {!collapsed && (
              <View style={styles.offlinePill}>
                <WifiOff size={11} color="#27BF91" />
                <Text style={styles.offlineText}>
                  {isOffline ? 'Offline' : 'Local SQLite'}
                </Text>
              </View>
            )}
          </View>

          <Pressable
            onPress={() => onNavigate('More')}
            style={({ pressed }) => [
              styles.userCard,
              collapsed && styles.userCardCollapsed,
              pressed && { opacity: 0.88 },
            ]}
          >
            <View style={[styles.avatar, { backgroundColor: user?.avatarColor || '#635BDB' }]}>
              {user?.avatarUri ? (
                <Image source={{ uri: user.avatarUri }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarText}>
                  {(user?.name || 'A').charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            {!collapsed && (
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.userName} numberOfLines={1}>
                  {user?.name || 'Workspace User'}
                </Text>
                <Text style={styles.workspaceId} numberOfLines={1}>
                  {user?.id || 'AGX-LOCAL'}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Floating Tooltip when Collapsed (unclipped overlay) */}
        {collapsed && (
          <AnimatedTooltip
            visible={tooltipState.visible}
            label={tooltipState.label}
            badgeText={
              tooltipState.badge && tooltipState.badge > 0
                ? String(tooltipState.badge > 99 ? '99+' : tooltipState.badge)
                : undefined
            }
            style={[
              styles.floatingTooltip,
              { top: tooltipState.top },
            ]}
          />
        )}
      </Animated.View>
    );
  }
);

const styles = StyleSheet.create({
  sidebar: {
    height: '100%',
    borderRightWidth: 1,
    justifyContent: 'space-between',
    flexShrink: 0,
    position: 'relative',
    zIndex: 40,
    overflow: 'visible',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  brandRowCollapsed: {
    flexDirection: 'column',
    gap: 10,
    paddingHorizontal: 8,
  },
  brandTap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  collapseBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ transition: 'background-color 160ms ease' } as any) : null),
  },
  collapseBtnHover: {
    backgroundColor: 'rgba(124, 92, 230, 0.34)',
    borderColor: 'rgba(155, 107, 232, 0.45)',
  },
  navScroll: {
    flex: 1,
  },
  navScrollContent: {
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  sectionHeading: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#7D8CA8',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 6,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 10,
    marginHorizontal: 6,
  },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    gap: 10,
  },
  footerCollapsed: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  footerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  footerIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  footerIconOnly: {
    width: 40,
    height: 36,
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  footerMetaText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11.5,
    color: '#CBD5E1',
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(39, 191, 145, 0.14)',
  },
  offlineText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 10,
    color: '#5FE0B7',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    padding: 8,
    borderRadius: 12,
  },
  userCardCollapsed: {
    padding: 4,
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  userName: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13,
    color: '#F8FAFC',
  },
  workspaceId: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 10.5,
    color: '#9BA9C4',
  },
  floatingTooltip: {
    position: 'absolute',
    left: 78,
  },
});
