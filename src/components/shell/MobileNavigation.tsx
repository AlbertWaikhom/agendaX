import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BarChart3,
  BellRing,
  CalendarDays,
  CheckSquare,
  CloudUpload,
  FileText,
  HelpCircle,
  Home,
  LayoutGrid,
  Link2,
  Moon,
  Settings,
  Sun,
  Wallet,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { WorkspaceRouteName } from './CollapsibleSidebar';

export const MobileBottomNav: React.FC<{
  activeRoute: string;
  onNavigate: (route: WorkspaceRouteName) => void;
}> = React.memo(({ activeRoute, onNavigate }) => {
  const insets = useSafeAreaInsets();
  const { semantic, isDark } = useTheme();
  const { tasks } = useWorkspace();

  const pendingCount = tasks.filter((t) => !t.completed && !t.archived).length;

  const tabs: Array<{ route: WorkspaceRouteName; label: string; Icon: any }> = [
    { route: 'Home', label: 'Home', Icon: Home },
    { route: 'Tasks', label: 'Tasks', Icon: CheckSquare },
    { route: 'Events', label: 'Events', Icon: CalendarDays },
    { route: 'Expenses', label: 'Expenses', Icon: Wallet },
    { route: 'More', label: 'More', Icon: LayoutGrid },
  ];

  return (
    <View
      style={[
        styles.bottomBar,
        {
          backgroundColor: semantic.surface,
          borderTopColor: semantic.border,
          paddingBottom: Math.max(insets.bottom, 8),
          ...(isDark ? {} : ThemeShadows.md),
        },
      ]}
    >
      {tabs.map((tab) => {
        const active =
          activeRoute === tab.route ||
          (tab.route === 'More' &&
            ['URLs', 'Notepad', 'Alarms', 'Reports'].includes(activeRoute));
        const IconComp = tab.Icon;

        return (
          <Pressable
            key={tab.route}
            onPress={() => onNavigate(tab.route)}
            style={styles.bottomTab}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: active }}
          >
            <View
              style={[
                styles.bottomIconWrap,
                active && { backgroundColor: semantic.taskPastel },
              ]}
            >
              <IconComp
                size={19}
                color={active ? semantic.primary : semantic.textMuted}
                strokeWidth={active ? 2.3 : 2}
              />
              {tab.route === 'Tasks' && pendingCount > 0 && (
                <View style={[styles.badge, { backgroundColor: semantic.primary }]}>
                  <Text style={styles.badgeText}>
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.bottomLabel,
                { color: active ? semantic.primary : semantic.textSecondary },
                active && { fontFamily: ThemeTypography.fonts.displayBold },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

export const MobileDrawer: React.FC<{
  visible: boolean;
  activeRoute: string;
  onClose: () => void;
  onNavigate: (route: WorkspaceRouteName) => void;
  onOpenBackup: () => void;
  onOpenAbout: () => void;
}> = ({ visible, activeRoute, onClose, onNavigate, onOpenBackup, onOpenAbout }) => {
  const insets = useSafeAreaInsets();
  const { semantic, isDark, toggleLightDark } = useTheme();
  const { user } = useWorkspace();
  const reduceMotion = useReducedMotion();

  const slideAnim = useRef(new Animated.Value(-280)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      slideAnim.setValue(0);
      return;
    }
    slideAnim.setValue(-280);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, slideAnim, visible]);

  const items: Array<{ route: WorkspaceRouteName; label: string; Icon: any }> = [
    { route: 'Home', label: 'Home Dashboard', Icon: Home },
    { route: 'Tasks', label: 'My Tasks', Icon: CheckSquare },
    { route: 'Events', label: 'Calendar & Events', Icon: CalendarDays },
    { route: 'Expenses', label: 'Expense Tracker', Icon: Wallet },
    { route: 'URLs', label: 'Saved URLs', Icon: Link2 },
    { route: 'Notepad', label: 'Notes', Icon: FileText },
    { route: 'Alarms', label: 'Alarms & Reminders', Icon: BellRing },
    { route: 'Reports', label: 'Productivity Reports', Icon: BarChart3 },
    { route: 'More', label: 'Settings', Icon: Settings },
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.drawerBackdrop} onPress={onClose}>
        <Animated.View
          style={[
            styles.drawerPanel,
            {
              backgroundColor: semantic.sidebar,
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 16),
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <Pressable style={{ flex: 1 }} onPress={(e) => e.stopPropagation?.()}>
            <View style={styles.drawerHead}>
              <View style={styles.drawerBrand}>
                <Image
                  source={require('../../../assets/icon.png')}
                  style={styles.drawerLogo}
                  resizeMode="contain"
                />
                <View>
                  <Text style={styles.drawerTitle}>AgendaX</Text>
                  <Text style={styles.drawerSub}>{user?.name || 'Local Workspace'}</Text>
                </View>
              </View>
              <Pressable onPress={onClose} hitSlop={10}>
                <X size={20} color="#CBD5E1" />
              </Pressable>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, gap: 4 }}>
              {items.map((item) => {
                const active = activeRoute === item.route;
                const IconComp = item.Icon;
                return (
                  <Pressable
                    key={item.route}
                    onPress={() => {
                      onClose();
                      onNavigate(item.route);
                    }}
                    style={[
                      styles.drawerRow,
                      active && { backgroundColor: 'rgba(99, 91, 219, 0.35)' },
                    ]}
                  >
                    <IconComp size={18} color={active ? '#FFFFFF' : '#9BA9C4'} />
                    <Text
                      style={[
                        styles.drawerRowText,
                        active && { color: '#FFFFFF', fontFamily: ThemeTypography.fonts.displayBold },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}

              <View style={styles.drawerDivider} />

              <Pressable
                onPress={() => {
                  onClose();
                  onOpenBackup();
                }}
                style={styles.drawerRow}
              >
                <CloudUpload size={18} color="#5FE0B7" />
                <Text style={styles.drawerRowText}>Backup & Restore</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onClose();
                  onOpenAbout();
                }}
                style={styles.drawerRow}
              >
                <HelpCircle size={18} color="#9BA9C4" />
                <Text style={styles.drawerRowText}>Help & Info</Text>
              </Pressable>

              <Pressable onPress={toggleLightDark} style={styles.drawerRow}>
                {isDark ? (
                  <Sun size={18} color="#F5B942" />
                ) : (
                  <Moon size={18} color="#9BA9C4" />
                )}
                <Text style={styles.drawerRowText}>
                  {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                </Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 4,
    flexShrink: 0,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    gap: 3,
  },
  bottomIconWrap: {
    width: 38,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -2,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 9,
    color: '#FFFFFF',
  },
  bottomLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11,
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    flexDirection: 'row',
  },
  drawerPanel: {
    width: 276,
    maxWidth: '84%',
    height: '100%',
  },
  drawerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  drawerLogo: {
    width: 32,
    height: 32,
    borderRadius: 9,
  },
  drawerTitle: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  drawerSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
    color: '#9BA9C4',
  },
  drawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 11,
  },
  drawerRowText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 14,
    color: '#E2E8F0',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 8,
  },
});
