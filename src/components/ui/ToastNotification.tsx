import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RotateCcw, X } from 'lucide-react-native';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ThemeShadows, ThemeTypography } from '../../theme';

export const UndoToastBanner: React.FC = () => {
  const { undoBanner, performUndo, dismissUndo } = useWorkspace();

  if (!undoBanner) return null;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={[styles.toast, ThemeShadows.lg]}>
        <Text style={styles.label} numberOfLines={1}>
          {undoBanner.label}
        </Text>
        <Pressable onPress={performUndo} style={styles.undoBtn} hitSlop={6}>
          <RotateCcw size={13} color="#EDF875" />
          <Text style={styles.undoText}>Undo</Text>
        </Pressable>
        <Pressable onPress={dismissUndo} hitSlop={8}>
          <X size={15} color="#94A3B8" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 60,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#202D48',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 11,
    maxWidth: 420,
  },
  label: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 13,
    color: '#F8FAFC',
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  undoText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
    color: '#EDF875',
  },
});
