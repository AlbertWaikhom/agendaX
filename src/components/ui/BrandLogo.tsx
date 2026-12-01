import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { BRANDING } from '../../config/branding';
import { useTheme } from '../../context/ThemeContext';
import { FontTokens } from '../../theme/fonts';

interface BrandLogoProps {
  variant?: 'symbol' | 'wordmark' | 'hero';
  mode?: 'auto' | 'light' | 'dark';
  size?: number;
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = React.memo(
  ({ variant = 'wordmark', mode = 'auto', size = 34, showTagline = false }) => {
    const { semantic, isDark } = useTheme();
    const resolvedDark = mode === 'dark' || (mode === 'auto' && isDark);
    const wordmarkColor = resolvedDark ? '#FFFFFF' : semantic.textPrimary;
    const taglineColor = resolvedDark ? '#CBD5E1' : semantic.textSecondary;

    if (variant === 'symbol') {
      return (
        <Image
          source={BRANDING.assets.symbol}
          style={{ width: size, height: size, borderRadius: Math.round(size * 0.24) }}
          resizeMode="contain"
          accessibilityLabel={BRANDING.appName}
        />
      );
    }

    if (variant === 'hero') {
      return (
        <View style={styles.heroWrap}>
          <Image
            source={BRANDING.assets.fullLogo}
            style={{ width: size, height: size }}
            resizeMode="contain"
            accessibilityLabel={`${BRANDING.appName} Logo`}
          />
          <Text style={[styles.heroName, { color: wordmarkColor }]}>{BRANDING.appName}</Text>
          {showTagline && (
            <Text style={[styles.heroTagline, { color: BRANDING.colors.primary }]}>
              {BRANDING.tagline}
            </Text>
          )}
        </View>
      );
    }

    return (
      <View style={styles.row}>
        <Image
          source={BRANDING.assets.symbol}
          style={{ width: size, height: size, borderRadius: Math.round(size * 0.24) }}
          resizeMode="contain"
          accessibilityLabel={BRANDING.appName}
        />
        <View style={{ minWidth: 0 }}>
          <Text
            style={[
              styles.wordmark,
              {
                color: wordmarkColor,
                fontSize: Math.max(15, Math.round(size * 0.5)),
              },
            ]}
            numberOfLines={1}
          >
            {BRANDING.appName}
          </Text>
          {showTagline && (
            <Text style={[styles.tagline, { color: taglineColor }]} numberOfLines={1}>
              {BRANDING.tagline}
            </Text>
          )}
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  wordmark: {
    fontFamily: FontTokens.bold,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  tagline: {
    fontFamily: FontTokens.medium,
    fontWeight: '500',
    fontSize: 11,
  },
  heroWrap: {
    alignItems: 'center',
    gap: 8,
  },
  heroName: {
    fontFamily: FontTokens.bold,
    fontWeight: '700',
    fontSize: 32,
    letterSpacing: -0.6,
  },
  heroTagline: {
    fontFamily: FontTokens.semibold,
    fontWeight: '600',
    fontSize: 15,
  },
});
