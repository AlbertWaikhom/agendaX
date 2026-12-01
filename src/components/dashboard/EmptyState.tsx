import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  accentColor?: string;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = React.memo(
  ({
    icon,
    title,
    subtitle,
    actionLabel,
    onAction,
    accentColor,
    compact = false,
  }) => {
    const { semantic } = useTheme();
    const color = accentColor || semantic.primary;

    return (
      <View style={[styles.container, compact && styles.containerCompact]}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: `${color}18`,
              borderColor: `${color}35`,
            },
          ]}
        >
          {icon}
        </View>

        <Text style={[styles.title, { color: semantic.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: semantic.textSecondary }]}>{subtitle}</Text>

        {actionLabel && onAction && (
          <Pressable
            onPress={onAction}
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: color },
              pressed && { opacity: 0.88, transform: [{ scale: 0.97 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
          >
            <Plus size={15} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.ctaText}>{actionLabel}</Text>
          </Pressable>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 22,
    paddingHorizontal: 16,
  },
  containerCompact: {
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 280,
  },
  ctaButton: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9.5,
    minHeight: 40,
    borderRadius: 11,
  },
  ctaText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});
