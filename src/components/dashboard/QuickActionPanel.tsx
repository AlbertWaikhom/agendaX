import React, { useRef } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BellRing, CalendarPlus, FileText, PlusCircle, Wallet } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { AnimatedContainer } from '../planora/AnimatedContainer';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { HapticService } from '../../utils/haptics';

interface QuickActionPanelProps {
  onPressNewTask: () => void;
  onPressAddExpense: () => void;
  onPressNewEvent: () => void;
  onPressNewNote: () => void;
  onPressSetAlarm: () => void;
  isMobile?: boolean;
  compact?: boolean;
  delay?: number;
}

const QuickActionTile: React.FC<{
  label: string;
  color: string;
  pastel: string;
  Icon: any;
  onPress: () => void;
  compact: boolean;
  horizontalTile: boolean;
}> = React.memo(({ label, color, pastel, Icon, onPress, compact, horizontalTile }) => {
  const { semantic, isDark } = useTheme();
  const reduceMotion = useReducedMotion();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (Platform.OS !== 'web') HapticService.selection();
    if (reduceMotion) return;
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      speed: 40,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        horizontalTile ? styles.tileScrollWrap : styles.tileFlexWrap,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.tileInner,
          compact && styles.tileInnerCompact,
          {
            backgroundColor: isDark ? `${color}1C` : pastel,
            borderColor: `${color}36`,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isDark ? `${color}30` : '#FFFFFF' },
          ]}
        >
          <Icon size={compact ? 17 : 18} color={color} strokeWidth={2.2} />
        </View>
        <Text style={[styles.tileLabel, { color: semantic.textPrimary }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

export const QuickActionPanel: React.FC<QuickActionPanelProps> = React.memo(
  ({
    onPressNewTask,
    onPressAddExpense,
    onPressNewEvent,
    onPressNewNote,
    onPressSetAlarm,
    isMobile = false,
    compact = false,
    delay = 180,
  }) => {
    const { semantic } = useTheme();

    const actions = [
      { id: 'task', label: 'New Task', color: semantic.taskAccent, pastel: semantic.taskPastel, Icon: PlusCircle, onPress: onPressNewTask },
      { id: 'expense', label: 'Add Expense', color: semantic.expenseAccent, pastel: semantic.expensePastel, Icon: Wallet, onPress: onPressAddExpense },
      { id: 'event', label: 'New Event', color: semantic.eventAccent, pastel: semantic.eventPastel, Icon: CalendarPlus, onPress: onPressNewEvent },
      { id: 'note', label: 'New Note', color: semantic.noteAccent, pastel: semantic.notePastel, Icon: FileText, onPress: onPressNewNote },
      { id: 'alarm', label: 'Set Alarm', color: semantic.alarmAccent, pastel: semantic.alarmPastel, Icon: BellRing, onPress: onPressSetAlarm },
    ];

    return (
      <AnimatedContainer delay={delay} compact={compact} innerStyle={styles.panelInner}>
        {isMobile ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {actions.map((a) => (
              <QuickActionTile key={a.id} {...a} compact={compact} horizontalTile />
            ))}
          </ScrollView>
        ) : (
          <View style={styles.gridRow}>
            {actions.map((a) => (
              <QuickActionTile key={a.id} {...a} compact={compact} horizontalTile={false} />
            ))}
          </View>
        )}
      </AnimatedContainer>
    );
  }
);

const styles = StyleSheet.create({
  panelInner: {
    padding: 12,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    width: '100%',
  },
  horizontalScroll: {
    flexDirection: 'row',
    gap: 10,
    paddingRight: 4,
  },
  tileFlexWrap: {
    flex: 1,
    minWidth: 0,
  },
  tileScrollWrap: {
    width: 102,
  },
  tileInner: {
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 72,
  },
  tileInnerCompact: {
    paddingVertical: 10,
    minHeight: 66,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
    textAlign: 'center',
  },
});
