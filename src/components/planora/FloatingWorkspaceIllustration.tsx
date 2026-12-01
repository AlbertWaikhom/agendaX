import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Ellipse, LinearGradient as SvgGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CalendarDays, Check, ShieldCheck } from 'lucide-react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface FloatingWorkspaceIllustrationProps {
  variant?: 'full' | 'compact';
  simplified?: boolean;
}

/**
 * Lightweight vector + glassmorphism floating illustration representing
 * Calendar & Scheduling, Task Management, Expense Analytics, and Privacy.
 */
export const FloatingWorkspaceIllustration: React.FC<FloatingWorkspaceIllustrationProps> = React.memo(
  ({ variant = 'full', simplified = false }) => {
    const reduceMotion = useReducedMotion();
    const isCompact = variant === 'compact';

    // Single staggered float value per card layer (GPU transform only)
    const floatA = useRef(new Animated.Value(0)).current;
    const floatB = useRef(new Animated.Value(0)).current;
    const floatC = useRef(new Animated.Value(0)).current;
    const floatD = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (reduceMotion) {
        floatA.setValue(0);
        floatB.setValue(0);
        floatC.setValue(0);
        floatD.setValue(0);
        return;
      }

      const amplitude = simplified ? 3 : isCompact ? 4 : 6;
      const createLoop = (val: Animated.Value, duration: number, delay: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(val, {
              toValue: -amplitude,
              duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(val, {
              toValue: amplitude * 0.5,
              duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        );

      if (simplified) {
        // On mobile, animate only 2 subtle groups to minimize animation overhead
        const a = createLoop(floatA, 2800, 0);
        const b = createLoop(floatC, 3200, 350);
        a.start();
        b.start();
        return () => {
          a.stop();
          b.stop();
        };
      }

      const anims = [
        createLoop(floatA, 2600, 0),
        createLoop(floatB, 2900, 280),
        createLoop(floatC, 3100, 520),
        createLoop(floatD, 2800, 760),
      ];
      anims.forEach((a) => a.start());
      return () => anims.forEach((a) => a.stop());
    }, [floatA, floatB, floatC, floatD, isCompact, reduceMotion, simplified]);

    const scaleFactor = isCompact ? 0.68 : 1;
    const stageWidth = Math.round(310 * scaleFactor);
    const stageHeight = Math.round(188 * scaleFactor);

    const glassWeb: any =
      Platform.OS === 'web'
        ? {
            backdropFilter: simplified ? 'blur(8px)' : 'blur(14px)',
            WebkitBackdropFilter: simplified ? 'blur(8px)' : 'blur(14px)',
          }
        : undefined;

    return (
      <View
        style={[
          styles.stage,
          {
            width: stageWidth,
            height: stageHeight,
            pointerEvents: 'none',
          },
        ]}
        accessible
        accessibilityLabel="Animated workspace cards illustrating calendar, tasks, expense analytics, and local privacy"
      >
        {/* Inner scaled canvas so card proportions stay pixel-exact across full & compact */}
        <View
          style={[
            styles.canvas,
            isCompact && {
              transform: [{ scale: scaleFactor }],
            },
          ]}
        >
          {/* Glowing Orbital Halo Platform */}
          <Svg width={310} height={82} viewBox="0 0 310 82" style={styles.orbitalPlatform}>
            <Defs>
              <RadialGradient id="haloFloor" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.45" />
                <Stop offset="55%" stopColor="#3B82F6" stopOpacity="0.22" />
                <Stop offset="100%" stopColor="#050814" stopOpacity="0" />
              </RadialGradient>
              <SvgGradient id="haloRim" x1="0%" y1="50%" x2="100%" y2="50%">
                <Stop offset="0%" stopColor="#A855F7" stopOpacity="0.85" />
                <Stop offset="50%" stopColor="#6366F1" stopOpacity="0.55" />
                <Stop offset="100%" stopColor="#22D3EE" stopOpacity="0.85" />
              </SvgGradient>
            </Defs>
            <Ellipse cx="155" cy="44" rx="138" ry="26" fill="url(#haloFloor)" />
            <Ellipse
              cx="155"
              cy="42"
              rx="126"
              ry="18"
              stroke="url(#haloRim)"
              strokeWidth="1.8"
              fill="none"
            />
          </Svg>

          {/* Card 4 (Back Right): Privacy & Security */}
          <Animated.View
            style={[
              styles.cardSlot,
              styles.slotSecurity,
              {
                transform: [
                  { translateY: simplified ? floatC : floatD },
                  { rotate: '-10deg' },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['rgba(56, 189, 248, 0.52)', 'rgba(37, 99, 235, 0.16)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardBorder}
            >
              <View style={[styles.cardBody, styles.securityBg, glassWeb]}>
                <View style={styles.securityBadge}>
                  <ShieldCheck size={24} color="#60A5FA" strokeWidth={2.2} />
                </View>
                <View style={styles.miniLinesWrap}>
                  <View style={[styles.miniLine, { width: 42, backgroundColor: 'rgba(96,165,250,0.45)' }]} />
                  <View style={[styles.miniLine, { width: 28, backgroundColor: 'rgba(96,165,250,0.25)' }]} />
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Card 3 (Mid Right): Expense Tracker & Bar Graphs */}
          <Animated.View
            style={[
              styles.cardSlot,
              styles.slotExpense,
              {
                transform: [
                  { translateY: floatC },
                  { rotate: '-10deg' },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['rgba(52, 211, 153, 0.58)', 'rgba(6, 182, 212, 0.2)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardBorder}
            >
              <View style={[styles.cardBody, styles.expenseBg, glassWeb]}>
                <Svg width={56} height={44} viewBox="0 0 56 44">
                  <Rect x="4" y="24" width="10" height="16" rx="3" fill="#10B981" fillOpacity="0.65" />
                  <Rect x="18" y="16" width="10" height="24" rx="3" fill="#10B981" fillOpacity="0.85" />
                  <Rect x="32" y="8" width="10" height="32" rx="3" fill="#22D3EE" fillOpacity="0.95" />
                  <Rect x="46" y="19" width="8" height="21" rx="3" fill="#34D399" fillOpacity="0.7" />
                </Svg>
                <View style={[styles.miniLine, { width: 44, backgroundColor: 'rgba(52,211,153,0.4)', marginTop: 6 }]} />
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Card 2 (Mid Left): Task & Priority Checklist */}
          <Animated.View
            style={[
              styles.cardSlot,
              styles.slotTasks,
              {
                transform: [
                  { translateY: simplified ? floatA : floatB },
                  { rotate: '-10deg' },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['rgba(129, 140, 248, 0.6)', 'rgba(99, 102, 241, 0.22)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardBorder}
            >
              <View style={[styles.cardBody, styles.tasksBg, glassWeb]}>
                <View style={styles.taskRow}>
                  <View style={styles.checkPill}>
                    <Check size={12} color="#FFFFFF" strokeWidth={3} />
                  </View>
                  <View style={[styles.miniLine, { width: 38, backgroundColor: 'rgba(224,231,255,0.65)' }]} />
                </View>
                <View style={styles.taskRow}>
                  <View style={[styles.checkPill, styles.checkPillMuted]} />
                  <View style={[styles.miniLine, { width: 32, backgroundColor: 'rgba(165,180,252,0.4)' }]} />
                </View>
                <View style={styles.taskRow}>
                  <View style={[styles.checkPill, styles.checkPillMuted]} />
                  <View style={[styles.miniLine, { width: 42, backgroundColor: 'rgba(165,180,252,0.3)' }]} />
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Card 1 (Front Hero): Calendar & Event Timeline */}
          <Animated.View
            style={[
              styles.cardSlot,
              styles.slotCalendar,
              {
                transform: [
                  { translateY: floatA },
                  { rotate: '-11deg' },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['rgba(216, 180, 254, 0.85)', 'rgba(168, 85, 247, 0.45)', 'rgba(124, 58, 237, 0.25)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.cardBorder, styles.heroCardBorder]}
            >
              <LinearGradient
                colors={['rgba(147, 51, 234, 0.52)', 'rgba(76, 29, 149, 0.72)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.cardBody, styles.calendarBg, glassWeb]}
              >
                <View style={styles.calendarIconTile}>
                  <CalendarDays size={30} color="#F3E8FF" strokeWidth={2} />
                </View>
              </LinearGradient>
            </LinearGradient>
          </Animated.View>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  canvas: {
    width: 310,
    height: 188,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitalPlatform: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
  cardSlot: {
    position: 'absolute',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  slotSecurity: {
    right: 26,
    top: 14,
    zIndex: 1,
  },
  slotExpense: {
    right: 78,
    top: 26,
    zIndex: 2,
  },
  slotTasks: {
    left: 86,
    top: 40,
    zIndex: 3,
  },
  slotCalendar: {
    left: 32,
    top: 58,
    zIndex: 4,
    shadowColor: '#A855F7',
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  cardBorder: {
    borderRadius: 18,
    padding: 1.25,
  },
  heroCardBorder: {
    borderRadius: 20,
    padding: 1.5,
  },
  cardBody: {
    width: 84,
    height: 92,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  securityBg: {
    backgroundColor: 'rgba(18, 38, 82, 0.85)',
    gap: 10,
  },
  securityBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseBg: {
    backgroundColor: 'rgba(10, 48, 56, 0.85)',
  },
  tasksBg: {
    backgroundColor: 'rgba(30, 27, 75, 0.88)',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 11,
  },
  calendarBg: {
    width: 88,
    height: 94,
    borderRadius: 18.5,
  },
  calendarIconTile: {
    width: 54,
    height: 54,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkPill: {
    width: 17,
    height: 17,
    borderRadius: 5,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkPillMuted: {
    backgroundColor: 'rgba(129, 140, 248, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(165, 180, 252, 0.35)',
  },
  miniLinesWrap: {
    alignItems: 'center',
    gap: 5,
  },
  miniLine: {
    height: 5,
    borderRadius: 3,
  },
});
