import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { File } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  Bell,
  Camera,
  ChevronRight,
  Code2,
  Database,
  Download,
  Info,
  Layers,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  Pencil,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { ThemeMode, TaskViewMode } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { FileStorage } from '../../storage/fileStorage';
import { NotificationService, RINGTONE_OPTIONS } from '../../services/notificationService';
import { BrowserService, BROWSER_OPTIONS } from '../../services/browserService';
import { CURRENT_APP_VERSION, UpdateService } from '../../services/updateService';

import { PageLockGuard } from '../../components/security/PageLockGuard';
import { PageHeader, SegmentedControl } from '../../components/ui/PageHeader';
import { AnimatedPage } from '../../components/animations';
import { AnimatedContainer } from '../../components/planora/AnimatedContainer';
import { ResponsiveDashboardGrid } from '../../components/dashboard/ResponsiveDashboardGrid';
import { ModalWrapper } from '../../components/common/ModalWrapper';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { CustomAlertModal, AlertButton } from '../../components/common/CustomAlertModal';
import { ThemeSelectorModal } from './ThemeSelectorModal';
import { SecuritySettingsModal } from '../../components/security/SecuritySettingsModal';
import { BackupRestoreModal } from './BackupRestoreModal';
import { AboutModal } from './AboutModal';

export const MoreScreen: React.FC = () => {
  const { theme, setTheme, semantic, colors, isDark } = useTheme();
  const layout = useResponsiveLayout();
  const {
    user,
    tasks,
    events,
    expenses,
    notes,
    urls,
    settings,
    updateUser,
    updateUserAvatar,
    removeUserAvatar,
    updateSettings,
    clearWorkspace,
    triggerTestNotification,
  } = useWorkspace();

  const [showEditName, setShowEditName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || '');

  const [showEditBudget, setShowEditBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(settings.monthlyBudget || 50000));

  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showAppSettingsModal, setShowAppSettingsModal] = useState(false);

  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isTestingSound, setIsTestingSound] = useState(false);
  const [currentBrowserPref, setCurrentBrowserPref] = useState<string | null>(null);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    icon?: any;
    iconColor?: string;
    buttons?: AlertButton[];
  }>({
    visible: false,
    title: '',
  });

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  const handleAvatarPress = () => {
    if (user?.avatarUri) {
      setAlertConfig({
        visible: true,
        title: 'Profile Picture',
        message: 'Update or remove your workspace avatar?',
        icon: 'person-circle-outline',
        iconColor: semantic.primary,
        buttons: [
          { text: 'Choose New Photo', style: 'primary', onPress: () => handlePickAvatar() },
          { text: 'Remove Photo', style: 'destructive', onPress: () => removeUserAvatar() },
          { text: 'Cancel', style: 'cancel' },
        ],
      });
    } else {
      handlePickAvatar();
    }
  };

  const handlePickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setAlertConfig({
          visible: true,
          title: 'Permission Required',
          message: 'Please allow media library access to set your profile picture.',
          icon: 'lock-closed-outline',
          iconColor: semantic.warning,
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
        setAlertConfig({
          visible: true,
          title: 'File Too Large',
          message: `Selected image is ${(asset.fileSize / (1024 * 1024)).toFixed(1)} MB. Max allowed is 10 MB.`,
          icon: 'alert-circle-outline',
          iconColor: semantic.danger,
        });
        return;
      }

      if (Platform.OS !== 'web') {
        await FileStorage.ensureDirectoriesAsync();
        const imagesDir = FileStorage.getMediaDirectory('images');
        const storedFileName = `profile_${user?.id || 'default'}.jpg`;
        const destFile = new File(imagesDir, storedFileName);
        const sourceFile = new File(asset.uri);
        sourceFile.copy(destFile);
        await updateUserAvatar(destFile.uri);
      } else {
        await updateUserAvatar(asset.uri);
      }
    } catch (e: any) {
      setAlertConfig({
        visible: true,
        title: 'Upload Failed',
        message: e?.message || 'Could not update profile image.',
        icon: 'alert-circle-outline',
        iconColor: semantic.danger,
      });
    }
  };

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    await updateUser(trimmed);
    setShowEditName(false);
  };

  const handleSaveBudget = async () => {
    const parsed = Number(budgetInput.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    await updateSettings({ monthlyBudget: Math.round(parsed) });
    setShowEditBudget(false);
  };

  const handleThemeQuickSwitch = async (mode: ThemeMode) => {
    Haptics.selectionAsync().catch(() => {});
    setTheme(mode);
    await updateSettings({ theme: mode });
  };

  const handleTestSound = async (soundId: string, soundName: string) => {
    setIsTestingSound(true);
    try {
      await NotificationService.triggerTestReminder(soundId, soundName);
      await triggerTestNotification(soundName);
    } catch {
      // fallback already handled
    } finally {
      setTimeout(() => setIsTestingSound(false), 1200);
    }
  };

  const handleCheckUpdates = async () => {
    setIsCheckingUpdate(true);
    const result = await UpdateService.checkForUpdates();
    setIsCheckingUpdate(false);

    if (result.isError) {
      setAlertConfig({
        visible: true,
        title: 'Update Lookup Failed',
        message: result.errorMessage || 'Could not reach GitHub Releases while offline.',
        icon: 'cloud-offline-outline',
        iconColor: semantic.warning,
        buttons: [{ text: 'OK', style: 'primary' }],
      });
      return;
    }

    if (result.hasUpdate) {
      setAlertConfig({
        visible: true,
        title: `Update Available (v${result.latestVersion})`,
        message: result.releaseNotes || 'A newer release is available on GitHub.',
        icon: 'sparkles-outline',
        iconColor: semantic.success,
        buttons: [
          {
            text: 'Download',
            style: 'primary',
            onPress: () => handleOpenLink(result.downloadUrl),
          },
          { text: 'Later', style: 'cancel' },
        ],
      });
    } else {
      setAlertConfig({
        visible: true,
        title: 'Up to Date',
        message: `You are running AgendaX v${result.currentVersion}.`,
        icon: 'checkmark-circle-outline',
        iconColor: semantic.success,
        buttons: [{ text: 'Great', style: 'primary' }],
      });
    }
  };

  const handleClearAllData = () => {
    setAlertConfig({
      visible: true,
      title: 'Reset Local Workspace?',
      message:
        'This permanently deletes all local tasks, events, expenses, notes, URLs, and profile settings from SQLite.',
      icon: 'warning-outline',
      iconColor: semantic.danger,
      buttons: [
        {
          text: 'Reset Everything',
          style: 'destructive',
          icon: 'trash',
          onPress: async () => {
            await clearWorkspace();
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const themeSegmentValue: 'light' | 'dark' | 'system' =
    theme === 'system' ? 'system' : isDark ? 'dark' : 'light';

  return (
    <AnimatedPage pageKey="More" style={[styles.root, { backgroundColor: semantic.background }]}>
      <PageLockGuard pageId="More" pageTitle="Settings">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: layout.isMobile ? 14 : 24 },
          ]}
        >
          <View style={styles.stage}>
            <PageHeader
              title="Settings & Preferences"
              subtitle="Personalize your workspace theme, navigation defaults, security & offline SQLite backups"
            />

            <ResponsiveDashboardGrid
              isTwoColumn={!layout.isMobile}
              leftFlex={1.15}
              rightFlex={1}
              left={
                <View style={styles.colStack}>
                  {/* Profile Card */}
                  <AnimatedContainer padding={18} delay={20}>
                    <View style={styles.profileRow}>
                      <Pressable onPress={handleAvatarPress} style={styles.avatarWrap}>
                        {user?.avatarUri ? (
                          <Image source={{ uri: user.avatarUri }} style={styles.avatarImg} />
                        ) : (
                          <LinearGradient
                            colors={['#635BDB', '#4379DE', '#9B6BE8']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.avatarPlaceholder}
                          >
                            <Text style={styles.avatarLetter}>
                              {(user?.name || 'P').charAt(0).toUpperCase()}
                            </Text>
                          </LinearGradient>
                        )}
                        <View
                          style={[
                            styles.camBadge,
                            { backgroundColor: semantic.primary, borderColor: semantic.surface },
                          ]}
                        >
                          <Camera size={11} color="#FFFFFF" />
                        </View>
                      </Pressable>

                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={styles.nameHeaderRow}>
                          <Text
                            style={[styles.userName, { color: semantic.textPrimary }]}
                            numberOfLines={1}
                          >
                            {user?.name || 'Workspace User'}
                          </Text>
                          <Pressable
                            onPress={() => {
                              setNameInput(user?.name || '');
                              setShowEditName(true);
                            }}
                            style={[
                              styles.editPill,
                              { backgroundColor: semantic.taskPastel },
                            ]}
                          >
                            <Pencil size={12} color={semantic.primary} />
                            <Text style={[styles.editPillText, { color: semantic.primary }]}>
                              Edit
                            </Text>
                          </Pressable>
                        </View>

                        <Text style={[styles.userMeta, { color: semantic.textSecondary }]}>
                          Offline Local Workspace • ID {(user?.id || 'local').slice(0, 12)}
                        </Text>

                        <View style={styles.statsStrip}>
                          <View style={[styles.statPill, { backgroundColor: semantic.taskPastel }]}>
                            <Text style={[styles.statPillText, { color: semantic.primary }]}>
                              {tasks.filter((t) => !t.archived).length} Tasks
                            </Text>
                          </View>
                          <View style={[styles.statPill, { backgroundColor: semantic.eventPastel }]}>
                            <Text style={[styles.statPillText, { color: semantic.eventAccent }]}>
                              {events.length} Events
                            </Text>
                          </View>
                          <View style={[styles.statPill, { backgroundColor: semantic.expensePastel }]}>
                            <Text style={[styles.statPillText, { color: semantic.expenseAccent }]}>
                              {expenses.length} Expenses
                            </Text>
                          </View>
                          <View style={[styles.statPill, { backgroundColor: semantic.urlPastel }]}>
                            <Text style={[styles.statPillText, { color: semantic.urlAccent }]}>
                              {urls.length} URLs
                            </Text>
                          </View>
                          <View style={[styles.statPill, { backgroundColor: semantic.notePastel }]}>
                            <Text style={[styles.statPillText, { color: semantic.noteAccent }]}>
                              {notes.length} Notes
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </AnimatedContainer>

                  {/* Appearance & Workspace Preferences */}
                  <AnimatedContainer padding={18} delay={60}>
                    <View style={styles.sectionHead}>
                      <Palette size={16} color={semantic.primary} />
                      <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                        Appearance & Layout
                      </Text>
                    </View>

                    <View style={styles.prefGroup}>
                      <View style={styles.prefRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.prefLabel, { color: semantic.textPrimary }]}>
                            Color Theme
                          </Text>
                          <Text style={[styles.prefDesc, { color: semantic.textSecondary }]}>
                            Choose Light, Dark, or follow system setting
                          </Text>
                        </View>
                      </View>

                      <SegmentedControl
                        moduleKey="settings"
                        options={[
                          {
                            id: 'light',
                            label: 'Light',
                            icon: (
                              <Sun
                                size={13}
                                color={
                                  themeSegmentValue === 'light'
                                    ? '#FFFFFF'
                                    : semantic.textSecondary
                                }
                              />
                            ),
                          },
                          {
                            id: 'dark',
                            label: 'Dark',
                            icon: (
                              <Moon
                                size={13}
                                color={
                                  themeSegmentValue === 'dark'
                                    ? '#FFFFFF'
                                    : semantic.textSecondary
                                }
                              />
                            ),
                          },
                          {
                            id: 'system',
                            label: 'System',
                            icon: (
                              <Monitor
                                size={13}
                                color={
                                  themeSegmentValue === 'system'
                                    ? '#FFFFFF'
                                    : semantic.textSecondary
                                }
                              />
                            ),
                          },
                        ]}
                        value={themeSegmentValue}
                        onChange={(m) => handleThemeQuickSwitch(m)}
                      />

                      <Pressable
                        onPress={() => setShowThemeModal(true)}
                        style={[
                          styles.linkRow,
                          { borderColor: semantic.border, backgroundColor: semantic.surfaceSecondary },
                        ]}
                      >
                        <Text style={[styles.linkRowText, { color: semantic.textPrimary }]}>
                          Explore all theme presets ({theme})
                        </Text>
                        <ChevronRight size={16} color={semantic.textMuted} />
                      </Pressable>

                      <View style={[styles.divider, { backgroundColor: semantic.divider }]} />

                      {/* Sidebar Default */}
                      <View style={styles.prefInlineRow}>
                        <View style={{ flex: 1 }}>
                          <View style={styles.inlineLabelRow}>
                            <PanelLeft size={14} color={semantic.eventAccent} />
                            <Text style={[styles.prefLabel, { color: semantic.textPrimary }]}>
                              Sidebar Default
                            </Text>
                          </View>
                          <Text style={[styles.prefDesc, { color: semantic.textSecondary }]}>
                            Initial width on tablet & desktop
                          </Text>
                        </View>
                        <SegmentedControl
                          moduleKey="settings"
                          options={[
                            { id: 'expanded', label: 'Expanded' },
                            { id: 'collapsed', label: 'Compact' },
                          ]}
                          value={settings.sidebarCollapsed ? 'collapsed' : 'expanded'}
                          onChange={(val) =>
                            updateSettings({ sidebarCollapsed: val === 'collapsed' })
                          }
                        />
                      </View>

                      <View style={[styles.divider, { backgroundColor: semantic.divider }]} />

                      {/* Default Task View */}
                      <View style={styles.prefGroup}>
                        <View style={styles.inlineLabelRow}>
                          <Layers size={14} color={semantic.primary} />
                          <Text style={[styles.prefLabel, { color: semantic.textPrimary }]}>
                            Default Tasks View
                          </Text>
                        </View>
                        <SegmentedControl
                          moduleKey="settings"
                          options={[
                            { id: 'list', label: 'List Table' },
                            { id: 'kanban', label: 'Kanban' },
                            { id: 'calendar', label: 'Calendar' },
                          ]}
                          value={settings.preferredTaskView || 'list'}
                          onChange={(val) =>
                            updateSettings({ preferredTaskView: val as TaskViewMode })
                          }
                        />
                      </View>

                      <View style={[styles.divider, { backgroundColor: semantic.divider }]} />

                      {/* Monthly Budget Target */}
                      <Pressable
                        onPress={() => {
                          setBudgetInput(String(settings.monthlyBudget || 50000));
                          setShowEditBudget(true);
                        }}
                        style={styles.prefInlineRow}
                      >
                        <View style={{ flex: 1 }}>
                          <View style={styles.inlineLabelRow}>
                            <Wallet size={14} color={semantic.expenseAccent} />
                            <Text style={[styles.prefLabel, { color: semantic.textPrimary }]}>
                              Monthly Expense Budget
                            </Text>
                          </View>
                          <Text style={[styles.prefDesc, { color: semantic.textSecondary }]}>
                            Used for dashboard & expense gauges
                          </Text>
                        </View>
                        <View style={[styles.budgetBadge, { backgroundColor: semantic.expensePastel }]}>
                          <Text style={[styles.budgetBadgeText, { color: semantic.expenseAccent }]}>
                            ₹{(settings.monthlyBudget || 50000).toLocaleString('en-IN')}
                          </Text>
                          <Pencil size={12} color={semantic.expenseAccent} />
                        </View>
                      </Pressable>
                    </View>
                  </AnimatedContainer>
                </View>
              }
              right={
                <View style={styles.colStack}>
                  {/* Security, Alerts & Backup */}
                  <AnimatedContainer padding={18} delay={100}>
                    <View style={styles.sectionHead}>
                      <ShieldCheck size={16} color={semantic.primary} />
                      <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                        Privacy, Alerts & Data
                      </Text>
                    </View>

                    <View style={styles.menuList}>
                      <Pressable
                        onPress={() => setShowSecurityModal(true)}
                        style={[styles.menuRow, { borderBottomColor: semantic.divider }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.expensePastel }]}>
                          <ShieldCheck size={17} color={semantic.expenseAccent} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            Security & App Lock
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            PIN / biometric page protection & stealth lock
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.textMuted} />
                      </Pressable>

                      <Pressable
                        onPress={() => setShowBackupModal(true)}
                        style={[styles.menuRow, { borderBottomColor: semantic.divider }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.eventPastel }]}>
                          <Database size={17} color={semantic.eventAccent} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            SQLite Backup & Restore
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Export JSON/ZIP archive or merge/restore backup
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.textMuted} />
                      </Pressable>

                      <Pressable
                        onPress={async () => {
                          const b = await BrowserService.getDefaultBrowser();
                          setCurrentBrowserPref(b);
                          setShowAppSettingsModal(true);
                        }}
                        style={[styles.menuRow, { borderBottomColor: semantic.divider }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.alarmPastel }]}>
                          <Bell size={17} color={semantic.alarmAccent} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            Alarms, Ringtones & Browser
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Configure notification tones, haptics & link launcher
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.textMuted} />
                      </Pressable>

                      {/* Quick Toggles */}
                      <View style={[styles.menuRow, { borderBottomColor: semantic.divider }]}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            Notifications & Reminders
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Schedule local device alerts
                          </Text>
                        </View>
                        <Switch
                          value={settings.notificationsEnabled}
                          onValueChange={(val) => updateSettings({ notificationsEnabled: val })}
                          trackColor={{ false: semantic.border, true: semantic.primary }}
                          thumbColor="#FFFFFF"
                        />
                      </View>

                      <View style={[styles.menuRow, { borderBottomWidth: 0 }]}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            Haptic Feedback
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Subtle tactile vibrations on mobile actions
                          </Text>
                        </View>
                        <Switch
                          value={settings.hapticFeedback}
                          onValueChange={(val) => updateSettings({ hapticFeedback: val })}
                          trackColor={{ false: semantic.border, true: semantic.primary }}
                          thumbColor="#FFFFFF"
                        />
                      </View>
                    </View>
                  </AnimatedContainer>

                  {/* App Info, Updates & Danger Zone */}
                  <AnimatedContainer padding={18} delay={140}>
                    <View style={styles.sectionHead}>
                      <Info size={16} color={semantic.primary} />
                      <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                        Application & Maintenance
                      </Text>
                    </View>

                    <View style={styles.menuList}>
                      <Pressable
                        onPress={handleCheckUpdates}
                        style={[styles.menuRow, { borderBottomColor: semantic.divider }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.urlPastel }]}>
                          {isCheckingUpdate ? (
                            <ActivityIndicator size="small" color={semantic.urlAccent} />
                          ) : (
                            <Sparkles size={17} color={semantic.urlAccent} />
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            Check for GitHub Updates
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Current build: v{CURRENT_APP_VERSION}
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.textMuted} />
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          handleOpenLink(
                            'https://github.com/AlbertWaikhom/agendaX/raw/main/agendaX-v1.04.apk'
                          )
                        }
                        style={[styles.menuRow, { borderBottomColor: semantic.divider }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.expensePastel }]}>
                          <Download size={17} color={semantic.expenseAccent} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            Standalone Android APK (v1.04)
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Direct offline installer package
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.textMuted} />
                      </Pressable>

                      <Pressable
                        onPress={() => setShowAboutModal(true)}
                        style={[styles.menuRow, { borderBottomColor: semantic.divider }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.taskPastel }]}>
                          <Info size={17} color={semantic.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.textPrimary }]}>
                            About AgendaX
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Architecture, offline storage & credits
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.textMuted} />
                      </Pressable>

                      <Pressable
                        onPress={handleClearAllData}
                        style={[styles.menuRow, { borderBottomWidth: 0 }]}
                      >
                        <View style={[styles.menuIcon, { backgroundColor: semantic.dangerBg }]}>
                          <Trash2 size={17} color={semantic.danger} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.menuTitle, { color: semantic.danger }]}>
                            Reset Workspace
                          </Text>
                          <Text style={[styles.menuSub, { color: semantic.textSecondary }]}>
                            Permanently clear all SQLite tables
                          </Text>
                        </View>
                        <ChevronRight size={17} color={semantic.danger} />
                      </Pressable>
                    </View>
                  </AnimatedContainer>

                  {/* Developer Profile Card */}
                  <AnimatedContainer padding={16} delay={180}>
                    <View style={styles.devHeader}>
                      <View style={[styles.devBadge, { backgroundColor: semantic.primary }]}>
                        <Code2 size={16} color="#FFFFFF" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.devOverline, { color: semantic.textMuted }]}>
                          DEVELOPED BY
                        </Text>
                        <Text style={[styles.devName, { color: semantic.textPrimary }]}>
                          Waikhom Albert Mangang
                        </Text>
                      </View>
                    </View>

                    <View style={styles.socialRow}>
                      <Pressable
                        onPress={() => handleOpenLink('https://github.com/AlbertWaikhom/')}
                        style={[
                          styles.socialBtn,
                          {
                            backgroundColor: semantic.surfaceSecondary,
                            borderColor: semantic.border,
                          },
                        ]}
                      >
                        <Ionicons name="logo-github" size={14} color={semantic.textPrimary} />
                        <Text style={[styles.socialText, { color: semantic.textPrimary }]}>
                          GitHub
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          handleOpenLink(
                            'https://www.linkedin.com/in/waikhom-albert-mangang-9b4362246/'
                          )
                        }
                        style={[
                          styles.socialBtn,
                          { backgroundColor: semantic.eventPastel, borderColor: `${semantic.eventAccent}35` },
                        ]}
                      >
                        <Ionicons name="logo-linkedin" size={14} color={semantic.eventAccent} />
                        <Text style={[styles.socialText, { color: semantic.eventAccent }]}>
                          LinkedIn
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          handleOpenLink('https://www.instagram.com/albert_waikhom/')
                        }
                        style={[
                          styles.socialBtn,
                          { backgroundColor: semantic.alarmPastel, borderColor: `${semantic.alarmAccent}35` },
                        ]}
                      >
                        <Ionicons name="logo-instagram" size={14} color={semantic.alarmAccent} />
                        <Text style={[styles.socialText, { color: semantic.alarmAccent }]}>
                          Instagram
                        </Text>
                      </Pressable>
                    </View>
                  </AnimatedContainer>
                </View>
              }
            />

            <View style={styles.footer}>
              <Text style={[styles.footerTitle, { color: semantic.textPrimary }]}>
                AgendaX • Plan. Organize. Track.
              </Text>
              <Text style={[styles.footerSub, { color: semantic.textMuted }]}>
                v{CURRENT_APP_VERSION} • 100% Offline SQLite Workspace
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Edit Name Modal */}
        <ModalWrapper
          visible={showEditName}
          onClose={() => setShowEditName(false)}
          title="Edit Display Name"
          subtitle="Update your workspace username"
        >
          <Input
            label="Your Name"
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Enter your name"
            autoFocus
          />
          <View style={styles.modalBtnRow}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setShowEditName(false)}
              style={{ flex: 1 }}
            />
            <Button title="Save Name" variant="primary" onPress={handleSaveName} style={{ flex: 1 }} />
          </View>
        </ModalWrapper>

        {/* Edit Monthly Budget Modal */}
        <ModalWrapper
          visible={showEditBudget}
          onClose={() => setShowEditBudget(false)}
          title="Monthly Expense Budget"
          subtitle="Set your monthly target spending limit (₹)"
        >
          <Input
            label="Monthly Target (₹)"
            value={budgetInput}
            onChangeText={setBudgetInput}
            placeholder="50000"
            keyboardType="numeric"
            autoFocus
          />
          <View style={styles.modalBtnRow}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setShowEditBudget(false)}
              style={{ flex: 1 }}
            />
            <Button
              title="Save Budget"
              variant="primary"
              onPress={handleSaveBudget}
              style={{ flex: 1 }}
            />
          </View>
        </ModalWrapper>

        <SecuritySettingsModal
          visible={showSecurityModal}
          onClose={() => setShowSecurityModal(false)}
        />

        <ThemeSelectorModal
          visible={showThemeModal}
          onClose={() => setShowThemeModal(false)}
          currentTheme={theme}
          onSelectTheme={(newTheme) => {
            setTheme(newTheme);
            updateSettings({ theme: newTheme });
          }}
        />

        <BackupRestoreModal
          visible={showBackupModal}
          onClose={() => setShowBackupModal(false)}
        />

        <AboutModal visible={showAboutModal} onClose={() => setShowAboutModal(false)} />

        {/* Alarms, Ringtone & Browser Modal */}
        <ModalWrapper
          visible={showAppSettingsModal}
          onClose={() => setShowAppSettingsModal(false)}
          title="Alarms & Browser"
          subtitle="Configure offline ringtones and default link browser"
        >
          <View style={{ gap: 16, paddingVertical: 6 }}>
            <Text style={[styles.modalSectionTitle, { color: semantic.textPrimary }]}>
              Offline Alarm Ringtone
            </Text>
            <View style={{ gap: 8 }}>
              {RINGTONE_OPTIONS.map((opt) => {
                const isSelected = (settings.reminderSound || 'default') === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.optionItem,
                      {
                        backgroundColor: isSelected
                          ? semantic.taskPastel
                          : semantic.surfaceSecondary,
                        borderColor: isSelected ? semantic.primary : semantic.border,
                      },
                    ]}
                    onPress={async () => {
                      await updateSettings({ reminderSound: opt.id });
                      handleTestSound(opt.id, opt.name);
                    }}
                  >
                    <View style={styles.optionLeft}>
                      <Ionicons
                        name={opt.icon as any}
                        size={17}
                        color={isSelected ? semantic.primary : semantic.textMuted}
                      />
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: isSelected ? semantic.primary : semantic.textPrimary },
                        ]}
                      >
                        {opt.name}
                      </Text>
                    </View>
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? semantic.primary : semantic.textMuted}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                styles.testToneBtn,
                { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}40` },
              ]}
              onPress={() => {
                const currentOpt = RINGTONE_OPTIONS.find(
                  (o) => o.id === (settings.reminderSound || 'default')
                );
                handleTestSound(
                  currentOpt?.id || 'default',
                  currentOpt?.name || 'Default Alarm'
                );
              }}
            >
              <Ionicons name="volume-high" size={17} color={semantic.primary} />
              <Text style={[styles.testToneText, { color: semantic.primary }]}>
                {isTestingSound ? 'Triggering Alert...' : 'Test Alarm & Notification'}
              </Text>
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: semantic.border }]} />

            <Text style={[styles.modalSectionTitle, { color: semantic.textPrimary }]}>
              Default Web Browser
            </Text>
            <View style={{ gap: 8 }}>
              <TouchableOpacity
                style={[
                  styles.optionItem,
                  {
                    backgroundColor:
                      currentBrowserPref === null ? semantic.taskPastel : semantic.surfaceSecondary,
                    borderColor: currentBrowserPref === null ? semantic.primary : semantic.border,
                  },
                ]}
                onPress={async () => {
                  await BrowserService.setDefaultBrowser('ask');
                  setCurrentBrowserPref(null);
                }}
              >
                <View style={styles.optionLeft}>
                  <Ionicons
                    name="help-circle-outline"
                    size={17}
                    color={currentBrowserPref === null ? semantic.primary : semantic.textMuted}
                  />
                  <Text
                    style={[
                      styles.optionLabel,
                      { color: currentBrowserPref === null ? semantic.primary : semantic.textPrimary },
                    ]}
                  >
                    Always Ask (Prompt Chooser)
                  </Text>
                </View>
                <Ionicons
                  name={currentBrowserPref === null ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={currentBrowserPref === null ? semantic.primary : semantic.textMuted}
                />
              </TouchableOpacity>

              {BROWSER_OPTIONS.map((b) => {
                const isSelected = currentBrowserPref === b.id;
                return (
                  <TouchableOpacity
                    key={b.id}
                    style={[
                      styles.optionItem,
                      {
                        backgroundColor: isSelected
                          ? semantic.taskPastel
                          : semantic.surfaceSecondary,
                        borderColor: isSelected ? semantic.primary : semantic.border,
                      },
                    ]}
                    onPress={async () => {
                      await BrowserService.setDefaultBrowser(b.id);
                      setCurrentBrowserPref(b.id);
                    }}
                  >
                    <View style={styles.optionLeft}>
                      <Ionicons
                        name={b.icon}
                        size={17}
                        color={isSelected ? semantic.primary : b.color}
                      />
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: isSelected ? semantic.primary : semantic.textPrimary },
                        ]}
                      >
                        {b.name}
                      </Text>
                    </View>
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? semantic.primary : semantic.textMuted}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ModalWrapper>

        <CustomAlertModal
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          icon={alertConfig.icon}
          iconColor={alertConfig.iconColor}
          buttons={alertConfig.buttons}
          onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
        />
      </PageLockGuard>
    </AnimatedPage>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 20, paddingBottom: 40 },
  stage: {
    width: '100%',
    maxWidth: 1380,
    alignSelf: 'center',
    gap: 16,
  },
  colStack: { gap: 16 },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImg: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  avatarPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 26,
    color: '#FFFFFF',
  },
  camBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  userName: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 20,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  editPillText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12,
  },
  userMeta: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    marginTop: 2,
  },
  statsStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  statPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statPillText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  prefGroup: {
    gap: 10,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prefInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  inlineLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prefLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 14,
  },
  prefDesc: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
    marginTop: 2,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  linkRowText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  budgetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  budgetBadgeText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  menuList: {
    gap: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 14,
  },
  menuSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
    marginTop: 1,
  },
  devHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  devBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devOverline: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  devName: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
  },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  socialText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 2,
  },
  footerTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  footerSub: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.5,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalSectionTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14.5,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13,
  },
  testToneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 11,
    borderWidth: 1,
  },
  testToneText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
});
