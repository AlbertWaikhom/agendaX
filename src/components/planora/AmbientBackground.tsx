import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, LinearGradient as SvgGradient, Stop, Circle, Path } from 'react-native-svg';
import { PlanoraGradients } from '../../constants/theme';

interface AmbientBackgroundProps {
  compact?: boolean;
}

/**
 * Deep midnight navy backdrop with sculpted translucent violet/blue
 * lighting arcs matching the Planora visual language.
 */
export const AmbientBackground: React.FC<AmbientBackgroundProps> = React.memo(({ compact = false }) => {
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <LinearGradient
        colors={PlanoraGradients.background}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top-right sculpted violet glass arc */}
      <Svg
        width={compact ? 260 : 440}
        height={compact ? 220 : 360}
        viewBox="0 0 440 360"
        style={styles.topRightArc}
      >
        <Defs>
          <RadialGradient id="topRightGlow" cx="85%" cy="15%" r="75%">
            <Stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.34" />
            <Stop offset="48%" stopColor="#6366F1" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#050814" stopOpacity="0" />
          </RadialGradient>
          <SvgGradient id="arcRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#C084FC" stopOpacity="0.45" />
            <Stop offset="60%" stopColor="#6366F1" stopOpacity="0.2" />
            <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </SvgGradient>
        </Defs>
        <Circle cx="360" cy="40" r="240" fill="url(#topRightGlow)" />
        <Path
          d="M 150 -20 C 175 110, 290 190, 460 175"
          stroke="url(#arcRim)"
          strokeWidth="1.5"
          fill="none"
        />
        <Path
          d="M 215 -20 C 235 85, 325 145, 460 132"
          stroke="url(#arcRim)"
          strokeWidth="1"
          strokeOpacity="0.55"
          fill="none"
        />
      </Svg>

      {/* Bottom-left subtle indigo/cyan ambient aura */}
      <Svg
        width={compact ? 260 : 480}
        height={compact ? 220 : 380}
        viewBox="0 0 480 380"
        style={styles.bottomLeftGlow}
      >
        <Defs>
          <RadialGradient id="bottomGlow" cx="25%" cy="78%" r="70%">
            <Stop offset="0%" stopColor="#6366F1" stopOpacity="0.24" />
            <Stop offset="45%" stopColor="#22D3EE" stopOpacity="0.10" />
            <Stop offset="100%" stopColor="#050814" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="130" cy="285" r="230" fill="url(#bottomGlow)" />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  topRightArc: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  bottomLeftGlow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
});
