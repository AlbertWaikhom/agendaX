import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeftRight,
  Check,
  Landmark,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  FinancialAccount,
  SavingsContribution,
  SavingsGoal,
  formatCurrencyINR,
  fromPaise,
  toPaise,
} from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeShadows, ThemeTypography } from '../../theme';
import { computeAccountBalances } from '../../services/financialAnalyticsService';
import { generateUniqueId, getTodayDateString } from '../../utils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const ACCOUNT_KINDS = [
  'Cash Wallet',
  'Bank Account',
  'UPI Account',
  'Credit Card',
  'Savings Account',
  'Digital Wallet',
];

export const AccountsPanel: React.FC<{
  accounts: FinancialAccount[];
  transactions: ExpenseItem[];
  hideAmounts: boolean;
  onSaveAccount: (acc: FinancialAccount) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onOpenTransfer: () => void;
}> = ({
  accounts,
  transactions,
  hideAmounts,
  onSaveAccount,
  onDeleteAccount,
  onOpenTransfer,
}) => {
  const { semantic, isDark } = useTheme();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialAccount | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('Bank Account');
  const [openingText, setOpeningText] = useState('0');

  const computed = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions]
  );

  const totalCombinedPaise = computed.reduce((s, a) => s + a.currentBalancePaise, 0);

  const openForm = (acc?: FinancialAccount) => {
    if (acc) {
      setEditing(acc);
      setName(acc.name);
      setKind(acc.kind);
      setOpeningText(String(fromPaise(acc.openingBalancePaise)));
    } else {
      setEditing(null);
      setName('');
      setKind('Bank Account');
      setOpeningText('0');
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    const now = new Date().toISOString();
    await onSaveAccount({
      id: editing?.id || generateUniqueId('acc'),
      name: name.trim(),
      kind,
      openingBalancePaise: toPaise(parseFloat(openingText) || 0),
      currency: 'INR',
      color: editing?.color || semantic.secondary,
      icon: kind === 'Cash Wallet' ? 'wallet' : 'landmark',
      isDefault: editing?.isDefault ?? accounts.length === 0,
      createdAt: editing?.createdAt || now,
      updatedAt: now,
    });
    setModalOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.bannerCard,
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.bannerLabel, { color: semantic.textSecondary }]}>
            Combined Local Account Balances (Manual Offline Ledger)
          </Text>
          <Text style={[styles.bannerVal, { color: semantic.textPrimary }]}>
            {formatCurrencyINR(totalCombinedPaise, { isPaise: true, hidden: hideAmounts })}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pressable
            onPress={onOpenTransfer}
            style={[
              styles.secBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <ArrowLeftRight size={14} color={semantic.secondary} />
            <Text style={[styles.secBtnTxt, { color: semantic.textPrimary }]}>Transfer</Text>
          </Pressable>
          <Pressable
            onPress={() => openForm()}
            style={[styles.priBtn, { backgroundColor: semantic.primary }]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.priBtnTxt}>Add Account</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.cardsGrid}>
        {computed.map((acc) => (
          <Pressable
            key={acc.id}
            onPress={() => openForm(acc)}
            style={[
              styles.accCard,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
              !isDark && ThemeShadows.sm,
            ]}
          >
            <View style={styles.accTop}>
              <View style={[styles.accIcon, { backgroundColor: semantic.eventPastel }]}>
                {acc.kind === 'Cash Wallet' ? (
                  <Wallet size={18} color={semantic.expenseAccent} />
                ) : (
                  <Landmark size={18} color={semantic.secondary} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.accName, { color: semantic.textPrimary }]}>{acc.name}</Text>
                <Text style={[styles.accKind, { color: semantic.textSecondary }]}>
                  {acc.kind} • {acc.transactionCount} linked txns
                </Text>
              </View>
              {accounts.length > 1 && (
                <Pressable onPress={() => onDeleteAccount(acc.id)} hitSlop={8}>
                  <Trash2 size={15} color={semantic.danger} />
                </Pressable>
              )}
            </View>
            <Text style={[styles.accBalance, { color: semantic.textPrimary }]}>
              {formatCurrencyINR(acc.currentBalancePaise, { isPaise: true, hidden: hideAmounts })}
            </Text>
          </Pressable>
        ))}
      </View>

      <ResponsiveModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Financial Account' : 'Add Financial Account'}
        subtitle="Track balances offline without bank credentials"
        footer={
          <Pressable
            onPress={handleSave}
            style={[styles.priBtn, { backgroundColor: semantic.primary, flex: 1, height: 42 }]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={styles.priBtnTxt}>Save Account</Text>
          </Pressable>
        }
      >
        <View style={{ gap: 12 }}>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Account Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. HDFC Savings, UPI Wallet"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Account Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ACCOUNT_KINDS.map((k) => {
                const active = kind === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setKind(k)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, color: active ? '#FFFFFF' : semantic.textPrimary }}>
                      {k}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Opening Balance (₹)</Text>
            <TextInput
              value={openingText}
              onChangeText={setOpeningText}
              keyboardType="decimal-pad"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>
      </ResponsiveModal>
    </View>
  );
};

export const SavingsGoalsPanel: React.FC<{
  goals: SavingsGoal[];
  contributions: SavingsContribution[];
  hideAmounts: boolean;
  onSaveGoal: (goal: SavingsGoal) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAddContribution: (contrib: SavingsContribution) => Promise<void>;
}> = ({
  goals,
  contributions,
  hideAmounts,
  onSaveGoal,
  onDeleteGoal,
  onAddContribution,
}) => {
  const { semantic, isDark } = useTheme();
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [targetText, setTargetText] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [contribAmountText, setContribAmountText] = useState('');
  const [contribNote, setContribNote] = useState('');

  const totalSavedPaise = goals.reduce((s, g) => s + g.savedPaise, 0);

  const handleCreateGoal = async () => {
    const targetPaise = toPaise(parseFloat(targetText) || 0);
    if (!goalName.trim() || targetPaise <= 0) return;
    const now = new Date().toISOString();
    await onSaveGoal({
      id: generateUniqueId('goal'),
      name: goalName.trim(),
      targetPaise,
      savedPaise: 0,
      targetDate: targetDate.trim() || undefined,
      icon: 'piggy-bank',
      color: semantic.expenseAccent,
      createdAt: now,
      updatedAt: now,
    });
    setGoalName('');
    setTargetText('');
    setTargetDate('');
    setGoalModalOpen(false);
  };

  const handleContribute = async () => {
    if (!contribGoal) return;
    const amtPaise = toPaise(parseFloat(contribAmountText) || 0);
    if (amtPaise <= 0) return;
    await onAddContribution({
      id: generateUniqueId('savc'),
      goalId: contribGoal.id,
      amountPaise: amtPaise,
      date: getTodayDateString(),
      note: contribNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setContribGoal(null);
    setContribAmountText('');
    setContribNote('');
  };

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.bannerCard,
          { backgroundColor: semantic.surface, borderColor: semantic.border },
          !isDark && ThemeShadows.sm,
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.bannerLabel, { color: semantic.textSecondary }]}>
            Total Dedicated Savings (Tracked Separately from Expenses)
          </Text>
          <Text style={[styles.bannerVal, { color: semantic.expenseAccent }]}>
            {formatCurrencyINR(totalSavedPaise, { isPaise: true, hidden: hideAmounts })}
          </Text>
        </View>
        <Pressable
          onPress={() => setGoalModalOpen(true)}
          style={[styles.priBtn, { backgroundColor: semantic.expenseAccent }]}
        >
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.priBtnTxt}>New Savings Goal</Text>
        </Pressable>
      </View>

      {goals.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
          ]}
        >
          <PiggyBank size={26} color={semantic.expenseAccent} />
          <Text style={[styles.accName, { color: semantic.textPrimary }]}>No savings goals yet</Text>
          <Text style={{ color: semantic.textSecondary, fontSize: 12.5, textAlign: 'center' }}>
            Create an Emergency Fund, Travel, Laptop, or Education goal and log contributions without affecting expense totals.
          </Text>
        </View>
      ) : (
        <View style={styles.cardsGrid}>
          {goals.map((g) => {
            const pct = g.targetPaise > 0 ? Math.min(100, Math.round((g.savedPaise / g.targetPaise) * 100)) : 0;
            const goalContribs = contributions.filter((c) => c.goalId === g.id);
            return (
              <View
                key={g.id}
                style={[
                  styles.accCard,
                  { backgroundColor: semantic.surface, borderColor: semantic.border },
                  !isDark && ThemeShadows.sm,
                ]}
              >
                <View style={styles.accTop}>
                  <View style={[styles.accIcon, { backgroundColor: semantic.expensePastel }]}>
                    <PiggyBank size={18} color={semantic.expenseAccent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.accName, { color: semantic.textPrimary }]}>{g.name}</Text>
                    <Text style={[styles.accKind, { color: semantic.textSecondary }]}>
                      {g.targetDate ? `Target ${g.targetDate}` : 'Ongoing Goal'} • {pct}%
                    </Text>
                  </View>
                  <Pressable onPress={() => onDeleteGoal(g.id)} hitSlop={8}>
                    <Trash2 size={15} color={semantic.danger} />
                  </Pressable>
                </View>

                <View style={[styles.track, { backgroundColor: semantic.surfaceSecondary }]}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${pct}%`, backgroundColor: semantic.expenseAccent },
                    ]}
                  />
                </View>

                <View style={styles.goalFoot}>
                  <Text style={[styles.accKind, { color: semantic.textPrimary }]}>
                    {formatCurrencyINR(g.savedPaise, { isPaise: true, hidden: hideAmounts })} /{' '}
                    {formatCurrencyINR(g.targetPaise, { isPaise: true, hidden: hideAmounts })}
                  </Text>
                  <Pressable
                    onPress={() => setContribGoal(g)}
                    style={[styles.contribBtn, { backgroundColor: semantic.expensePastel }]}
                  >
                    <Plus size={12} color={semantic.expenseAccent} />
                    <Text style={[styles.contribTxt, { color: semantic.expenseAccent }]}>
                      Add Savings
                    </Text>
                  </Pressable>
                </View>

                {goalContribs.length > 0 && (
                  <Text style={{ fontSize: 11, color: semantic.textMuted }}>
                    Last deposit: {goalContribs[0].date} (
                    {formatCurrencyINR(goalContribs[0].amountPaise, {
                      isPaise: true,
                      hidden: hideAmounts,
                    })}
                    )
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Create Goal Modal */}
      <ResponsiveModal
        visible={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="New Savings Goal"
        footer={
          <Pressable
            onPress={handleCreateGoal}
            style={[styles.priBtn, { backgroundColor: semantic.expenseAccent, flex: 1, height: 42 }]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={styles.priBtnTxt}>Create Goal</Text>
          </Pressable>
        }
      >
        <View style={{ gap: 12 }}>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Goal Name *</Text>
            <TextInput
              value={goalName}
              onChangeText={setGoalName}
              placeholder="e.g. Emergency Fund, MacBook, Japan Trip"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Target Amount (₹) *</Text>
            <TextInput
              value={targetText}
              onChangeText={setTargetText}
              keyboardType="numeric"
              placeholder="100000"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>
              Target Date (Optional, YYYY-MM-DD)
            </Text>
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="2027-06-01"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>
      </ResponsiveModal>

      {/* Contribution Modal */}
      <ResponsiveModal
        visible={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={`Contribute to ${contribGoal?.name || 'Goal'}`}
        footer={
          <Pressable
            onPress={handleContribute}
            style={[styles.priBtn, { backgroundColor: semantic.expenseAccent, flex: 1, height: 42 }]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={styles.priBtnTxt}>Record Contribution</Text>
          </Pressable>
        }
      >
        <View style={{ gap: 12 }}>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Amount (₹) *</Text>
            <TextInput
              value={contribAmountText}
              onChangeText={setContribAmountText}
              keyboardType="decimal-pad"
              placeholder="5000"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View>
            <Text style={[styles.lbl, { color: semantic.textSecondary }]}>Note (Optional)</Text>
            <TextInput
              value={contribNote}
              onChangeText={setContribNote}
              placeholder="Monthly savings transfer"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.inp,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>
      </ResponsiveModal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  bannerLabel: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  bannerVal: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 22, marginTop: 2 },
  secBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  secBtnTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12.5 },
  priBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  priBtnTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5, color: '#FFFFFF' },
  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  accCard: {
    width: '48.8%',
    minWidth: 250,
    flexGrow: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  accTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  accIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accName: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14.5 },
  accKind: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 12 },
  accBalance: { fontFamily: ThemeTypography.fonts.displayExtraBold, fontSize: 20 },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  goalFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  contribBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 8,
  },
  contribTxt: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 11.5 },
  lbl: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5, marginBottom: 4 },
  inp: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
  },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, borderWidth: 1 },
});
