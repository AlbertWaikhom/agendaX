import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart3, PieChart } from 'lucide-react-native';
import { MonthlyComparisonPoint, CategoryBreakdown } from '../../services/expenseService';
import { useTheme } from '../../context/ThemeContext';
import { ThemeShadows, ThemeTypography } from '../../theme';

interface ExpenseBarGraphProps {
  monthlyPoints: MonthlyComparisonPoint[];
  categoryBreakdown: CategoryBreakdown[];
  currencySymbol?: string;
  onSelectMonth?: (monthKey: string) => void;
}

export const ExpenseBarGraph: React.FC<ExpenseBarGraphProps> = ({
  monthlyPoints,
  categoryBreakdown,
  currencySymbol = '₹',
  onSelectMonth,
}) => {
  const { semantic, isDark } = useTheme();
  const [viewMode, setViewMode] = useState<'monthly' | 'categories'>('monthly');

  const maxMonthlyTotal = Math.max(...monthlyPoints.map((p) => p.total), 1);
  const maxCategoryTotal = Math.max(...categoryBreakdown.map((c) => c.total), 1);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: semantic.surface,
          borderColor: semantic.border,
        },
        !isDark && ThemeShadows.md,
      ]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: semantic.textPrimary }]}>Spending Analytics</Text>
          <Text style={[styles.subtitle, { color: semantic.textSecondary }]}>
            {viewMode === 'monthly' ? 'Period comparison trend' : 'Category distribution'}
          </Text>
        </View>

        <View
          style={[
            styles.toggleContainer,
            { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
          ]}
        >
          <Pressable
            onPress={() => setViewMode('monthly')}
            style={[
              styles.toggleBtn,
              viewMode === 'monthly' && { backgroundColor: semantic.expenseAccent },
            ]}
          >
            <BarChart3
              size={13}
              color={viewMode === 'monthly' ? '#FFFFFF' : semantic.textSecondary}
            />
            <Text
              style={[
                styles.toggleText,
                { color: viewMode === 'monthly' ? '#FFFFFF' : semantic.textSecondary },
              ]}
            >
              Trend
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setViewMode('categories')}
            style={[
              styles.toggleBtn,
              viewMode === 'categories' && { backgroundColor: semantic.expenseAccent },
            ]}
          >
            <PieChart
              size={13}
              color={viewMode === 'categories' ? '#FFFFFF' : semantic.textSecondary}
            />
            <Text
              style={[
                styles.toggleText,
                { color: viewMode === 'categories' ? '#FFFFFF' : semantic.textSecondary },
              ]}
            >
              Categories
            </Text>
          </Pressable>
        </View>
      </View>

      {viewMode === 'monthly' ? (
        <View style={styles.graphBody}>
          <View style={styles.barsContainer}>
            {monthlyPoints.map((point) => {
              const heightRatio = point.total / maxMonthlyTotal;
              const heightPercent = point.total > 0
                ? Math.min(100, Math.max(12, Math.round(heightRatio * 100)))
                : 4;
              const displayAmount =
                point.total >= 1000
                  ? `${currencySymbol}${(point.total / 1000).toFixed(point.total >= 10000 ? 0 : 1)}k`
                  : `${currencySymbol}${point.total.toFixed(0)}`;

              return (
                <Pressable
                  key={point.monthKey}
                  style={styles.barColumn}
                  onPress={() => onSelectMonth?.(point.monthKey)}
                >
                  <Text
                    style={[
                      styles.barAmount,
                      { color: point.isCurrent ? semantic.expenseAccent : semantic.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {point.total > 0 ? displayAmount : `${currencySymbol}0`}
                  </Text>

                  <View
                    style={[styles.barTrack, { backgroundColor: semantic.surfaceSecondary }]}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${heightPercent}%`,
                          backgroundColor: point.isCurrent
                            ? semantic.expenseAccent
                            : semantic.primary,
                          opacity: point.total > 0 ? 1 : 0.25,
                        },
                      ]}
                    />
                  </View>

                  <Text
                    style={[
                      styles.barLabel,
                      { color: point.isCurrent ? semantic.textPrimary : semantic.textSecondary },
                      point.isCurrent && styles.barLabelCurrent,
                    ]}
                    numberOfLines={1}
                  >
                    {point.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.baseline, { backgroundColor: semantic.border }]} />
        </View>
      ) : (
        <View style={styles.graphBody}>
          {categoryBreakdown.length === 0 ? (
            <View style={styles.emptyCatContainer}>
              <Text style={[styles.emptyCatText, { color: semantic.textMuted }]}>
                No category spend recorded for this period
              </Text>
            </View>
          ) : (
            <View style={styles.barsContainer}>
              {categoryBreakdown.slice(0, 6).map((cat) => {
                const heightRatio = cat.total / maxCategoryTotal;
                const heightPercent = Math.min(100, Math.max(12, Math.round(heightRatio * 100)));
                const displayAmount =
                  cat.total >= 1000
                    ? `${currencySymbol}${(cat.total / 1000).toFixed(1)}k`
                    : `${currencySymbol}${cat.total.toFixed(0)}`;

                return (
                  <View key={cat.category} style={styles.barColumn}>
                    <Text
                      style={[styles.barAmount, { color: cat.color || semantic.expenseAccent }]}
                      numberOfLines={1}
                    >
                      {displayAmount}
                    </Text>

                    <View
                      style={[styles.barTrack, { backgroundColor: semantic.surfaceSecondary }]}
                    >
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${heightPercent}%`,
                            backgroundColor: cat.color || semantic.expenseAccent,
                          },
                        ]}
                      />
                    </View>

                    <Text
                      numberOfLines={1}
                      style={[styles.barLabel, { color: semantic.textSecondary }]}
                    >
                      {cat.category.split(' ')[0]}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
          <View style={[styles.baseline, { backgroundColor: semantic.border }]} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  subtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12,
    marginTop: 2,
  },
  toggleContainer: {
    flexDirection: 'row',
    borderRadius: 11,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12,
  },
  graphBody: {
    marginTop: 4,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 176,
    gap: 8,
    paddingHorizontal: 4,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
    gap: 6,
  },
  barAmount: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10.5,
  },
  barTrack: {
    width: '68%',
    maxWidth: 34,
    flex: 1,
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 10,
  },
  barLabel: {
    fontFamily: ThemeTypography.fonts.bodyMedium,
    fontSize: 11,
  },
  barLabelCurrent: {
    fontFamily: ThemeTypography.fonts.displayBold,
  },
  baseline: {
    height: 1,
    marginTop: 6,
  },
  emptyCatContainer: {
    height: 176,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCatText: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
  },
});
