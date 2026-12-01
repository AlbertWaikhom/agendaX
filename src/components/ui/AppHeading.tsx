import React from 'react';
import { Text, TextProps } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppTypography } from '../../theme/typography';

interface AppHeadingProps extends TextProps {
  level?: 1 | 2 | 3 | 4;
}

export const AppHeading: React.FC<AppHeadingProps> = ({
  level = 2,
  style,
  children,
  ...rest
}) => {
  const { semantic } = useTheme();
  const variant =
    level === 1
      ? AppTypography.display
      : level === 2
      ? AppTypography.heading
      : level === 3
      ? AppTypography.title
      : AppTypography.subtitle;

  return (
    <Text style={[variant, { color: semantic.textPrimary }, style]} {...rest}>
      {children}
    </Text>
  );
};
