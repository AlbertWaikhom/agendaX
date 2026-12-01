import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography, BorderRadius, Spacing } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { ModalWrapper } from '../../components/common/ModalWrapper';
import { Button } from '../../components/common/Button';

interface AboutModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(e => console.warn('Cannot open URL:', e));
  };

  return (
    <ModalWrapper visible={visible} onClose={onClose} title="About AgendaX">
      <View style={styles.header}>
        <Image
          source={require('../../../assets/product-logo.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <Text style={[styles.tagline, { color: colors.primaryLight }]}>Plan. Organize. Track.</Text>
        <Text style={[styles.version, { color: colors.textMuted }]}>Version 1.04 • Production Release (Unified Workspace, Finance, Notebook & ZIP Vault)</Text>
      </View>

      {/* What's New in v1.04 */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: `${colors.primary}12`,
            borderColor: colors.primary,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Ionicons name="sparkles" size={20} color={colors.primaryLight} />
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>What's New in v1.04</Text>
        </View>

        <View style={styles.bulletRow}>
          <Ionicons name="sunny-outline" size={16} color={colors.warning} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Dynamic Scenic Header:</Text> Real-time landscape illustrations & quotes that adapt across Morning, Afternoon, Evening, and Night.
          </Text>
        </View>

        <View style={styles.bulletRow}>
          <Ionicons name="partly-sunny-outline" size={16} color={colors.accentCyan} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Interactive Weather Pill:</Text> Live weather badge with interactive state cycling on tap.
          </Text>
        </View>

        <View style={styles.bulletRow}>
          <Ionicons name="cube-outline" size={16} color={colors.accentPurple} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>ReactBits Micro-Interactions:</Text> Spring physics feedback on Tasks, Events, Expenses mini-charts, and Alarms stat cards.
          </Text>
        </View>

        <View style={styles.bulletRow}>
          <Ionicons name="disc-outline" size={16} color={colors.primary} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Daily Focus & Productivity:</Text> Target bullseye progress tracker with dynamic milestone motivations.
          </Text>
        </View>

        <View style={styles.bulletRow}>
          <Ionicons name="search-outline" size={16} color={colors.accentEmerald} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Instant Quick Search:</Text> Live search modal across tasks, events, and notes directly from the home header.
          </Text>
        </View>

        <View style={styles.bulletRow}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>SQLite Vault Auto-Recovery:</Text> Self-healing database connection probe resolving `prepareAsync` NullPointerExceptions and securing JSON/ZIP backups.
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: `${colors.accentEmerald}15`,
            borderColor: colors.accentEmerald,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Ionicons name="logo-android" size={22} color={colors.accentEmerald} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Offline Standalone APK (v1.04)</Text>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>Direct high-speed repository download (~90 MB)</Text>
          </View>
        </View>

        <Button
          title="Download APK v1.04"
          icon="download-outline"
          onPress={() => handleOpenLink('https://github.com/AlbertWaikhom/agendaX/raw/main/agendaX-v1.04.apk')}
          style={{ marginTop: 6 }}
        />
      </View>

      {/* Developer Profile Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.glassCard,
            borderColor: colors.glassBorder,
            borderTopColor: colors.glassSpecular,
          },
        ]}
      >
        <View style={styles.devHeaderRow}>
          <View style={[styles.devIconBox, { backgroundColor: `${colors.primary}20` }]}>
            <Ionicons name="code-slash" size={20} color={colors.primaryLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.devLabel, { color: colors.textMuted }]}>DEVELOPED BY</Text>
            <Text style={[styles.devName, { color: colors.text }]}>Waikhom Albert Mangang</Text>
          </View>
        </View>

        {/* Social Links Row */}
        <View style={styles.socialButtonsRow}>
          <TouchableOpacity
            style={[styles.socialBtn, { backgroundColor: `${colors.surfaceHighlight}`, borderColor: colors.glassBorder }]}
            onPress={() => handleOpenLink('https://github.com/AlbertWaikhom/')}
            activeOpacity={0.7}
          >
            <Ionicons name="logo-github" size={18} color={colors.text} />
            <Text style={[styles.socialBtnText, { color: colors.text }]}>GitHub</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.socialBtn, { backgroundColor: '#0077B520', borderColor: '#0077B550' }]}
            onPress={() => handleOpenLink('https://www.linkedin.com/in/waikhom-albert-mangang-9b4362246/')}
            activeOpacity={0.7}
          >
            <Ionicons name="logo-linkedin" size={18} color="#0077B5" />
            <Text style={[styles.socialBtnText, { color: '#0077B5' }]}>LinkedIn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.socialBtn, { backgroundColor: '#E1306C20', borderColor: '#E1306C50' }]}
            onPress={() => handleOpenLink('https://www.instagram.com/albert_waikhom/')}
            activeOpacity={0.7}
          >
            <Ionicons name="logo-instagram" size={18} color="#E1306C" />
            <Text style={[styles.socialBtnText, { color: '#E1306C' }]}>Instagram</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Privacy & Architecture */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.glassCard,
            borderColor: colors.glassBorder,
            borderTopColor: colors.glassSpecular,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Privacy & Architecture</Text>
        <Text style={[styles.sectionBody, { color: colors.textSecondary }]}>
          AgendaX is engineered with a strict <Text style={{ color: colors.primaryLight, fontWeight: '700' }}>Local-First SQLite</Text> architecture.
          {'\n\n'}
          • 100% Zero remote server, cloud, or analytics dependency.{'\n'}
          • Relational SQLite database (`agendax.db`) with WAL performance mode.{'\n'}
          • High-priority Android alarm notifications with custom ringtone selection.{'\n'}
          • Profile picture personalization up to 10MB.{'\n'}
          • Scoped media attachment vault with cascade file cleanup.{'\n'}
          • Biometric, fingerprint, face ID, and custom PIN security protection.{'\n'}
          • Full JSON & ZIP archive backup/restore with Merge & Replace capabilities.
        </Text>
      </View>

      {/* Core Modules */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.glassCard,
            borderColor: colors.glassBorder,
            borderTopColor: colors.glassSpecular,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Core Highlights</Text>
        <View style={styles.bulletRow}>
          <Ionicons name="server" size={16} color={colors.primary} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            Local SQLite Database (`agendax.db`)
          </Text>
        </View>
        <View style={styles.bulletRow}>
          <Ionicons name="alarm" size={16} color={colors.accentEmerald} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            Android System Alarms & Custom Ringtones
          </Text>
        </View>
        <View style={styles.bulletRow}>
          <Ionicons name="person-circle" size={16} color={colors.accentPurple} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            Custom Profile Picture (up to 10MB)
          </Text>
        </View>
        <View style={styles.bulletRow}>
          <Ionicons name="attach" size={16} color={colors.accentCyan} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            Media & Document File Attachments
          </Text>
        </View>
        <View style={styles.bulletRow}>
          <Ionicons name="shield-checkmark" size={16} color={colors.success} />
          <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
            Biometrics & Page-wise PIN Security Locks
          </Text>
        </View>
      </View>
    </ModalWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  logoImage: {
    width: 220,
    height: 60,
    marginBottom: 4,
  },
  tagline: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.semibold,
    letterSpacing: 1,
    marginTop: 2,
  },
  version: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
    marginTop: 4,
  },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  devHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  devIconBox: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  devName: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.heavy,
  },
  socialButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  socialBtnText: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
  },
  sectionTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.bold,
    marginBottom: 8,
  },
  sectionBody: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
    lineHeight: 18,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  bulletText: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
    marginLeft: 8,
    flex: 1,
  },
});
