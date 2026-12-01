import React from 'react';
import { Text, TextProps } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppTypography, TabularNumeralStyle, TypographyVariant } from '../../theme/typography';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tabular?: boolean;
  tone?: 'primary' | 'secondary' | 'muted' | 'inverse' | 'brand' | 'success' | 'warning' | 'danger';
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  tabular = false,
  tone = 'primary',
  style,
  children,
  ...rest
}) => {
  const { semantic } = useTheme();
  const colorMap: Record<NonNullable<AppTextProps['tone']>, string> = {
    primary: semantic.textPrimary,
    secondary: semantic.textSecondary,
    muted: semantic.textMuted,
    inverse: '#FFFFFF',
    brand: semantic.primary,
    success: semantic.successText,
    warning: semantic.warningText,
    danger: semantic.danger,
  };

  return (
    <Text
      style={[
        AppTypography[variant],
        { color: colorMap[tone] },
        tabular && TabularNumeralStyle,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};
