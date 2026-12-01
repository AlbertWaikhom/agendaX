import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, CloudOff, Moon, Sun, Sunrise } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { TimeOfDayConfig } from '../../utils/timeOfDay';

interface GreetingHeroProps {
  timeConfig: TimeOfDayConfig;
  userName: string;
  formattedDate: string;
  pendingTasksCount: number;
  upcomingEventsCount: number;
  isOffline?: boolean;
  compact?: boolean;
  onPressWeather: () => void;
}

/**
 * Compact, bright welcome card with optional scenic mountain accent thumbnail,
 * personalized greeting, quick productivity summary, and offline-graceful weather pill.
 */
export const GreetingHero: React.FC<GreetingHeroProps> = React.memo(
  ({
    timeConfig,
    userName,
    formattedDate,
    pendingTasksCount,
    upcomingEventsCount,
    isOffline = false,
    compact = false,
    onPressWeather,
  }) => {
    const { semantic, isDark } = useTheme();

    const renderWeatherIcon = () => {
      if (isOffline) return <CloudOff size={16} color={semantic.textSecondary} />;
      if (timeConfig.period === 'morning') return <Sunrise size={17} color="#D97706" />;
      if (timeConfig.period === 'afternoon') return <Sun size={17} color="#EAB308" />;
      return <Moon size={16} color={semantic.primary} />;
    };

    return (
      <LinearGradient
        colors={
          isDark
            ? ['#1A233A', '#151E33']
            : ['#FFFFFF', '#F5F7FF']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          {
            borderColor: semantic.border,
            ...(isDark ? {} : ThemeShadows.sm),
          },
          compact && styles.cardCompact,
        ]}
      >
        <View style={[styles.row, compact && styles.rowCompact]}>
          {/* Left Greeting + Summary */}
          <View style={styles.leftCol}>
            <View style={styles.metaRow}>
              <View style={[styles.dateChip, { backgroundColor: semantic.taskPastel }]}>
                <Text style={[styles.dateText, { color: semantic.primary }]}>
                  {formattedDate.toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.summaryChipText, { color: semantic.textSecondary }]}>
                {pendingTasksCount} pending · {upcomingEventsCount} upcoming
              </Text>
            </View>

            <View style={styles.greetingLine}>
              <Text
                style={[
                  styles.greetingText,
                  { color: semantic.textPrimary },
                  compact && styles.greetingCompact,
                ]}
                numberOfLines={1}
              >
                {timeConfig.greeting}, {userName || 'Friend'} {timeConfig.emoji}
              </Text>
            </View>

            <Text style={[styles.quoteText, { color: semantic.textSecondary }]} numberOfLines={2}>
              {timeConfig.quote}
            </Text>
          </View>

          {/* Right: Compact Scenic Preview + Weather Pill */}
          <View style={styles.rightCol}>
            {!compact && (
              <View style={[styles.scenicThumbWrap, { borderColor: semantic.border }]}>
                <Image
                  source={timeConfig.image}
                  style={styles.scenicThumb}
                  resizeMode="cover"
                />
              </View>
            )}

            <Pressable
              onPress={onPressWeather}
              style={({ pressed }) => [
                styles.weatherPill,
                {
                  backgroundColor: semantic.surfaceSecondary,
                  borderColor: semantic.border,
                },
                pressed && { opacity: 0.82 },
              ]}
              accessibilityLabel="Weather and time of day preview"
            >
              {renderWeatherIcon()}
              <View>
                <Text style={[styles.weatherTemp, { color: semantic.textPrimary }]}>
                  {isOffline ? 'Offline' : timeConfig.weather.temp}
                </Text>
                <Text style={[styles.weatherCond, { color: semantic.textSecondary }]}>
                  {isOffline ? 'Cached' : timeConfig.weather.condition}
                </Text>
              </View>
              <ChevronRight size={14} color={semantic.textMuted} />
            </Pressable>
          </View>
        </View>
      </LinearGradient>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
    width: '100%',
    minWidth: 0,
  },
  cardCompact: {
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  rowCompact: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 12,
  },
  leftCol: {
    flex: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  dateChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
  },
  dateText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  summaryChipText: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 12,
  },
  greetingLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greetingText: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 23,
    letterSpacing: -0.4,
  },
  greetingCompact: {
    fontSize: 19,
  },
  quoteText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },
  scenicThumbWrap: {
    width: 78,
    height: 52,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  scenicThumb: {
    width: '100%',
    height: '100%',
  },
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  weatherTemp: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
  },
  weatherCond: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 10.5,
  },
});
