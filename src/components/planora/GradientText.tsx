import React, { useEffect, useState } from 'react';
import { Platform, StyleProp, Text, TextStyle, View, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ensurePlanoraWebStyles } from './webAnimations';

interface GradientTextProps {
  children: string;
  colors?: readonly string[];
  style?: StyleProp<TextStyle>;
  animated?: boolean;
}

/**
 * Cross-platform gradient typography.
 * - Web: Uses hardware-composited CSS `background-clip: text` with optional smooth flow animation.
 * - Native (iOS/Android): Uses measured SVG LinearGradient text so multi-stop gradients render crisply offline.
 */
export const GradientText: React.FC<GradientTextProps> = ({
  children,
  colors = ['#C084FC', '#818CF8', '#22D3EE'],
  style,
  animated = true,
}) => {
  const reduceMotion = useReducedMotion();
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    ensurePlanoraWebStyles();
  }, []);

  if (Platform.OS === 'web') {
    const gradientCss = `linear-gradient(90deg, ${colors.join(', ')}, ${colors[0]})`;
    const webStyle: any = {
      backgroundImage: gradientCss,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      display: 'inline-block',
    };

    const className = animated && !reduceMotion ? 'planora-gradient-text-animated' : undefined;

    return (
      <Text
        // @ts-ignore web className support in react-native-web
        className={className}
        style={[style, webStyle]}
      >
        {children}
      </Text>
    );
  }

  const flat = StyleSheet.flatten(style) || {};
  const fontSize = flat.fontSize || 16;
  const fontFamily = flat.fontFamily;
  const fontWeight = flat.fontWeight;
  const letterSpacing = flat.letterSpacing;
  const textAlign = flat.textAlign;

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setLayout({ width, height });
    }
  };

  return (
    <View style={styles.nativeContainer} accessibilityLabel={children}>
      <Text
        onLayout={handleLayout}
        style={[
          style,
          {
            color: colors[0],
            opacity: layout ? 0 : 1,
          },
        ]}
      >
        {children}
      </Text>
      {layout && (
        <Svg
          width={layout.width}
          height={layout.height}
          style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}
        >
          <Defs>
            <SvgLinearGradient id="planoraTextGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              {colors.map((c, idx) => (
                <Stop
                  key={`${c}-${idx}`}
                  offset={`${Math.round((idx / Math.max(colors.length - 1, 1)) * 100)}%`}
                  stopColor={c}
                />
              ))}
            </SvgLinearGradient>
          </Defs>
          <SvgText
            fill="url(#planoraTextGrad)"
            fontSize={fontSize}
            fontFamily={fontFamily}
            fontWeight={fontWeight as any}
            letterSpacing={letterSpacing}
            x={textAlign === 'center' ? layout.width / 2 : 0}
            y={layout.height * 0.78}
            textAnchor={textAlign === 'center' ? 'middle' : 'start'}
          >
            {children}
          </SvgText>
        </Svg>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  nativeContainer: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
});
