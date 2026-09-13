import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Typography, BorderRadius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

interface QuickActionsBarProps {
  onPressNewTask: () => void;
  onPressAddExpense: () => void;
  onPressNewEvent: () => void;
  onPressNewNote: () => void;
}

interface ActionItemProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onPress: () => void;
}

const QuickActionButton: React.FC<ActionItemProps> = ({ title, icon, color, onPress }) => {
  const { isDark } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 40,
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
    <Animated.View style={[styles.actionWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onPress();
        }}
        style={styles.actionBtn}
      >
        <View style={[styles.iconCircle, { backgroundColor: color }]}>
          <Ionicons name={icon} size={20} color="#FFFFFF" />
        </View>
        <Text
          style={[
            styles.actionLabel,
            { color: isDark ? '#CBD5E1' : '#334155' },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  onPressNewTask,
  onPressAddExpense,
  onPressNewEvent,
  onPressNewNote,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.pillCard,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderColor: isDark ? colors.glassBorder : '#E2E8F0',
          },
        ]}
      >
        <QuickActionButton
          title="New Task"
          icon="add"
          color="#FF6B4A"
          onPress={onPressNewTask}
        />
        <QuickActionButton
          title="Add Expense"
          icon="wallet-outline"
          color="#10B981"
          onPress={onPressAddExpense}
        />
        <QuickActionButton
          title="New Event"
          icon="calendar-outline"
          color="#8B5CF6"
          onPress={onPressNewEvent}
        />
        <QuickActionButton
          title="New Note"
          icon="document-text-outline"
          color="#3B82F6"
          onPress={onPressNewNote}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  pillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.xxl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  actionWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  actionLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
});
