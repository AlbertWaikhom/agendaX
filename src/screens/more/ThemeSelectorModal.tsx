import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Typography, BorderRadius, Spacing } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { ModalWrapper } from '../../components/common/ModalWrapper';
import { ThemeMode } from '../../types';

interface ThemeOption {
  id: ThemeMode;
  name: string;
  description: string;
  bg: string;
  accent: string;
  previewCard: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'light',
    name: 'AgendaX Daylight',
    description: 'Clean white & pastel blue-grey workspace with indigo, royal blue, and emerald accents',
    bg: '#F0F4FA',
    accent: '#635BDB',
    previewCard: '#FFFFFF',
  },
  {
    id: 'dark',
    name: 'Midnight Navy',
    description: 'Refined deep navy dark mode built on the unified semantic palette',
    bg: '#0E1525',
    accent: '#7C74F2',
    previewCard: '#172033',
  },
  {
    id: 'system',
    name: 'System Default',
    description: 'Automatically matches your device Light or Dark appearance preference',
    bg: '#E2E8F0',
    accent: '#4379DE',
    previewCard: '#172033',
  },
  {
    id: 'sunset',
    name: 'Sunset Amber Dark',
    description: 'Warm obsidian dark mode paired with glowing amber & indigo contrast',
    bg: '#0D0806',
    accent: '#F97316',
    previewCard: '#20140F',
  },
  {
    id: 'cyber',
    name: 'Cyber Indigo Dark',
    description: 'Deep twilight dark surfaces with electric cyan & violet accents',
    bg: '#040711',
    accent: '#06B6D4',
    previewCard: '#0B132B',
  },
];

interface ThemeSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  currentTheme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
}

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  visible,
  onClose,
  currentTheme,
  onSelectTheme,
}) => {
  const { colors, semantic } = useTheme();

  const handleSelect = (themeId: ThemeMode) => {
    Haptics.selectionAsync().catch(() => {});
    onSelectTheme(themeId);
    onClose();
  };

  return (
    <ModalWrapper visible={visible} onClose={onClose} title="Choose App Theme">
      <Text style={[styles.subtitle, { color: semantic.textSecondary }]}>
        Customize how AgendaX looks across your tablet, desktop, and mobile workspace.
      </Text>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.themesList}>
        {THEME_OPTIONS.map(opt => {
          const isSelected = currentTheme === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              activeOpacity={0.85}
              onPress={() => handleSelect(opt.id)}
              style={[
                styles.themeOptionCard,
                {
                  backgroundColor: semantic.surface,
                  borderColor: isSelected ? opt.accent : semantic.border,
                  borderWidth: isSelected ? 2 : 1,
                },
                isSelected && {
                  shadowColor: opt.accent,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 10,
                  elevation: 4,
                },
              ]}
            >
              <View style={[styles.previewSquare, { backgroundColor: opt.bg, borderColor: `${opt.accent}60`, borderWidth: 1.5 }]}>
                <View style={[styles.colorOrb, { backgroundColor: opt.accent }]} />
                <View style={[styles.innerMiniCard, { backgroundColor: opt.previewCard, borderColor: `${opt.accent}40`, borderWidth: 1 }]}>
                  <View style={[styles.miniLine, { backgroundColor: opt.accent }]} />
                  <View style={[styles.miniLineSub, { backgroundColor: `${opt.accent}60` }]} />
                </View>
              </View>

              <View style={styles.themeInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.themeName, { color: semantic.textPrimary }]}>{opt.name}</Text>
                  {isSelected && (
                    <View style={[styles.activePill, { backgroundColor: `${opt.accent}20`, borderColor: opt.accent }]}>
                      <Ionicons name="checkmark-circle" size={13} color={opt.accent} />
                      <Text style={[styles.activePillText, { color: opt.accent }]}>Active</Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.themeDesc, { color: semantic.textSecondary }]}>{opt.description}</Text>
              </View>

              <View
                style={[
                  styles.radioOuter,
                  { borderColor: isSelected ? opt.accent : colors.textMuted },
                  isSelected && { backgroundColor: `${opt.accent}20` },
                ]}
              >
                {isSelected && <View style={[styles.radioInner, { backgroundColor: opt.accent }]} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </ModalWrapper>
  );
};

const styles = StyleSheet.create({
  subtitle: {
    fontFamily: Typography.fontFamily,
    fontSize: Typography.fontSize.xs,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  themesList: {
    maxHeight: 460,
  },
  themeOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.md,
    gap: 14,
  },
  previewSquare: {
    width: 60,
    height: 60,
    borderRadius: 16,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  colorOrb: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    top: -10,
    right: -10,
    opacity: 0.65,
  },
  innerMiniCard: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
    padding: 6,
    justifyContent: 'center',
    gap: 4,
  },
  miniLine: {
    width: '80%',
    height: 5,
    borderRadius: 3,
  },
  miniLineSub: {
    width: '55%',
    height: 4,
    borderRadius: 2,
  },
  themeInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  themeName: {
    fontFamily: Typography.fontFamily,
    fontSize: 15,
    fontWeight: '700',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    gap: 3,
  },
  activePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  themeDesc: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    lineHeight: 16,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
});
