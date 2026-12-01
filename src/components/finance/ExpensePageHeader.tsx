import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Download,
  Eye,
  EyeOff,
  Lock,
  Plus,
  SlidersHorizontal,
  TrendingUp,
  Unlock,
  Wallet,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';

interface ExpensePageHeaderProps {
  subtitle: string;
  hideAmounts: boolean;
  isPageLocked?: boolean;
  onToggleHideAmounts: () => void;
  onAddExpense: () => void;
  onAddIncome: () => void;
  onOpenBudget: () => void;
  onOpenExport: () => void;
  onOpenSecurity?: () => void;
  compact?: boolean;
}

export const ExpensePageHeader: React.FC<ExpensePageHeaderProps> = React.memo(
  ({
    subtitle,
    hideAmounts,
    isPageLocked,
    onToggleHideAmounts,
    onAddExpense,
    onAddIncome,
    onOpenBudget,
    onOpenExport,
    onOpenSecurity,
    compact = false,
  }) => {
    const { semantic } = useTheme();

    return (
      <View style={styles.wrap}>
        <View style={styles.left}>
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: semantic.taskPastel,
                borderColor: `${semantic.primary}25`,
              },
            ]}
          >
            <Wallet size={22} color={semantic.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.title, { color: semantic.textPrimary }]} numberOfLines={1}>
              Expense & Budget
            </Text>
            <Text style={[styles.subtitle, { color: semantic.textSecondary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>

        <View style={[styles.actions, compact && styles.actionsCompact]}>
          <Pressable onPress={onAddExpense} style={styles.primaryWrap}>
            <LinearGradient
              colors={['#635BDB', '#4379DE']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryBtn}
            >
              <Plus size={15} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.primaryBtnText}>Add Expense</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={onAddIncome}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: semantic.expensePastel,
                borderColor: `${semantic.expenseAccent}40`,
              },
            ]}
          >
            <TrendingUp size={14} color={semantic.expenseAccent} />
            <Text style={[styles.secondaryBtnText, { color: semantic.expenseAccent }]}>
              Add Income
            </Text>
          </Pressable>

          <Pressable
            onPress={onOpenBudget}
            style={[
              styles.secondaryBtn,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
            ]}
          >
            <SlidersHorizontal size={14} color={semantic.textPrimary} />
            <Text style={[styles.secondaryBtnText, { color: semantic.textPrimary }]}>
              Set Budget
            </Text>
          </Pressable>

          <Pressable
            onPress={onOpenExport}
            style={[
              styles.secondaryBtn,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
            ]}
          >
            <Download size={14} color={semantic.textPrimary} />
            <Text style={[styles.secondaryBtnText, { color: semantic.textPrimary }]}>Export</Text>
          </Pressable>

          <Pressable
            onPress={onToggleHideAmounts}
            accessibilityLabel={hideAmounts ? 'Show amounts' : 'Hide financial amounts'}
            style={[
              styles.iconBtn,
              {
                backgroundColor: hideAmounts ? semantic.taskPastel : semantic.surface,
                borderColor: hideAmounts ? semantic.primary : semantic.border,
              },
            ]}
          >
            {hideAmounts ? (
              <EyeOff size={15} color={semantic.primary} />
            ) : (
              <Eye size={15} color={semantic.textSecondary} />
            )}
          </Pressable>

          {onOpenSecurity && (
            <Pressable
              onPress={onOpenSecurity}
              accessibilityLabel="Expense section lock settings"
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isPageLocked ? semantic.warningBg : semantic.surface,
                  borderColor: isPageLocked ? semantic.warning : semantic.border,
                },
              ]}
            >
              {isPageLocked ? (
                <Lock size={15} color={semantic.warningText} />
              ) : (
                <Unlock size={15} color={semantic.textSecondary} />
              )}
            </Pressable>
          )}
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    flexWrap: 'wrap',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 220,
    flex: 1,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionsCompact: {
    width: '100%',
  },
  primaryWrap: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 12.5,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
