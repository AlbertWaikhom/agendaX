import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  CloudDownload,
  CloudUpload,
  Database as DatabaseIcon,
  FileArchive,
  FolderOpen,
  GitMerge,
  HardDrive,
  History,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { BackupService } from '../../services/backupService';
import { RestoreResult, RestoreService } from '../../services/restoreService';
import {
  BackupMode,
  BackupProgressEvent,
  RestoreMode,
  RestoreProgressEvent,
  WorkspaceStorageStats,
} from '../../services/backup/backupManifest';
import { ValidatedBackupInspection } from '../../services/backup/backupValidation.service';
import { ResponsiveModal } from '../../components/ui/ResponsiveModal';
import {
  AnimatedCard,
  AnimatedGradientButton,
  AnimatedProgressBar,
  AnimatedTab,
} from '../../components/animations';

interface BackupRestoreModalProps {
  visible: boolean;
  onClose: () => void;
}

type ModalTab = 'export' | 'import' | 'history';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDateLabel(iso?: string | null): string {
  if (!iso) return 'No backup yet';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  visible,
  onClose,
}) => {
  const { semantic, isDark } = useTheme();
  const { reloadWorkspace } = useWorkspace();

  const [activeTab, setActiveTab] = useState<ModalTab>('export');
  const [stats, setStats] = useState<WorkspaceStorageStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Export state
  const [backupMode, setBackupMode] = useState<BackupMode>('complete');
  const [usePassword, setUsePassword] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<BackupProgressEvent | null>(null);
  const [exportBanner, setExportBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const exportCancelRef = useRef({ current: false });

  // Import state
  const [pickedFile, setPickedFile] = useState<{
    uri?: string;
    webFile?: any;
    fileName?: string;
  } | null>(null);
  const [inspection, setInspection] = useState<ValidatedBackupInspection | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [importPassword, setImportPassword] = useState('');
  const [isInspecting, setIsInspecting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState<RestoreProgressEvent | null>(null);
  const [pendingReplaceConfirm, setPendingReplaceConfirm] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [restoreCompleteSummary, setRestoreCompleteSummary] = useState<{
    mode: RestoreMode;
    result: RestoreResult;
  } | null>(null);

  const loadStorageStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const nextStats = await BackupService.getStorageStats();
      setStats(nextStats);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      loadStorageStats();
      setExportBanner(null);
      setImportError(null);
      setPendingReplaceConfirm(false);
      setRestoreCompleteSummary(null);
    }
  }, [loadStorageStats, visible]);

  const handleStartCompleteExport = async () => {
    if (usePassword && exportPassword.trim().length < 4) {
      setExportBanner({
        type: 'error',
        text: 'Please enter a backup password with at least 4 characters.',
      });
      return;
    }

    exportCancelRef.current.current = false;
    setIsExporting(true);
    setExportBanner(null);
    setExportProgress({
      stage: 'preparing_db',
      label: 'Preparing database',
      progress: 5,
      detail: 'Initializing export...',
    });

    try {
      const res = await BackupService.exportCompleteZipArchive({
        mode: backupMode,
        password: usePassword ? exportPassword : undefined,
        onProgress: (ev) => setExportProgress(ev),
        cancelledRef: exportCancelRef.current,
      });

      if (res.success) {
        setExportBanner({
          type: 'success',
          text: res.message || `Archive ${res.fileName || ''} exported cleanly.`,
        });
        await loadStorageStats();
      } else {
        setExportBanner({
          type: 'error',
          text: res.error || 'Backup export failed.',
        });
      }
    } catch (e: any) {
      setExportBanner({
        type: 'error',
        text: e?.message || 'Backup export failed.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleCancelExport = () => {
    exportCancelRef.current.current = true;
  };

  const handleExportQuickJson = async () => {
    setIsExporting(true);
    setExportBanner(null);
    try {
      const res = await BackupService.exportBackup();
      if (res.success) {
        setExportBanner({ type: 'success', text: res.message || 'JSON backup created.' });
      } else {
        setExportBanner({ type: 'error', text: res.error || 'JSON export failed.' });
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handlePickImportFile = async () => {
    setIsInspecting(true);
    setImportError(null);
    setInspection(null);
    setNeedsPassword(false);
    setImportPassword('');
    setPendingReplaceConfirm(false);
    setRestoreCompleteSummary(null);
    setRestoreProgress(null);

    try {
      const picked = await BackupService.pickBackupArchive();
      if (picked.cancelled) {
        return;
      }

      setPickedFile({
        uri: picked.uri,
        webFile: picked.webFile,
        fileName: picked.fileName,
      });

      if (picked.inspection?.requiresPassword) {
        setNeedsPassword(true);
        setInspection(picked.inspection);
        return;
      }

      if (!picked.success || !picked.inspection?.success) {
        setImportError(picked.error || picked.inspection?.error || 'Invalid AgendaX backup file.');
        return;
      }

      setInspection(picked.inspection);
    } catch (e: any) {
      setImportError(e?.message || 'Failed to read selected backup file.');
    } finally {
      setIsInspecting(false);
    }
  };

  const handleUnlockEncryptedArchive = async () => {
    if (!pickedFile?.uri) return;
    if (!importPassword.trim()) {
      setImportError('Enter the backup password to unlock this archive.');
      return;
    }

    setIsInspecting(true);
    setImportError(null);
    try {
      const unlocked = await BackupService.unlockEncryptedZip(
        pickedFile.uri,
        importPassword,
        pickedFile.webFile
      );
      if (!unlocked.success) {
        setImportError(unlocked.error || 'Incorrect password or corrupted archive.');
        return;
      }
      setNeedsPassword(false);
      setInspection(unlocked);
    } catch (e: any) {
      setImportError(e?.message || 'Failed to decrypt backup archive.');
    } finally {
      setIsInspecting(false);
    }
  };

  const runRestoreMode = async (mode: RestoreMode) => {
    if (!inspection || !inspection.success) return;

    setIsRestoring(true);
    setPendingReplaceConfirm(false);
    setImportError(null);
    setRestoreCompleteSummary(null);
    setRestoreProgress({
      stage: 'validating',
      label: 'Validating backup',
      progress: 8,
      detail: 'Preparing restore pipeline...',
    });

    try {
      const res = await RestoreService.executeRestore({
        inspection,
        mode,
        onProgress: (ev) => setRestoreProgress(ev),
      });

      if (!res.success) {
        setImportError(res.error || 'Restore operation failed safely.');
        return;
      }

      await reloadWorkspace();
      await loadStorageStats();
      setRestoreCompleteSummary({ mode, result: res });
    } catch (e: any) {
      setImportError(e?.message || 'Unexpected error during restore.');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Backup & Restore Workspace"
      subtitle="Complete offline SQLite snapshot, media archive & cross-device migration"
      drawerWidth={580}
    >
      <View style={styles.rootStack}>
        {/* Top Modal Section Tabs */}
        <AnimatedTab
          moduleKey="settings"
          value={activeTab}
          onChange={setActiveTab}
          scrollable
          options={[
            {
              id: 'export',
              label: 'Export Backup',
              icon: (
                <CloudUpload
                  size={13.5}
                  color={activeTab === 'export' ? '#FFFFFF' : semantic.textSecondary}
                />
              ),
            },
            {
              id: 'import',
              label: 'Import & Restore',
              icon: (
                <CloudDownload
                  size={13.5}
                  color={activeTab === 'import' ? '#FFFFFF' : semantic.textSecondary}
                />
              ),
            },
            {
              id: 'history',
              label: 'History',
              count: stats?.history.length || 0,
              icon: (
                <History
                  size={13.5}
                  color={activeTab === 'history' ? '#FFFFFF' : semantic.textSecondary}
                />
              ),
            },
          ]}
        />

        {/* Storage & Backup Telemetry Cards */}
        <View style={styles.telemetryGrid}>
          <AnimatedCard index={0} padding={12} radius={14} style={styles.telemetryCard}>
            <View style={styles.telHead}>
              <Clock size={14} color={semantic.primary} />
              <Text style={[styles.telLbl, { color: semantic.textSecondary }]}>Last Backup</Text>
            </View>
            <Text style={[styles.telValSmall, { color: semantic.textPrimary }]} numberOfLines={1}>
              {loadingStats ? 'Scanning...' : formatDateLabel(stats?.lastBackupAt)}
            </Text>
          </AnimatedCard>

          <AnimatedCard index={1} padding={12} radius={14} style={styles.telemetryCard}>
            <View style={styles.telHead}>
              <DatabaseIcon size={14} color={semantic.eventAccent} />
              <Text style={[styles.telLbl, { color: semantic.textSecondary }]}>SQLite + Records</Text>
            </View>
            <Text style={[styles.telVal, { color: semantic.textPrimary }]}>
              {stats ? `${stats.totalRecords} • ${formatBytes(stats.databaseBytes)}` : '—'}
            </Text>
          </AnimatedCard>

          <AnimatedCard index={2} padding={12} radius={14} style={styles.telemetryCard}>
            <View style={styles.telHead}>
              <HardDrive size={14} color={semantic.expenseAccent} />
              <Text style={[styles.telLbl, { color: semantic.textSecondary }]}>Media Files</Text>
            </View>
            <Text style={[styles.telVal, { color: semantic.textPrimary }]}>
              {stats ? `${stats.mediaFilesCount} files • ${formatBytes(stats.mediaBytes)}` : '—'}
            </Text>
          </AnimatedCard>

          <AnimatedCard index={3} padding={12} radius={14} style={styles.telemetryCard}>
            <View style={styles.telHead}>
              <FileArchive size={14} color={semantic.noteAccent} />
              <Text style={[styles.telLbl, { color: semantic.textSecondary }]}>Est. ZIP Size</Text>
            </View>
            <Text style={[styles.telVal, { color: semantic.textPrimary }]}>
              {stats ? formatBytes(stats.estimatedBackupBytes) : '—'}
            </Text>
          </AnimatedCard>
        </View>

        {/* ================= EXPORT TAB ================= */}
        {activeTab === 'export' && (
          <View style={styles.tabStack}>
            {/* Backup Scope Selector */}
            <View
              style={[
                styles.panelCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
                !isDark && ThemeShadows.sm,
              ]}
            >
              <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                Backup Contents
              </Text>

              <Pressable
                onPress={() => setBackupMode('complete')}
                style={[
                  styles.modeOption,
                  {
                    backgroundColor:
                      backupMode === 'complete' ? semantic.taskPastel : semantic.surfaceSecondary,
                    borderColor: backupMode === 'complete' ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <View style={styles.modeHeadRow}>
                  <Archive size={16} color={semantic.primary} />
                  <Text style={[styles.modeTitle, { color: semantic.textPrimary }]}>
                    Complete Backup
                  </Text>
                  <View style={[styles.recBadge, { backgroundColor: semantic.successBg }]}>
                    <Text style={[styles.recBadgeText, { color: semantic.successText }]}>
                      Recommended
                    </Text>
                  </View>
                </View>
                <Text style={[styles.modeDesc, { color: semantic.textSecondary }]}>
                  Packages full SQLite database snapshot, handwriting strokes, drawings, tables,
                  subscriptions, and all stored images, receipts, PDFs & audio recordings.
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setBackupMode('data_only')}
                style={[
                  styles.modeOption,
                  {
                    backgroundColor:
                      backupMode === 'data_only' ? semantic.warningBg : semantic.surfaceSecondary,
                    borderColor: backupMode === 'data_only' ? semantic.warning : semantic.border,
                  },
                ]}
              >
                <View style={styles.modeHeadRow}>
                  <DatabaseIcon size={16} color={semantic.noteAccent} />
                  <Text style={[styles.modeTitle, { color: semantic.textPrimary }]}>
                    Data-Only Backup
                  </Text>
                </View>
                <Text style={[styles.modeDesc, { color: semantic.textSecondary }]}>
                  Exports SQLite records, tasks, finances, editable strokes & settings without physical
                  media binaries.
                </Text>
              </Pressable>

              {backupMode === 'data_only' && (
                <View
                  style={[
                    styles.noticeBox,
                    { backgroundColor: semantic.warningBg, borderColor: `${semantic.warning}60` },
                  ]}
                >
                  <AlertTriangle size={15} color={semantic.warningText} />
                  <Text style={[styles.noticeText, { color: semantic.warningText }]}>
                    Media files (photos, expense receipts, audio recordings, PDFs) will NOT be included
                    and may appear missing if restored on a different device.
                  </Text>
                </View>
              )}
            </View>

            {/* Security & Optional Password Encryption */}
            <View
              style={[
                styles.panelCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
                !isDark && ThemeShadows.sm,
              ]}
            >
              <View style={styles.switchRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.inlineIconTitle}>
                    <Lock size={15} color={semantic.primary} />
                    <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                      Password-Protected Encryption
                    </Text>
                  </View>
                  <Text style={[styles.modeDesc, { color: semantic.textSecondary }]}>
                    Encrypt SQLite database & preferences with your password before compressing.
                  </Text>
                </View>
                <Switch
                  value={usePassword}
                  onValueChange={setUsePassword}
                  trackColor={{ false: semantic.border, true: semantic.primary }}
                />
              </View>

              {usePassword ? (
                <View style={styles.passwordInputRow}>
                  <KeyRound size={15} color={semantic.primary} />
                  <TextInput
                    value={exportPassword}
                    onChangeText={setExportPassword}
                    placeholder="Enter backup encryption password (min 4 chars)"
                    placeholderTextColor={semantic.textMuted}
                    secureTextEntry
                    style={[styles.passwordInput, { color: semantic.textPrimary }]}
                  />
                </View>
              ) : (
                <View
                  style={[
                    styles.noticeBox,
                    {
                      backgroundColor: semantic.surfaceSecondary,
                      borderColor: semantic.border,
                    },
                  ]}
                >
                  <ShieldAlert size={15} color={semantic.textSecondary} />
                  <Text style={[styles.noticeText, { color: semantic.textSecondary }]}>
                    Standard ZIP compression is not encrypted. Enable password protection above when
                    transferring sensitive financial records or private notes externally.
                  </Text>
                </View>
              )}
            </View>

            {/* Real Export Progress */}
            {exportProgress && (
              <View
                style={[
                  styles.progressCard,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                <View style={styles.progressHead}>
                  <Text style={[styles.progressStageText, { color: semantic.textPrimary }]}>
                    {exportProgress.label}
                  </Text>
                  <Text style={[styles.progressPctText, { color: semantic.primary }]}>
                    {exportProgress.progress}%
                  </Text>
                </View>
                <AnimatedProgressBar progress={exportProgress.progress} height={8} />
                {!!exportProgress.detail && (
                  <Text style={[styles.progressDetail, { color: semantic.textSecondary }]}>
                    {exportProgress.detail}
                  </Text>
                )}
              </View>
            )}

            {exportBanner && (
              <View
                style={[
                  styles.noticeBox,
                  {
                    backgroundColor:
                      exportBanner.type === 'success' ? semantic.successBg : semantic.dangerBg,
                    borderColor:
                      exportBanner.type === 'success' ? semantic.success : semantic.danger,
                  },
                ]}
              >
                {exportBanner.type === 'success' ? (
                  <CheckCircle2 size={15} color={semantic.successText} />
                ) : (
                  <XCircle size={15} color={semantic.dangerText} />
                )}
                <Text
                  style={[
                    styles.noticeText,
                    {
                      color:
                        exportBanner.type === 'success' ? semantic.successText : semantic.dangerText,
                    },
                  ]}
                >
                  {exportBanner.text}
                </Text>
              </View>
            )}

            {/* Primary Export Actions */}
            <View style={styles.actionsRow}>
              <AnimatedGradientButton
                title={
                  isExporting
                    ? 'Creating Archive...'
                    : backupMode === 'complete'
                      ? 'Export Complete Backup'
                      : 'Export Data-Only ZIP'
                }
                icon={<Archive size={16} color="#FFFFFF" />}
                loading={isExporting}
                onPress={handleStartCompleteExport}
                style={{ flex: 1 }}
              />

              {isExporting ? (
                <Pressable
                  onPress={handleCancelExport}
                  style={[
                    styles.secondaryActionBtn,
                    { backgroundColor: semantic.dangerBg, borderColor: semantic.danger },
                  ]}
                >
                  <Text style={[styles.secondaryActionTxt, { color: semantic.dangerText }]}>
                    Cancel
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleExportQuickJson}
                  style={[
                    styles.secondaryActionBtn,
                    { backgroundColor: semantic.surface, borderColor: semantic.border },
                  ]}
                >
                  <Text style={[styles.secondaryActionTxt, { color: semantic.textPrimary }]}>
                    Quick JSON
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* ================= IMPORT & RESTORE TAB ================= */}
        {activeTab === 'import' && (
          <View style={styles.tabStack}>
            <View
              style={[
                styles.panelCard,
                { backgroundColor: semantic.surface, borderColor: semantic.border },
                !isDark && ThemeShadows.sm,
              ]}
            >
              <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                Select Portable AgendaX Backup
              </Text>
              <Text style={[styles.modeDesc, { color: semantic.textSecondary }]}>
                Supports v2 Complete Portable ZIP archives (.zip), v1 ZIP archives, and JSON
                backups. Validates checksums, extracts media safely, and migrates paths to this device.
              </Text>

              <AnimatedGradientButton
                title={isInspecting ? 'Inspecting Archive...' : 'Import Backup (.zip / .json)'}
                icon={<FolderOpen size={16} color="#FFFFFF" />}
                loading={isInspecting}
                onPress={handlePickImportFile}
                colors={['#4379DE', '#635BDB']}
              />
            </View>

            {/* Encrypted Backup Password Unlock */}
            {needsPassword && pickedFile && (
              <View
                style={[
                  styles.panelCard,
                  { backgroundColor: semantic.taskPastel, borderColor: semantic.primary },
                ]}
              >
                <View style={styles.inlineIconTitle}>
                  <Unlock size={16} color={semantic.primary} />
                  <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                    Unlock Encrypted Archive
                  </Text>
                </View>
                <Text style={[styles.modeDesc, { color: semantic.textSecondary }]}>
                  {pickedFile.fileName} is password-encrypted. Enter its password to verify & preview
                  contents.
                </Text>
                <View style={styles.passwordInputRow}>
                  <KeyRound size={15} color={semantic.primary} />
                  <TextInput
                    value={importPassword}
                    onChangeText={setImportPassword}
                    placeholder="Enter backup password..."
                    placeholderTextColor={semantic.textMuted}
                    secureTextEntry
                    style={[styles.passwordInput, { color: semantic.textPrimary }]}
                  />
                </View>
                <AnimatedGradientButton
                  title="Decrypt & Validate"
                  icon={<ShieldCheck size={15} color="#FFFFFF" />}
                  compact
                  loading={isInspecting}
                  onPress={handleUnlockEncryptedArchive}
                />
              </View>
            )}

            {importError && (
              <View
                style={[
                  styles.noticeBox,
                  { backgroundColor: semantic.dangerBg, borderColor: semantic.danger },
                ]}
              >
                <XCircle size={15} color={semantic.dangerText} />
                <Text style={[styles.noticeText, { color: semantic.dangerText }]}>{importError}</Text>
              </View>
            )}

            {/* Verified Inspection Preview */}
            {inspection?.success && inspection.summary && !restoreCompleteSummary && (
              <View
                style={[
                  styles.panelCard,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                  !isDark && ThemeShadows.sm,
                ]}
              >
                <View style={styles.previewHeader}>
                  <View style={styles.inlineIconTitle}>
                    <ShieldCheck size={16} color={semantic.successText} />
                    <Text style={[styles.sectionTitle, { color: semantic.textPrimary }]}>
                      Backup Verified
                    </Text>
                  </View>
                  <View style={[styles.recBadge, { backgroundColor: semantic.successBg }]}>
                    <Text style={[styles.recBadgeText, { color: semantic.successText }]}>
                      {inspection.summary.format}
                    </Text>
                  </View>
                </View>

                <View style={styles.summaryMetaGrid}>
                  <Text style={[styles.metaChip, { color: semantic.textSecondary }]}>
                    User: <Text style={{ color: semantic.textPrimary }}>{inspection.summary.userName}</Text>
                  </Text>
                  <Text style={[styles.metaChip, { color: semantic.textSecondary }]}>
                    Schema v{inspection.summary.schemaVersion} •{' '}
                    {formatDateLabel(inspection.summary.exportedAt)}
                  </Text>
                </View>

                <View style={styles.countsGrid}>
                  <View style={[styles.countChip, { backgroundColor: semantic.surfaceSecondary }]}>
                    <Text style={[styles.countNum, { color: semantic.primary }]}>
                      {inspection.summary.tasksCount}
                    </Text>
                    <Text style={[styles.countLbl, { color: semantic.textSecondary }]}>Tasks</Text>
                  </View>
                  <View style={[styles.countChip, { backgroundColor: semantic.surfaceSecondary }]}>
                    <Text style={[styles.countNum, { color: semantic.eventAccent }]}>
                      {inspection.summary.eventsCount}
                    </Text>
                    <Text style={[styles.countLbl, { color: semantic.textSecondary }]}>Events</Text>
                  </View>
                  <View style={[styles.countChip, { backgroundColor: semantic.surfaceSecondary }]}>
                    <Text style={[styles.countNum, { color: semantic.expenseAccent }]}>
                      {inspection.summary.expensesCount}
                    </Text>
                    <Text style={[styles.countLbl, { color: semantic.textSecondary }]}>Expenses</Text>
                  </View>
                  <View style={[styles.countChip, { backgroundColor: semantic.surfaceSecondary }]}>
                    <Text style={[styles.countNum, { color: semantic.noteAccent }]}>
                      {inspection.summary.notesCount}
                    </Text>
                    <Text style={[styles.countLbl, { color: semantic.textSecondary }]}>Notes</Text>
                  </View>
                  <View style={[styles.countChip, { backgroundColor: semantic.surfaceSecondary }]}>
                    <Text style={[styles.countNum, { color: semantic.primary }]}>
                      {inspection.summary.subscriptionsCount}
                    </Text>
                    <Text style={[styles.countLbl, { color: semantic.textSecondary }]}>Subs</Text>
                  </View>
                  <View style={[styles.countChip, { backgroundColor: semantic.surfaceSecondary }]}>
                    <Text style={[styles.countNum, { color: semantic.expenseAccent }]}>
                      {inspection.summary.mediaFilesCount}
                    </Text>
                    <Text style={[styles.countLbl, { color: semantic.textSecondary }]}>Media</Text>
                  </View>
                </View>

                {pendingReplaceConfirm ? (
                  <View
                    style={[
                      styles.confirmBox,
                      { backgroundColor: semantic.dangerBg, borderColor: semantic.danger },
                    ]}
                  >
                    <Text style={[styles.confirmTitle, { color: semantic.dangerText }]}>
                      Replace Existing Workspace Data?
                    </Text>
                    <Text style={[styles.noticeText, { color: semantic.dangerText }]}>
                      This replaces all current SQLite records with this backup. AgendaX will
                      automatically save a recoverable pre-restore safety backup before modifying data.
                    </Text>
                    <View style={styles.actionsRow}>
                      <Pressable
                        onPress={() => setPendingReplaceConfirm(false)}
                        style={[
                          styles.secondaryActionBtn,
                          { backgroundColor: semantic.surface, borderColor: semantic.border },
                        ]}
                      >
                        <Text style={[styles.secondaryActionTxt, { color: semantic.textPrimary }]}>
                          Cancel
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => runRestoreMode('replace')}
                        style={[
                          styles.dangerConfirmBtn,
                          { backgroundColor: semantic.danger },
                        ]}
                      >
                        <Text style={styles.dangerConfirmTxt}>Confirm Replace All</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <View style={styles.actionsRow}>
                    <Pressable
                      disabled={isRestoring}
                      onPress={() => runRestoreMode('merge')}
                      style={[
                        styles.secondaryActionBtn,
                        {
                          flex: 1,
                          backgroundColor: semantic.taskPastel,
                          borderColor: semantic.primary,
                        },
                      ]}
                    >
                      <GitMerge size={15} color={semantic.primary} />
                      <Text style={[styles.secondaryActionTxt, { color: semantic.primary }]}>
                        Merge With Existing
                      </Text>
                    </Pressable>

                    <AnimatedGradientButton
                      title="Replace Existing Data"
                      icon={<RefreshCw size={15} color="#FFFFFF" />}
                      colors={['#E05265', '#EF6575']}
                      disabled={isRestoring}
                      onPress={() => setPendingReplaceConfirm(true)}
                      style={{ flex: 1 }}
                    />
                  </View>
                )}
              </View>
            )}

            {/* Real Restore Stage Progress */}
            {restoreProgress && (
              <View
                style={[
                  styles.progressCard,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                <View style={styles.progressHead}>
                  <Text style={[styles.progressStageText, { color: semantic.textPrimary }]}>
                    {restoreProgress.label}
                  </Text>
                  <Text style={[styles.progressPctText, { color: semantic.primary }]}>
                    {restoreProgress.progress}%
                  </Text>
                </View>
                <AnimatedProgressBar progress={restoreProgress.progress} height={8} />
                {!!restoreProgress.detail && (
                  <Text style={[styles.progressDetail, { color: semantic.textSecondary }]}>
                    {restoreProgress.detail}
                  </Text>
                )}
              </View>
            )}

            {/* Detailed Restore Completion Summary */}
            {restoreCompleteSummary && (
              <View
                style={[
                  styles.panelCard,
                  { backgroundColor: semantic.successBg, borderColor: semantic.success },
                ]}
              >
                <View style={styles.inlineIconTitle}>
                  <CheckCircle2 size={18} color={semantic.successText} />
                  <Text style={[styles.sectionTitle, { color: semantic.successText }]}>
                    {restoreCompleteSummary.mode === 'replace'
                      ? 'Workspace Replaced & Restored'
                      : 'Workspace Merged Cleanly'}
                  </Text>
                </View>
                <Text style={[styles.noticeText, { color: semantic.successText }]}>
                  Restored {restoreCompleteSummary.result.imported.tasks} tasks,{' '}
                  {restoreCompleteSummary.result.imported.events} events,{' '}
                  {restoreCompleteSummary.result.imported.expenses} expenses,{' '}
                  {restoreCompleteSummary.result.imported.notes} notes,{' '}
                  {restoreCompleteSummary.result.imported.notebooks || 0} notebooks,{' '}
                  {restoreCompleteSummary.result.imported.subscriptions || 0} subscriptions,{' '}
                  {restoreCompleteSummary.result.imported.urls} URLs, and{' '}
                  {restoreCompleteSummary.result.imported.mediaFiles || 0} media files.
                  {restoreCompleteSummary.result.skippedDuplicates
                    ? ` Skipped ${restoreCompleteSummary.result.skippedDuplicates} duplicates.`
                    : ''}
                  {restoreCompleteSummary.result.rescheduledNotifications
                    ? ` Rescheduled ${restoreCompleteSummary.result.rescheduledNotifications} local alerts.`
                    : ''}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ================= HISTORY TAB ================= */}
        {activeTab === 'history' && (
          <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
            {!stats || stats.history.length === 0 ? (
              <View
                style={[
                  styles.panelCard,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                ]}
              >
                <Text style={[styles.modeDesc, { color: semantic.textSecondary }]}>
                  No ZIP backups have been created on this device yet. Export a Complete Backup to
                  record backup history here.
                </Text>
              </View>
            ) : (
              <View style={styles.tabStack}>
                {stats.history.map((item, idx) => (
                  <AnimatedCard key={item.id} index={idx} padding={12} radius={13}>
                    <View style={styles.historyRow}>
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text style={[styles.modeTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
                          {item.fileName}
                        </Text>
                        <Text style={[styles.progressDetail, { color: semantic.textSecondary }]}>
                          {formatDateLabel(item.createdAt)} • {item.totalRecords} records •{' '}
                          {item.mediaFilesCount} media • {formatBytes(item.archiveBytes)}
                        </Text>
                      </View>
                      <View style={styles.historyBadges}>
                        <View
                          style={[
                            styles.recBadge,
                            {
                              backgroundColor:
                                item.mode === 'complete' ? semantic.taskPastel : semantic.warningBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.recBadgeText,
                              {
                                color:
                                  item.mode === 'complete'
                                    ? semantic.primary
                                    : semantic.warningText,
                              },
                            ]}
                          >
                            {item.mode === 'complete' ? 'Complete' : 'Data-Only'}
                          </Text>
                        </View>
                        {item.encrypted && (
                          <View style={[styles.recBadge, { backgroundColor: semantic.successBg }]}>
                            <Text style={[styles.recBadgeText, { color: semantic.successText }]}>
                              Encrypted
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </AnimatedCard>
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </ResponsiveModal>
  );
};

const styles = StyleSheet.create({
  rootStack: { gap: 14 },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  telemetryCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 140,
  },
  telHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  telLbl: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  telVal: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  telValSmall: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.2,
  },
  tabStack: { gap: 12 },
  panelCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14.5,
  },
  modeOption: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  modeHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  modeTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  modeDesc: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  recBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 99,
  },
  recBadgeText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10.5,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  inlineIconTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  passwordInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
  },
  passwordInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  progressCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 7,
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressStageText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13,
  },
  progressPctText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  progressDetail: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 11.8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  secondaryActionTxt: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryMetaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaChip: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  countsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  countChip: {
    flexGrow: 1,
    flexBasis: '29%',
    minWidth: 80,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  countNum: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  countLbl: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11,
  },
  confirmBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  confirmTitle: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13.5,
  },
  dangerConfirmBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  dangerConfirmTxt: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  historyBadges: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
});
