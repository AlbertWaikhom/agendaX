import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Camera,
  Check,
  Repeat,
  Tag,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  EXPENSE_CATEGORY_COLORS,
  INCOME_CATEGORY_COLORS,
} from '../../services/expenseService';
import {
  FinancialAccount,
  TransactionStatus,
  TransactionType,
  toPaise,
} from '../../types/finance';
import { ExpenseItem } from '../../types';
import { ThemeTypography } from '../../theme';
import { getTodayDateString } from '../../utils';
import { MediaStorage } from '../../storage/mediaStorage';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const PAYMENT_METHODS = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'Cash',
  'Digital Wallet',
  'Card',
];

interface TransactionDrawerProps {
  visible: boolean;
  initialItem?: ExpenseItem | null;
  initialType?: TransactionType;
  accounts: FinancialAccount[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    amount: number;
    amountPaise: number;
    type: TransactionType;
    category: string;
    subcategory?: string;
    date: string;
    time?: string;
    paymentMethod?: string;
    accountId?: string;
    transferToAccountId?: string;
    status: TransactionStatus;
    isRecurring: boolean;
    tags?: string[];
    notes?: string;
    transactionId?: string;
    receiptUri?: string;
  }) => Promise<void>;
}

export const TransactionDrawer: React.FC<TransactionDrawerProps> = ({
  visible,
  initialItem,
  initialType = 'expense',
  accounts,
  onClose,
  onSave,
}) => {
  const { semantic } = useTheme();
  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState('Food & Dining');
  const [subcategory, setSubcategory] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [time, setTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [accountId, setAccountId] = useState<string>('');
  const [transferToAccountId, setTransferToAccountId] = useState<string>('');
  const [status, setStatus] = useState<TransactionStatus>('completed');
  const [isRecurring, setIsRecurring] = useState(false);
  const [tagsText, setTagsText] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUri, setReceiptUri] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setSaving(false);

    if (initialItem) {
      const t = initialItem.type || 'expense';
      setTxType(t);
      setTitle(initialItem.title);
      setAmountText(String(initialItem.amount));
      setCategory(initialItem.category);
      setSubcategory(initialItem.subcategory || '');
      setDate(initialItem.date);
      setTime(initialItem.time || '');
      setPaymentMethod(initialItem.paymentMethod || 'UPI');
      setAccountId(initialItem.accountId || accounts[0]?.id || '');
      setTransferToAccountId(initialItem.transferToAccountId || accounts[1]?.id || '');
      setStatus(initialItem.status || 'completed');
      setIsRecurring(Boolean(initialItem.isRecurring));
      setTagsText((initialItem.tags || []).join(', '));
      setTransactionId(initialItem.transactionId || '');
      setNotes(initialItem.notes || '');
      setReceiptUri(initialItem.receiptUri);
    } else {
      setTxType(initialType);
      setTitle(initialType === 'transfer' ? 'Account Transfer' : '');
      setAmountText('');
      setCategory(
        initialType === 'income'
          ? 'Salary'
          : initialType === 'transfer'
          ? 'Transfer'
          : 'Food & Dining'
      );
      setSubcategory('');
      setDate(getTodayDateString());
      setTime('');
      setPaymentMethod('UPI');
      setAccountId(accounts.find((a) => a.isDefault)?.id || accounts[0]?.id || '');
      setTransferToAccountId(accounts[1]?.id || accounts[0]?.id || '');
      setStatus('completed');
      setIsRecurring(false);
      setTagsText('');
      setTransactionId('');
      setNotes('');
      setReceiptUri(undefined);
    }
  }, [accounts, initialItem, initialType, visible]);

  const categoriesList =
    txType === 'income'
      ? Object.keys(INCOME_CATEGORY_COLORS)
      : txType === 'transfer'
      ? ['Transfer']
      : Object.keys(EXPENSE_CATEGORY_COLORS);

  const handlePickReceipt = async () => {
    try {
      const res = await MediaStorage.pickImage('payment receipt');
      if (res.success && res.uri) {
        setReceiptUri(res.uri);
      }
    } catch {
      // Ignore picker cancel
    }
  };

  const handleSubmit = async () => {
    if (saving) return;
    const cleanTitle = title.trim();
    const numeric = parseFloat(amountText.replace(/,/g, ''));

    if (!cleanTitle) {
      setErrorMsg('Please enter a transaction title.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setErrorMsg('Please enter a valid positive amount.');
      return;
    }
    if (txType === 'transfer' && (!accountId || !transferToAccountId || accountId === transferToAccountId)) {
      setErrorMsg('Select two distinct financial accounts for an internal transfer.');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await onSave({
        id: initialItem?.id,
        title: cleanTitle,
        amount: numeric,
        amountPaise: toPaise(numeric),
        type: txType,
        category: category || (txType === 'income' ? 'Salary' : 'Others'),
        subcategory: subcategory.trim() || undefined,
        date: date.trim() || getTodayDateString(),
        time: time.trim() || undefined,
        paymentMethod,
        accountId: accountId || undefined,
        transferToAccountId: txType === 'transfer' ? transferToAccountId : undefined,
        status,
        isRecurring,
        tags: tags.length > 0 ? tags : undefined,
        notes: notes.trim() || undefined,
        transactionId: transactionId.trim() || undefined,
        receiptUri,
      });
      onClose();
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not save transaction to SQLite.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title={
        initialItem
          ? 'Edit Transaction'
          : txType === 'income'
          ? 'Add Income'
          : txType === 'transfer'
          ? 'Transfer Between Accounts'
          : 'Add Expense'
      }
      subtitle="Saved immediately in local offline SQLite"
      footer={
        <View style={styles.footerRow}>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={[
              styles.footerBtnCancel,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.footerBtnText, { color: semantic.textPrimary }]} numberOfLines={1}>
              Cancel
            </Text>
          </Pressable>
          <Pressable
            onPress={handleSubmit}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={saving ? 'Saving...' : initialItem ? 'Update' : 'Save Transaction'}
            style={[
              styles.footerBtnSave,
              {
                backgroundColor:
                  txType === 'income' ? semantic.expenseAccent : semantic.primary,
                opacity: saving ? 0.65 : 1,
              },
            ]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={[styles.footerBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>
              {saving ? 'Saving...' : initialItem ? 'Update' : 'Save Transaction'}
            </Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.body}>
        {/* Transaction Type */}
        <View style={styles.typeRow}>
          {(
            [
              { id: 'expense', label: 'Expense', color: semantic.primary },
              { id: 'income', label: 'Income', color: semantic.expenseAccent },
              { id: 'transfer', label: 'Transfer', color: semantic.secondary },
            ] as const
          ).map((t) => {
            const active = txType === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => {
                  setTxType(t.id);
                  if (t.id === 'income') setCategory('Salary');
                  else if (t.id === 'transfer') setCategory('Transfer');
                  else if (category === 'Salary' || category === 'Transfer') setCategory('Food & Dining');
                }}
                style={[
                  styles.typePill,
                  {
                    backgroundColor: active ? t.color : semantic.surfaceSecondary,
                    borderColor: active ? t.color : semantic.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typePillText,
                    { color: active ? '#FFFFFF' : semantic.textPrimary },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {errorMsg && (
          <View style={[styles.errBox, { backgroundColor: semantic.dangerBg }]}>
            <Text style={[styles.errText, { color: semantic.danger }]}>{errorMsg}</Text>
          </View>
        )}

        <View style={styles.twoCol}>
          <View style={{ flex: 1.3 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Title *</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={txType === 'income' ? 'e.g. Monthly Salary' : 'e.g. The Urban Bistro'}
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>

          <View style={{ flex: 0.9 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Amount (₹) *</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0.00"
              keyboardType="decimal-pad"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: semantic.surfaceSecondary,
                  borderColor: semantic.border,
                  color: semantic.textPrimary,
                  fontFamily: ThemeTypography.fonts.displayBold,
                },
              ]}
            />
          </View>
        </View>

        {/* Category */}
        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {categoriesList.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? semantic.primary : semantic.textPrimary },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Subcategory</Text>
            <TextInput
              value={subcategory}
              onChangeText={setSubcategory}
              placeholder="Optional (e.g. Coffee)"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Date (YYYY-MM-DD)</Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="2026-12-01"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>

        {/* Account */}
        {accounts.length > 0 && (
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>
              {txType === 'transfer' ? 'From Account' : 'Financial Account'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {accounts.map((acc) => {
                const active = accountId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    onPress={() => setAccountId(acc.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? semantic.eventPastel : semantic.surfaceSecondary,
                        borderColor: active ? semantic.secondary : semantic.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? semantic.secondary : semantic.textPrimary },
                      ]}
                    >
                      {acc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {txType === 'transfer' && accounts.length > 1 && (
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>To Account</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {accounts.map((acc) => {
                const active = transferToAccountId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    onPress={() => setTransferToAccountId(acc.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? semantic.expensePastel : semantic.surfaceSecondary,
                        borderColor: active ? semantic.expenseAccent : semantic.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? semantic.expenseAccent : semantic.textPrimary },
                      ]}
                    >
                      {acc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Payment Method */}
        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>Payment Method</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {PAYMENT_METHODS.map((m) => {
              const active = paymentMethod === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? semantic.expensePastel : semantic.surfaceSecondary,
                      borderColor: active ? semantic.expenseAccent : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? semantic.expenseAccent : semantic.textPrimary },
                    ]}
                  >
                    {m}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Status & Recurring */}
        <View style={styles.twoCol}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Status</Text>
            <View style={styles.statusRow}>
              {(['completed', 'pending', 'unpaid'] as TransactionStatus[]).map((st) => {
                const active = status === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setStatus(st)}
                    style={[
                      styles.smallChip,
                      {
                        backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: ThemeTypography.fonts.displaySemiBold,
                        fontSize: 11.5,
                        color: active ? '#FFFFFF' : semantic.textPrimary,
                        textTransform: 'capitalize',
                      }}
                    >
                      {st}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.switchCol}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Repeat size={13} color={semantic.primary} />
              <Text style={[styles.label, { color: semantic.textSecondary, marginBottom: 0 }]}>
                Recurring
              </Text>
            </View>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ false: semantic.border, true: semantic.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>
              Tags (comma separated)
            </Text>
            <View
              style={[
                styles.inputWithIcon,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
              ]}
            >
              <Tag size={13} color={semantic.textMuted} />
              <TextInput
                value={tagsText}
                onChangeText={setTagsText}
                placeholder="dinner, team"
                placeholderTextColor={semantic.textMuted}
                style={[styles.innerInput, { color: semantic.textPrimary }]}
              />
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Transaction Ref ID</Text>
            <TextInput
              value={transactionId}
              onChangeText={setTransactionId}
              placeholder="Optional UPI / Ref ID"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>

        <View>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Optional notes or breakdown..."
            placeholderTextColor={semantic.textMuted}
            multiline
            numberOfLines={2}
            style={[
              styles.textArea,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
            ]}
          />
        </View>

        {/* Local Receipt */}
        <View style={styles.receiptRow}>
          <Pressable
            onPress={handlePickReceipt}
            style={[
              styles.receiptBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Camera size={14} color={semantic.primary} />
            <Text style={[styles.receiptBtnText, { color: semantic.primary }]}>
              {receiptUri ? 'Change Receipt Photo' : 'Attach Local Receipt'}
            </Text>
          </Pressable>
          {receiptUri && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Image source={{ uri: receiptUri }} style={styles.receiptThumb} />
              <Pressable onPress={() => setReceiptUri(undefined)}>
                <Trash2 size={15} color={semantic.danger} />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </ResponsiveModal>
  );
};

const styles = StyleSheet.create({
  body: { gap: 13 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typePill: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typePillText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12.5 },
  errBox: { padding: 10, borderRadius: 10 },
  errText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12.5 },
  twoCol: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  label: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
    marginBottom: 4,
  },
  input: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
  },
  inputWithIcon: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  innerInput: {
    flex: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
    paddingVertical: 0,
  },
  textArea: {
    minHeight: 62,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
    textAlignVertical: 'top',
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13,
  },
  chipsRow: { gap: 6 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  chipText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  statusRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  smallChip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  switchCol: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  receiptBtnText: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12.5 },
  receiptThumb: { width: 38, height: 38, borderRadius: 8 },
  footerRow: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  footerBtnCancel: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnSave: {
    flex: 1,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerBtnText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
});
