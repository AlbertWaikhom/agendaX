import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Typography, BorderRadius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

interface StatCardData {
  id: string;
  title: string;
  value: string | number;
  secondaryValue?: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  cardBgLight: string;
  cardBgDark: string;
  borderColorLight: string;
  borderColorDark: string;
  showBarChart?: boolean;
  onPress: () => void;
}

interface StatCardsRowProps {
  todayTasksCount: number;
  todayTasksTotal: number;
  upcomingEventsCount: number;
  monthlySpendFormatted: string;
  activeAlarmsCount: number;
  onPressTasks: () => void;
  onPressEvents: () => void;
  onPressExpenses: () => void;
  onPressAlarms: () => void;
}

const SingleStatCard: React.FC<{ card: StatCardData }> = ({ card }) => {
  const { isDark } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.94,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 6,
    }).start();
  };

  return (
    <Animated.View style={[styles.cardWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          card.onPress();
        }}
        style={[
          styles.card,
          {
            backgroundColor: isDark ? card.cardBgDark : card.cardBgLight,
            borderColor: isDark ? card.borderColorDark : card.borderColorLight,
          },
        ]}
      >
        {/* Top row: Squircle Icon and Chevron */}
        <View style={styles.topRow}>
          <View style={[styles.iconSquircle, { backgroundColor: card.iconBg }]}>
            <Ionicons name={card.icon} size={17} color="#FFFFFF" />
          </View>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.35)'}
          />
        </View>

        {/* Title */}
        <Text
          style={[
            styles.cardTitle,
            { color: isDark ? '#94A3B8' : '#475569' },
          ]}
          numberOfLines={1}
        >
          {card.title}
        </Text>

        {/* Value and optional secondary count / bar chart */}
        <View style={styles.valueRow}>
          <Text
            style={[
              styles.cardValue,
              { color: isDark ? '#FFFFFF' : '#0F172A' },
            ]}
            numberOfLines={1}
          >
            {card.value}
          </Text>

          {card.secondaryValue ? (
            <Text
              style={[
                styles.secondaryValue,
                { color: isDark ? '#64748B' : '#94A3B8' },
              ]}
            >
              {card.secondaryValue}
            </Text>
          ) : null}

          {card.showBarChart ? (
            <View style={styles.miniBarChart}>
              <View style={[styles.bar, { height: 6, backgroundColor: '#10B981' }]} />
              <View style={[styles.bar, { height: 10, backgroundColor: '#10B981' }]} />
              <View style={[styles.bar, { height: 14, backgroundColor: '#10B981' }]} />
              <View style={[styles.bar, { height: 9, backgroundColor: '#10B981' }]} />
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const StatCardsRow: React.FC<StatCardsRowProps> = ({
  todayTasksCount,
  todayTasksTotal,
  upcomingEventsCount,
  monthlySpendFormatted,
  activeAlarmsCount,
  onPressTasks,
  onPressEvents,
  onPressExpenses,
  onPressAlarms,
}) => {
  const cards: StatCardData[] = [
    {
      id: 'tasks',
      title: "Today's Tasks",
      value: todayTasksCount,
      secondaryValue: `/ ${todayTasksTotal}`,
      icon: 'checkmark-outline',
      iconBg: '#FF6B4A',
      cardBgLight: '#FFF2EC',
      cardBgDark: 'rgba(255, 107, 74, 0.12)',
      borderColorLight: '#FFE1D3',
      borderColorDark: 'rgba(255, 107, 74, 0.25)',
      onPress: onPressTasks,
    },
    {
      id: 'events',
      title: 'Upcoming Events',
      value: upcomingEventsCount,
      icon: 'calendar-outline',
      iconBg: '#8B5CF6',
      cardBgLight: '#F5ECFF',
      cardBgDark: 'rgba(139, 92, 246, 0.12)',
      borderColorLight: '#E9D5FF',
      borderColorDark: 'rgba(139, 92, 246, 0.25)',
      onPress: onPressEvents,
    },
    {
      id: 'expenses',
      title: 'Monthly Spend',
      value: monthlySpendFormatted,
      icon: 'wallet-outline',
      iconBg: '#10B981',
      cardBgLight: '#E7F9F0',
      cardBgDark: 'rgba(16, 185, 129, 0.12)',
      borderColorLight: '#C6F6D5',
      borderColorDark: 'rgba(16, 185, 129, 0.25)',
      showBarChart: true,
      onPress: onPressExpenses,
    },
    {
      id: 'alarms',
      title: 'Active Alarms',
      value: activeAlarmsCount,
      icon: 'alarm-outline',
      iconBg: '#F43F5E',
      cardBgLight: '#FFE9ED',
      cardBgDark: 'rgba(244, 63, 94, 0.12)',
      borderColorLight: '#FECDD3',
      borderColorDark: 'rgba(244, 63, 94, 0.25)',
      onPress: onPressAlarms,
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
        decelerationRate="fast"
        snapToInterval={148}
      >
        {cards.map(card => (
          <SingleStatCard key={card.id} card={card} />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  scrollContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  cardWrapper: {
    width: 140,
  },
  card: {
    borderRadius: BorderRadius.xl,
    padding: 14,
    borderWidth: 1,
    minHeight: 124,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconSquircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    letterSpacing: -0.2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 2,
  },
  cardValue: {
    fontFamily: Typography.fontFamily,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  secondaryValue: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
  },
  miniBarChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    marginLeft: 6,
    marginBottom: 2,
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
  },
});
