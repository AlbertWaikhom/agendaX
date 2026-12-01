import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import {
  Cloud,
  Droplets,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  Home,
  Landmark,
  Shield,
  Smartphone,
  Sparkles,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react-native';
import { getBrandById } from '../../data/brandRegistry';
import { getMonogramData } from '../../services/brandMatcher';
import { ThemeTypography } from '../../theme';

interface BrandIconProps {
  brandId?: string;
  name?: string;
  customIconUri?: string;
  size?: number;
}

export const BrandIcon: React.FC<BrandIconProps> = React.memo(
  ({ brandId, name = 'Service', customIconUri, size = 38 }) => {
    const brand = getBrandById(brandId);
    const radius = Math.round(size * 0.28);

    if (customIconUri) {
      return (
        <Image
          source={{ uri: customIconUri }}
          style={{ width: size, height: size, borderRadius: radius }}
          resizeMode="cover"
        />
      );
    }

    if (!brand) {
      const mono = getMonogramData(name);
      return (
        <View
          style={[
            styles.badge,
            {
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: mono.color,
            },
          ]}
        >
          <Text
            style={[
              styles.monoText,
              { fontSize: Math.max(11, Math.round(size * 0.36)) },
            ]}
          >
            {mono.initials}
          </Text>
        </View>
      );
    }

    const iconSize = Math.round(size * 0.56);
    const fg = brand.textColor || '#FFFFFF';

    const renderGlyph = () => {
      switch (brand.glyph) {
        case 'netflix':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Path d="M6 3h3.2v18H6V3zm8.8 0H18v18h-3.2V3z" fill="#B20710" />
              <Path d="M6 3l8.8 18H18L9.2 3H6z" fill="#FFFFFF" />
            </Svg>
          );
        case 'spotify':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Path
                d="M4.5 9.2c4.8-1.4 10.6-1.1 15 1.1"
                stroke={fg}
                strokeWidth={2.4}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M5.8 13.1c4-1.1 8.6-.8 12.2 1"
                stroke={fg}
                strokeWidth={2.1}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M7.1 16.8c3.1-.8 6.6-.6 9.4.8"
                stroke={fg}
                strokeWidth={1.8}
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
          );
        case 'youtube':
        case 'youtube-music':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Rect x="2" y="5" width="20" height="14" rx="4" fill="#FFFFFF" opacity={0.22} />
              <Polygon points="9.5,8 17,12 9.5,16" fill="#FFFFFF" />
            </Svg>
          );
        case 'prime-video':
        case 'amazon':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Path
                d="M5 13c4.2 3.4 9.8 3.4 14 0"
                stroke={fg}
                strokeWidth={2.3}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M16.5 11.5L19.5 13l-1.5 3"
                stroke={fg}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          );
        case 'chatgpt':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="7.5" stroke={fg} strokeWidth={2} fill="none" />
              <Path
                d="M12 4.5v15M5.5 8.2l13 7.6M18.5 8.2l-13 7.6"
                stroke={fg}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            </Svg>
          );
        case 'claude':
        case 'gemini':
        case 'perplexity':
          return <Sparkles size={iconSize} color={fg} strokeWidth={2.2} />;
        case 'github':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Path
                d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12c0 4.2 2.7 7.7 6.5 9 .5.1.7-.2.7-.5v-1.7c-2.6.6-3.2-1.1-3.2-1.1-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.8.8.1-.6.3-1.1.6-1.3-2.1-.2-4.3-1.1-4.3-4.7 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.7 1 .8-.2 1.6-.3 2.4-.3s1.6.1 2.4.3c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.6 1 2.6 0 3.6-2.2 4.5-4.3 4.7.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5 3.8-1.3 6.5-4.8 6.5-9 0-5.2-4.3-9.5-9.5-9.5z"
                fill={fg}
              />
            </Svg>
          );
        case 'figma':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Circle cx="15" cy="12" r="3" fill="#1ABCFE" />
              <Rect x="7" y="3" width="6" height="6" rx="3" fill="#F24E1E" />
              <Rect x="13" y="3" width="6" height="6" rx="3" fill="#FF7262" />
              <Rect x="7" y="9" width="6" height="6" rx="3" fill="#A259FF" />
              <Rect x="7" y="15" width="6" height="6" rx="3" fill="#0ACF83" />
            </Svg>
          );
        case 'vercel':
          return (
            <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
              <Polygon points="12,4 21,19 3,19" fill={fg} />
            </Svg>
          );
        case 'icloud':
        case 'onedrive':
        case 'dropbox':
          return <Cloud size={iconSize} color={fg} strokeWidth={2.2} />;
        case 'xbox':
        case 'playstation':
        case 'nintendo':
        case 'ea':
        case 'ubisoft':
          return <Gamepad2 size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'jiohotstar':
        case 'disney':
        case 'apple':
        case 'sonyliv':
        case 'hulu':
          return <Tv size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-rent':
          return <Home size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-electricity':
          return <Zap size={iconSize} color={fg} strokeWidth={2.2} />;
        case 'bill-internet':
          return <Wifi size={iconSize} color={fg} strokeWidth={2.2} />;
        case 'bill-mobile':
          return <Smartphone size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-water':
          return <Droplets size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-insurance':
          return <Shield size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-emi':
          return <Landmark size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-gym':
        case 'cultfit':
        case 'strava':
          return <Dumbbell size={iconSize} color={fg} strokeWidth={2.1} />;
        case 'bill-education':
          return <GraduationCap size={iconSize} color={fg} strokeWidth={2.1} />;
        default: {
          const shortCode = brand.name
            .replace(/[^A-Za-z0-9]/g, '')
            .slice(0, 2)
            .toUpperCase();
          return (
            <Text
              style={[
                styles.monoText,
                {
                  color: fg,
                  fontSize: Math.max(11, Math.round(size * 0.36)),
                },
              ]}
            >
              {shortCode}
            </Text>
          );
        }
      }
    };

    return (
      <View
        style={[
          styles.badge,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: brand.color,
          },
        ]}
      >
        {renderGlyph()}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  monoText: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
});
