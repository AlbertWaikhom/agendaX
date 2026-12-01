import React, { useState } from 'react';
import {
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
  BellRing,
  CalendarPlus,
  ChevronDown,
  CloudUpload,
  FileText,
  Link2,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  PlusCircle,
  Search,
  Settings,
  Sun,
  User,
  Wallet,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ThemeGradients, ThemeShadows, ThemeTypography } from '../../theme';
import { BrandLogo } from '../ui/BrandLogo';
import { WorkspaceRouteName } from './CollapsibleSidebar';

interface GlobalHeaderProps {
  isMobile: boolean;
  onToggleSidebarOrDrawer: () => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenBackup: () => void;
  onNavigate: (route: WorkspaceRouteName) => void;
  onQuickCreate: (type: 'task' | 'event' | 'expense' | 'note' | 'url' | 'alarm') => void;
}

export const GlobalHeader: React.FC<GlobalHeaderProps> = React.memo(
  ({
    isMobile,
    onToggleSidebarOrDrawer,
    onOpenSearch,
    onOpenNotifications,
    onOpenBackup,
    onNavigate,
    onQuickCreate,
  }) => {
    const { semantic, isDark, toggleLightDark } = useTheme();
    const { user, unreadNotificationsCount } = useWorkspace();

    const [quickMenuOpen, setQuickMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);

    const quickCreateItems: Array<{
      id: 'task' | 'event' | 'expense' | 'note' | 'url' | 'alarm';
      label: string;
      Icon: any;
      color: string;
    }> = [
      { id: 'task', label: 'Create Task', Icon: PlusCircle, color: semantic.taskAccent },
      { id: 'event', label: 'Add Event', Icon: CalendarPlus, color: semantic.eventAccent },
      { id: 'expense', label: 'Add Expense', Icon: Wallet, color: semantic.expenseAccent },
      { id: 'note', label: 'Create Note', Icon: FileText, color: semantic.noteAccent },
      { id: 'url', label: 'Save URL', Icon: Link2, color: semantic.urlAccent },
      { id: 'alarm', label: 'Set Alarm', Icon: BellRing, color: semantic.alarmAccent },
    ];

    return (
      <>
        <View
          style={[
            styles.header,
            {
              backgroundColor: semantic.headerBg,
              borderBottomColor: semantic.border,
            },
          ]}
        >
          {/* Left: Sidebar Toggle + Global Search Bar */}
          <View style={styles.leftRow}>
            <Pressable
              onPress={onToggleSidebarOrDrawer}
              style={[
                styles.iconBtn,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
              accessibilityRole="button"
              accessibilityLabel={isMobile ? 'Open navigation menu' : 'Toggle sidebar'}
            >
              {isMobile ? (
                <Menu size={18} color={semantic.textPrimary} />
              ) : (
                <PanelLeft size={18} color={semantic.textPrimary} />
              )}
            </Pressable>

            {isMobile && <BrandLogo variant="wordmark" size={28} />}

            {!isMobile && (
              <Pressable
                onPress={onOpenSearch}
                style={[
                  styles.searchBar,
                  {
                    backgroundColor: semantic.surfaceSecondary,
                    borderColor: semantic.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Search tasks, events, notes, URLs, and expenses"
              >
                <Search size={15} color={semantic.textMuted} />
                <Text style={[styles.searchPlaceholder, { color: semantic.textMuted }]} numberOfLines={1}>
                  Search tasks, events, notes, URLs, expenses...
                </Text>
              </Pressable>
            )}
          </View>

          {/* Right: Quick Create, Notifications, Theme Switcher, Profile */}
          <View style={styles.rightRow}>
            {isMobile && (
              <Pressable
                onPress={onOpenSearch}
                style={[
                  styles.iconBtn,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
                accessibilityLabel="Global search"
              >
                <Search size={17} color={semantic.textPrimary} />
              </Pressable>
            )}

            {/* Quick Create Button */}
            <Pressable
              onPress={() => setQuickMenuOpen((v) => !v)}
              style={({ pressed }) => [pressed && { opacity: 0.88 }]}
              accessibilityRole="button"
              accessibilityLabel="Quick Create menu"
            >
              <LinearGradient
                colors={ThemeGradients.primaryBrand}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[styles.quickBtn, isMobile && styles.quickBtnCompact]}
              >
                <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
                {!isMobile && <Text style={styles.quickBtnText}>Quick Create</Text>}
                {!isMobile && <ChevronDown size={14} color="rgba(255,255,255,0.85)" />}
              </LinearGradient>
            </Pressable>

            {/* Notifications */}
            <Pressable
              onPress={onOpenNotifications}
              style={[
                styles.iconBtn,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
              accessibilityLabel="Notifications"
            >
              <Bell size={17} color={semantic.textPrimary} />
              {unreadNotificationsCount > 0 && (
                <View style={[styles.unreadDot, { backgroundColor: semantic.danger }]}>
                  <Text style={styles.unreadText}>
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </Pressable>

            {/* Theme Switcher */}
            {!isMobile && (
              <Pressable
                onPress={toggleLightDark}
                style={[
                  styles.iconBtn,
                  { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
                ]}
                accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              >
                {isDark ? (
                  <Sun size={17} color={semantic.warning} />
                ) : (
                  <Moon size={17} color={semantic.textSecondary} />
                )}
              </Pressable>
            )}

            {/* Profile Avatar */}
            <Pressable
              onPress={() => setProfileOpen((v) => !v)}
              style={[
                styles.avatarBtn,
                {
                  backgroundColor: user?.avatarColor || semantic.primary,
                  borderColor: semantic.border,
                },
              ]}
              accessibilityLabel="Profile menu"
            >
              {user?.avatarUri ? (
                <Image source={{ uri: user.avatarUri }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarInitial}>
                  {(user?.name || 'P').charAt(0).toUpperCase()}
                </Text>
              )}
            </Pressable>
          </View>
        </View>

        {/* Quick Create Popover */}
        <Modal
          visible={quickMenuOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setQuickMenuOpen(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setQuickMenuOpen(false)}>
            <View
              style={[
                styles.popover,
                {
                  backgroundColor: semantic.surface,
                  borderColor: semantic.border,
                  ...(isDark ? {} : ThemeShadows.lg),
                },
              ]}
            >
              <Pressable onPress={(e) => e.stopPropagation?.()}>
                <View style={[styles.popoverHeader, { borderBottomColor: semantic.divider }]}>
                  <Text style={[styles.popoverTitle, { color: semantic.textPrimary }]}>
                    Quick Create
                  </Text>
                  <Pressable onPress={() => setQuickMenuOpen(false)} hitSlop={8}>
                    <X size={16} color={semantic.textMuted} />
                  </Pressable>
                </View>
                {quickCreateItems.map((item) => {
                  const IconComp = item.Icon;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        setQuickMenuOpen(false);
                        if (Platform.OS === 'web') {
                          onQuickCreate(item.id);
                        } else {
                          setTimeout(() => onQuickCreate(item.id), 140);
                        }
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={item.label}
                      style={({ pressed }) => [
                        styles.popoverRow,
                        pressed && { backgroundColor: semantic.surfaceSecondary },
                      ]}
                    >
                      <View style={[styles.popoverIcon, { backgroundColor: `${item.color}1C` }]}>
                        <IconComp size={16} color={item.color} />
                      </View>
                      <Text style={[styles.popoverLabel, { color: semantic.textPrimary }]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </Pressable>
            </View>
          </Pressable>
        </Modal>

        {/* Profile Dropdown */}
        <Modal
          visible={profileOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setProfileOpen(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setProfileOpen(false)}>
            <View
              style={[
                styles.popover,
                {
                  backgroundColor: semantic.surface,
                  borderColor: semantic.border,
                  ...(isDark ? {} : ThemeShadows.lg),
                },
              ]}
            >
              <Pressable onPress={(e) => e.stopPropagation?.()}>
                <View style={[styles.profileHead, { borderBottomColor: semantic.divider }]}>
                  <View style={[styles.profileBadge, { backgroundColor: semantic.taskPastel }]}>
                    <User size={16} color={semantic.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.popoverTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                      {user?.name || 'Workspace User'}
                    </Text>
                    <Text style={[styles.profileSub, { color: semantic.textSecondary }]} numberOfLines={1}>
                      {user?.id || 'AGX-LOCAL'}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    setProfileOpen(false);
                    toggleLightDark();
                  }}
                  style={styles.popoverRow}
                >
                  <View style={[styles.popoverIcon, { backgroundColor: semantic.notePastel }]}>
                    {isDark ? <Sun size={16} color={semantic.warning} /> : <Moon size={16} color={semantic.primary} />}
                  </View>
                  <Text style={[styles.popoverLabel, { color: semantic.textPrimary }]}>
                    {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setProfileOpen(false);
                    onOpenBackup();
                  }}
                  style={styles.popoverRow}
                >
                  <View style={[styles.popoverIcon, { backgroundColor: semantic.expensePastel }]}>
                    <CloudUpload size={16} color={semantic.success} />
                  </View>
                  <Text style={[styles.popoverLabel, { color: semantic.textPrimary }]}>
                    Backup & Restore
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setProfileOpen(false);
                    onNavigate('More');
                  }}
                  style={styles.popoverRow}
                >
                  <View style={[styles.popoverIcon, { backgroundColor: semantic.taskPastel }]}>
                    <Settings size={16} color={semantic.primary} />
                  </View>
                  <Text style={[styles.popoverLabel, { color: semantic.textPrimary }]}>
                    Profile & Settings
                  </Text>
                </Pressable>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </>
    );
  }
);

const styles = StyleSheet.create({
  header: {
    height: 62,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexShrink: 0,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  mobileBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  mobileLogo: {
    width: 26,
    height: 26,
    borderRadius: 7,
  },
  mobileTitle: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 15,
    letterSpacing: 0.8,
  },
  searchBar: {
    flex: 1,
    maxWidth: 420,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  searchPlaceholder: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
    flex: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  quickBtn: {
    height: 38,
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickBtnCompact: {
    width: 38,
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  quickBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  unreadDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 9.5,
    color: '#FFFFFF',
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
  },
  popover: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 66 : 86,
    right: 16,
    width: 248,
    borderRadius: 16,
    borderWidth: 1,
    padding: 8,
  },
  popoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 4,
    borderBottomWidth: 1,
  },
  popoverTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  popoverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 10,
  },
  popoverIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popoverLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13.5,
  },
  profileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingBottom: 10,
    marginBottom: 4,
    borderBottomWidth: 1,
  },
  profileBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11,
  },
});
