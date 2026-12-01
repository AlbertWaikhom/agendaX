import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

interface ResponsiveDashboardGridProps {
  isTwoColumn: boolean;
  left: React.ReactNode;
  right: React.ReactNode;
  leftFlex?: number;
  rightFlex?: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Prevents horizontal overflow on Web and native by enforcing `minWidth: 0`
 * on split columns and cleanly collapsing into a vertical stack on smaller tiers.
 */
export const ResponsiveDashboardGrid: React.FC<ResponsiveDashboardGridProps> = ({
  isTwoColumn,
  left,
  right,
  leftFlex = 1.45,
  rightFlex = 1,
  gap = 16,
  style,
}) => {
  if (!isTwoColumn) {
    return (
      <View style={[styles.stack, { gap }, style]}>
        <View style={styles.colItem}>{left}</View>
        <View style={styles.colItem}>{right}</View>
      </View>
    );
  }

  return (
    <View style={[styles.row, { gap }, style]}>
      <View style={[styles.colItem, { flex: leftFlex }]}>{left}</View>
      <View style={[styles.colItem, { flex: rightFlex }]}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    minWidth: 0,
  },
  stack: {
    flexDirection: 'column',
    width: '100%',
    minWidth: 0,
  },
  colItem: {
    minWidth: 0,
  },
});
