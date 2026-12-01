import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Bell,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  CloudUpload,
  FileText,
  Home,
  Link2,
  Menu,
  Search,
  Settings,
  Sparkles,
  User,
  Wallet,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FontFamilies, PlanoraSurface } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface DashboardHeaderProps {
  userName: string;
  workspaceId?: string;
  avatarUri?: string | null;
  unreadNotificationsCount: number;
  compact?: boolean;
  onPressSearch: () => void;
  onPressNotifications: () => void;
  onPressBackup: () => void;
  onNavigateTab: (tab: 'Home' | 'Tasks' | 'Events' | 'Expenses' | 'URLs' | 'Notepad' | 'More') => void;
  onStartTour?: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = React.memo(
  ({
    userName,
    workspaceId,
    avatarUri,
    unreadNotificationsCount,
    compact = false,
    onPressSearch,
    onPressNotifications,
    onPressBackup,
    onNavigateTab,
    onStartTour,
  }) => {
    const reduceMotion = useReducedMotion();
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const menuAnim = useRef(new Animated.Value(0)).current;
    const profileAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (reduceMotion) {
        menuAnim.setValue(menuOpen ? 1 : 0);
        return;
      }
      Animated.timing(menuAnim, {
        toValue: menuOpen ? 1 : 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }, [menuAnim, menuOpen, reduceMotion]);

    useEffect(() => {
      if (reduceMotion) {
        profileAnim.setValue(profileOpen ? 1 : 0);
        return;
      }
      Animated.timing(profileAnim, {
        toValue: profileOpen ? 1 : 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }, [profileAnim, profileOpen, reduceMotion]);

    const navItems: Array<{
      label: string;
      tab: 'Home' | 'Tasks' | 'Events' | 'Expenses' | 'URLs' | 'Notepad' | 'More';
      Icon: any;
      color: string;
    }> = [
      { label: 'Dashboard', tab: 'Home', Icon: Home, color: '#818CF8' },
      { label: 'Tasks & Reminders', tab: 'Tasks', Icon: CheckSquare, color: '#FB923C' },
      { label: 'Calendar & Events', tab: 'Events', Icon: CalendarDays, color: '#C084FC' },
      { label: 'Expense Tracker', tab: 'Expenses', Icon: Wallet, color: '#34D399' },
      { label: 'Saved URLs', tab: 'URLs', Icon: Link2, color: '#38BDF8' },
      { label: 'Quick Notes', tab: 'Notepad', Icon: FileText, color: '#60A5FA' },
      { label: 'Settings & Vault', tab: 'More', Icon: Settings, color: '#94A3B8' },
    ];

    const glassWeb: any =
      Platform.OS === 'web'
        ? {
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }
        : undefined;

    return (
      <>
        <View style={[styles.bar, compact && styles.barCompact]}>
          {/* Left: Collapsible Menu + AgendaX Logo + PLANORA */}
          <View style={styles.leftGroup}>
            <Pressable
              onPress={() => setMenuOpen((prev) => !prev)}
              style={({ pressed }) => [
                styles.iconButton,
                compact && styles.iconButtonCompact,
                pressed && styles.pressedScale,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Toggle navigation menu"
            >
              {menuOpen ? (
                <X size={18} color="#E2E8F0" strokeWidth={2.1} />
              ) : (
                <Menu size={18} color="#E2E8F0" strokeWidth={2.1} />
              )}
            </Pressable>

            <View style={styles.brandLockup}>
              <Image
                source={require('../../../assets/product-logo.png')}
                style={[styles.logoWordmark, compact && styles.logoWordmarkCompact]}
                resizeMode="contain"
                accessibilityLabel="AgendaX logo"
              />
              {!compact && <View style={styles.brandDivider} />}
              <Text style={[styles.planoraTitle, compact && styles.planoraTitleCompact]}>
                AgendaX
              </Text>
            </View>
          </View>

          {/* Right: Search, Notifications, Local Backup, Profile Avatar */}
          <View style={[styles.rightGroup, compact && styles.rightGroupCompact]}>
            <Pressable
              onPress={onPressSearch}
              style={({ pressed }) => [
                styles.iconButton,
                compact && styles.iconButtonCompact,
                pressed && styles.pressedScale,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Global search"
            >
              <Search size={17} color="#E2E8F0" strokeWidth={2.1} />
            </Pressable>

            <Pressable
              onPress={onPressNotifications}
              style={({ pressed }) => [
                styles.iconButton,
                compact && styles.iconButtonCompact,
                pressed && styles.pressedScale,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Notifications${unreadNotificationsCount > 0 ? `, ${unreadNotificationsCount} unread` : ''}`}
            >
              <Bell size={17} color="#E2E8F0" strokeWidth={2.1} />
              {unreadNotificationsCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable
              onPress={onPressBackup}
              style={({ pressed }) => [
                styles.iconButton,
                compact && styles.iconButtonCompact,
                pressed && styles.pressedScale,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Local backup and restore"
            >
              <CloudUpload size={17} color="#E2E8F0" strokeWidth={2.1} />
            </Pressable>

            <Pressable
              onPress={() => setProfileOpen((prev) => !prev)}
              style={({ pressed }) => [pressed && styles.pressedScale]}
              accessibilityRole="button"
              accessibilityLabel="Open profile menu"
            >
              <LinearGradient
                colors={['#A855F7', '#6366F1', '#38BDF8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.avatarRing, compact && styles.avatarRingCompact]}
              >
                <View style={styles.avatarInner}>
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                  ) : (
                    <Text style={styles.avatarInitial}>
                      {(userName || 'P').charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* Collapsible Navigation Menu Modal */}
        <Modal
          visible={menuOpen}
          transparent
          animationType="none"
          onRequestClose={() => setMenuOpen(false)}
        >
          <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
            <Animated.View
              style={[
                styles.navDrawerCard,
                glassWeb,
                {
                  opacity: menuAnim,
                  transform: [
                    {
                      translateY: menuAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-12, 0],
                      }),
                    },
                    {
                      scale: menuAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.96, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Pressable onPress={(e) => e.stopPropagation?.()}>
                <View style={styles.drawerHeader}>
                  <Text style={styles.drawerTitle}>Workspace Navigation</Text>
                  <Pressable onPress={() => setMenuOpen(false)} hitSlop={8}>
                    <X size={16} color="#94A3B8" />
                  </Pressable>
                </View>

                {navItems.map((item) => {
                  const IconComp = item.Icon;
                  return (
                    <Pressable
                      key={item.tab}
                      onPress={() => {
                        setMenuOpen(false);
                        onNavigateTab(item.tab);
                      }}
                      style={({ pressed }) => [
                        styles.drawerRow,
                        pressed && { backgroundColor: 'rgba(255,255,255,0.06)' },
                      ]}
                    >
                      <View style={[styles.drawerIconBox, { backgroundColor: `${item.color}1E` }]}>
                        <IconComp size={16} color={item.color} strokeWidth={2.1} />
                      </View>
                      <Text style={styles.drawerLabel}>{item.label}</Text>
                      <ChevronRight size={15} color="#64748B" />
                    </Pressable>
                  );
                })}
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>

        {/* Profile Quick Menu Modal */}
        <Modal
          visible={profileOpen}
          transparent
          animationType="none"
          onRequestClose={() => setProfileOpen(false)}
        >
          <Pressable style={styles.menuBackdrop} onPress={() => setProfileOpen(false)}>
            <Animated.View
              style={[
                styles.profileCard,
                glassWeb,
                {
                  opacity: profileAnim,
                  transform: [
                    {
                      translateY: profileAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-12, 0],
                      }),
                    },
                    {
                      scale: profileAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.96, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Pressable onPress={(e) => e.stopPropagation?.()}>
                <View style={styles.profileSummary}>
                  <View style={styles.profileBadge}>
                    <User size={16} color="#A78BFA" />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.profileName} numberOfLines={1}>
                      {userName || 'Workspace User'}
                    </Text>
                    {!!workspaceId && (
                      <Text style={styles.profileId} numberOfLines={1}>
                        ID: {workspaceId}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.profileDivider} />

                <Pressable
                  onPress={() => {
                    setProfileOpen(false);
                    onPressBackup();
                  }}
                  style={({ pressed }) => [
                    styles.drawerRow,
                    pressed && { backgroundColor: 'rgba(255,255,255,0.06)' },
                  ]}
                >
                  <View style={[styles.drawerIconBox, { backgroundColor: 'rgba(16,185,129,0.18)' }]}>
                    <CloudUpload size={15} color="#34D399" />
                  </View>
                  <Text style={styles.drawerLabel}>Local Backup & Restore</Text>
                  <ChevronRight size={14} color="#64748B" />
                </Pressable>

                {onStartTour && (
                  <Pressable
                    onPress={() => {
                      setProfileOpen(false);
                      onStartTour();
                    }}
                    style={({ pressed }) => [
                      styles.drawerRow,
                      pressed && { backgroundColor: 'rgba(255,255,255,0.06)' },
                    ]}
                  >
                    <View style={[styles.drawerIconBox, { backgroundColor: 'rgba(168,85,247,0.18)' }]}>
                      <Sparkles size={15} color="#C084FC" />
                    </View>
                    <Text style={styles.drawerLabel}>Replay Guided Tour</Text>
                    <ChevronRight size={14} color="#64748B" />
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    setProfileOpen(false);
                    onNavigateTab('More');
                  }}
                  style={({ pressed }) => [
                    styles.drawerRow,
                    pressed && { backgroundColor: 'rgba(255,255,255,0.06)' },
                  ]}
                >
                  <View style={[styles.drawerIconBox, { backgroundColor: 'rgba(99,102,241,0.18)' }]}>
                    <Settings size={15} color="#818CF8" />
                  </View>
                  <Text style={styles.drawerLabel}>Profile & App Settings</Text>
                  <ChevronRight size={14} color="#64748B" />
                </Pressable>
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>
      </>
    );
  }
);

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 8,
    gap: 8,
    minWidth: 0,
  },
  barCompact: {
    paddingVertical: 6,
    marginBottom: 6,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  logoWordmark: {
    width: 92,
    height: 24,
  },
  logoWordmarkCompact: {
    width: 76,
    height: 20,
  },
  brandDivider: {
    width: 1,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  planoraTitle: {
    fontFamily: FontFamilies.displayBold,
    fontSize: 15,
    color: '#E2E8F0',
    letterSpacing: 1.4,
  },
  planoraTitleCompact: {
    fontSize: 13,
    letterSpacing: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  rightGroupCompact: {
    gap: 6,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(17, 25, 49, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconButtonCompact: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  pressedScale: {
    transform: [{ scale: 0.94 }],
    opacity: 0.85,
  },
  unreadBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#0B1022',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  unreadText: {
    fontFamily: FontFamilies.displayBold,
    fontSize: 9,
    color: '#FFFFFF',
  },
  avatarRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    padding: 1.5,
  },
  avatarRingCompact: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 18.5,
    backgroundColor: '#1E1B4B',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontFamily: FontFamilies.displayBold,
    fontSize: 15,
    color: '#F8FAFC',
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 6, 16, 0.52)',
  },
  navDrawerCard: {
    position: 'absolute',
    top: 66,
    left: 16,
    width: 268,
    maxWidth: '88%',
    backgroundColor: PlanoraSurface.glassFillElevated,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    padding: 12,
  },
  profileCard: {
    position: 'absolute',
    top: 66,
    right: 16,
    width: 264,
    maxWidth: '88%',
    backgroundColor: PlanoraSurface.glassFillElevated,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    padding: 12,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 10,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  drawerTitle: {
    fontFamily: FontFamilies.displaySemiBold,
    fontSize: 13,
    color: '#CBD5E1',
    letterSpacing: 0.2,
  },
  drawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 12,
  },
  drawerIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerLabel: {
    flex: 1,
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 13.5,
    color: '#F1F5F9',
  },
  profileSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  profileBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontFamily: FontFamilies.displayBold,
    fontSize: 14.5,
    color: '#F8FAFC',
  },
  profileId: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 1,
  },
  profileDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 8,
  },
});
