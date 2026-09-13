import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Image,
  Animated,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Typography, BorderRadius } from '../../constants/theme';
import { TimeOfDayConfig } from '../../utils/timeOfDay';

interface ScenicHeaderProps {
  timeConfig: TimeOfDayConfig;
  userName: string;
  avatarUri?: string | null;
  unreadNotificationsCount: number;
  formattedDate: string;
  scrollY?: Animated.Value;
  onPressSearch: () => void;
  onPressNotifications: () => void;
  onPressProfile: () => void;
  onPressWeather: () => void;
}

export const ScenicHeader: React.FC<ScenicHeaderProps> = ({
  timeConfig,
  userName,
  avatarUri,
  unreadNotificationsCount,
  formattedDate,
  scrollY,
  onPressSearch,
  onPressNotifications,
  onPressProfile,
  onPressWeather,
}) => {
  const insets = useSafeAreaInsets();
  const weatherScaleAnim = useRef(new Animated.Value(1)).current;

  const handleWeatherPressIn = () => {
    Animated.spring(weatherScaleAnim, {
      toValue: 0.93,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handleWeatherPressOut = () => {
    Animated.spring(weatherScaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 6,
    }).start();
  };

  // Parallax stretch scale when pulling down
  const headerScale = scrollY
    ? scrollY.interpolate({
        inputRange: [-120, 0],
        outputRange: [1.25, 1],
        extrapolateLeft: 'extend',
        extrapolateRight: 'clamp',
      })
    : 1;

  const headerTranslateY = scrollY
    ? scrollY.interpolate({
        inputRange: [-120, 0],
        outputRange: [-30, 0],
        extrapolateLeft: 'extend',
        extrapolateRight: 'clamp',
      })
    : 0;

  return (
    <View style={styles.outerContainer}>
      <Animated.View
        style={[
          styles.imageBackgroundWrapper,
          {
            transform: [
              { translateY: headerTranslateY },
              { scale: headerScale },
            ],
          },
        ]}
      >
        <ImageBackground
          source={timeConfig.image}
          style={styles.backgroundImage}
          resizeMode="cover"
        >
          {/* Subtle gradient darkening scrim for perfect readability */}
          <View
            style={[
              styles.scrimOverlay,
              {
                backgroundColor:
                  timeConfig.period === 'night'
                    ? 'rgba(5, 8, 20, 0.65)'
                    : 'rgba(10, 15, 30, 0.42)',
              },
            ]}
          />
        </ImageBackground>
      </Animated.View>

      {/* Content overlay */}
      <View
        style={[
          styles.contentOverlay,
          {
            paddingTop: Math.max(insets.top, Platform.OS === 'ios' ? 44 : 28) + 8,
          },
        ]}
      >
        {/* Top Action Row: Date on left, Icons on right */}
        <View style={styles.topControlRow}>
          <Text style={styles.dateBadge}>{formattedDate.toUpperCase()}</Text>

          <View style={styles.headerRightButtons}>
            {/* Search Icon */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                onPressSearch();
              }}
              style={styles.circleGlassBtn}
              accessibilityLabel="Search"
            >
              <Ionicons name="search" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Notification Bell */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                onPressNotifications();
              }}
              style={styles.circleGlassBtn}
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
              {unreadNotificationsCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* User Avatar */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                onPressProfile();
              }}
              style={styles.avatarWrapper}
              accessibilityLabel="Profile"
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>
                    {userName ? userName.charAt(0).toUpperCase() : 'A'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Greeting and Waving hand */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingGreetingText}>{timeConfig.greeting},</Text>
          <View style={styles.nameRow}>
            <Text style={styles.greetingNameText}>{userName || 'Albert'}</Text>
            <Text style={styles.waveEmoji}>{timeConfig.emoji}</Text>
          </View>
          <Text style={styles.quoteText}>{timeConfig.quote}</Text>
        </View>

        {/* Weather Pill (Positioned on the right over the scenery) */}
        <Animated.View
          style={[
            styles.weatherPillWrapper,
            { transform: [{ scale: weatherScaleAnim }] },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPressIn={handleWeatherPressIn}
            onPressOut={handleWeatherPressOut}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onPressWeather();
            }}
            style={styles.weatherPill}
          >
            <View style={styles.weatherIconCircle}>
              <Ionicons
                name={timeConfig.weather.icon}
                size={18}
                color="#FBBF24"
              />
            </View>
            <View style={styles.weatherTextGroup}>
              <Text style={styles.weatherTempText}>
                {timeConfig.weather.temp}
              </Text>
              <Text style={styles.weatherConditionText}>
                {timeConfig.weather.condition}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={14}
              color="rgba(255, 255, 255, 0.7)"
            />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    position: 'relative',
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    marginBottom: 16,
  },
  imageBackgroundWrapper: {
    ...StyleSheet.absoluteFill,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  scrimOverlay: {
    ...StyleSheet.absoluteFill,
  },
  contentOverlay: {
    paddingHorizontal: 16,
    paddingBottom: 22,
    zIndex: 1,
  },
  topControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dateBadge: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 1.2,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerRightButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadgeText: {
    fontFamily: Typography.fontFamily,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  avatarWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#F59E0B',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Typography.fontFamily,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  greetingSection: {
    marginTop: 6,
    marginBottom: 12,
    maxWidth: '65%',
  },
  greetingGreetingText: {
    fontFamily: Typography.fontFamily,
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greetingNameText: {
    fontFamily: Typography.fontFamily,
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  waveEmoji: {
    fontSize: 24,
  },
  quoteText: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    fontStyle: 'italic',
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 4,
    lineHeight: 16,
  },
  weatherPillWrapper: {
    alignSelf: 'flex-end',
    marginTop: -42,
  },
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    borderRadius: BorderRadius.full,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    gap: 8,
  },
  weatherIconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherTextGroup: {
    alignItems: 'flex-start',
  },
  weatherTempText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  weatherConditionText: {
    fontFamily: Typography.fontFamily,
    fontSize: 9,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },
});
