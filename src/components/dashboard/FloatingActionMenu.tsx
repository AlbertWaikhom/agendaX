import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BellRing, CalendarPlus, FileText, Plus, PlusCircle, Wallet } from 'lucide-react-native';
import { FontFamilies, PlanoraSurface } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { HapticService } from '../../utils/haptics';

interface FloatingActionMenuProps {
  onNewTask: () => void;
  onAddExpense: () => void;
  onNewEvent: () => void;
  onNewNote: () => void;
  onSetAlarm: () => void;
  bottomOffset?: number;
  targetRef?: React.RefObject<View | null>;
  onLayout?: () => void;
}

export const FloatingActionMenu: React.FC<FloatingActionMenuProps> = ({
  onNewTask,
  onAddExpense,
  onNewEvent,
  onNewNote,
  onSetAlarm,
  bottomOffset = 94,
  targetRef,
  onLayout,
}) => {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const expandAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      expandAnim.setValue(open ? 1 : 0);
      return;
    }
    Animated.spring(expandAnim, {
      toValue: open ? 1 : 0,
      speed: 22,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  }, [expandAnim, open, reduceMotion]);

  const items = [
    { label: 'Set Alarm', color: '#EC4899', Icon: BellRing, onPress: onSetAlarm },
    { label: 'New Note', color: '#38BDF8', Icon: FileText, onPress: onNewNote },
    { label: 'New Event', color: '#A855F7', Icon: CalendarPlus, onPress: onNewEvent },
    { label: 'Add Expense', color: '#10B981', Icon: Wallet, onPress: onAddExpense },
    { label: 'New Task', color: '#FB923C', Icon: PlusCircle, onPress: onNewTask },
  ];

  const toggleOpen = () => {
    if (Platform.OS !== 'web') HapticService.light();
    setOpen((prev) => !prev);
  };

  const rotate = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  return (
    <>
      {open && (
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityLabel="Close quick action menu"
        />
      )}

      <View
        ref={targetRef}
        collapsable={false}
        style={[styles.anchor, { bottom: bottomOffset, pointerEvents: 'box-none' }]}
        onLayout={onLayout}
      >
        {/* Expandable Action Stack */}
        {open && (
          <Animated.View
            style={[
              styles.menuStack,
              {
                opacity: expandAnim,
                transform: [
                  {
                    translateY: expandAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                  {
                    scale: expandAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.92, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            {items.map((item) => {
              const IconComp = item.Icon;
              return (
                <Pressable
                  key={item.label}
                  onPress={() => {
                    setOpen(false);
                    item.onPress();
                  }}
                  style={({ pressed }) => [
                    styles.menuPill,
                    pressed && { transform: [{ scale: 0.96 }], opacity: 0.85 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                >
                  <View style={[styles.pillIcon, { backgroundColor: `${item.color}24` }]}>
                    <IconComp size={15} color={item.color} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.pillLabel}>{item.label}</Text>
                </Pressable>
              );
            })}
          </Animated.View>
        )}

        {/* Primary Floating + Button */}
        <Pressable
          onPress={toggleOpen}
          style={({ pressed }) => [
            styles.fabOuter,
            pressed && { transform: [{ scale: 0.94 }] },
          ]}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Close quick actions' : 'Open quick actions'}
        >
          <LinearGradient
            colors={['#8B5CF6', '#6366F1', '#3B82F6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabInner}
          >
            <Animated.View style={{ transform: [{ rotate }] }}>
              <Plus size={26} color="#FFFFFF" strokeWidth={2.5} />
            </Animated.View>
          </LinearGradient>
        </Pressable>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(3, 6, 16, 0.45)',
    zIndex: 20,
  },
  anchor: {
    position: 'absolute',
    right: 20,
    alignItems: 'flex-end',
    zIndex: 30,
  },
  menuStack: {
    gap: 8,
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  menuPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PlanoraSurface.glassFillElevated,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 99,
    paddingLeft: 10,
    paddingRight: 16,
    paddingVertical: 8,
    minHeight: 44,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  pillIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillLabel: {
    fontFamily: FontFamilies.displaySemiBold,
    fontSize: 13.5,
    color: '#F8FAFC',
  },
  fabOuter: {
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 12,
  },
  fabInner: {
    flex: 1,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
