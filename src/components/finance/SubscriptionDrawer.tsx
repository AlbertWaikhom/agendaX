import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Camera, Check, Sparkles, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  AutoRecordMode,
  FinancialAccount,
  SubscriptionFrequency,
  SubscriptionItem,
  SubscriptionKind,
  SubscriptionStatus,
  fromPaise,
  toPaise,
} from '../../types/finance';
import { ThemeTypography } from '../../theme';
import { matchBrandQuery } from '../../services/brandMatcher';
import { BRAND_REGISTRY } from '../../data/brandRegistry';
import { EXPENSE_CATEGORY_COLORS } from '../../services/expenseService';
import { MediaStorage } from '../../storage/mediaStorage';
import { generateUniqueId, getTodayDateString } from '../../utils';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { BrandIcon } from './BrandIcon';

const FREQUENCIES: Array<{ id: SubscriptionFrequency; label: string }> = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'biannually', label: '6 Months' },
  { id: 'annually', label: 'Annually' },
  { id: 'custom', label: 'Custom Days' },
];

const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Digital Wallet', 'Cash'];

interface SubscriptionDrawerProps {
  visible: boolean;
  initialItem?: SubscriptionItem | null;
  accounts: FinancialAccount[];
  onClose: () => void;
  onSave: (sub: SubscriptionItem) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export const SubscriptionDrawer: React.FC<SubscriptionDrawerProps> = ({
  visible,
  initialItem,
  accounts,
  onClose,
  onSave,
  onDelete,
}) => {
  const { semantic } = useTheme();
  const [kind, setKind] = useState<SubscriptionKind>('subscription');
  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState<string | undefined>(undefined);
  const [customIconUri, setCustomIconUri] = useState<string | undefined>(undefined);
  const [manualBrandLocked, setManualBrandLocked] = useState(false);

  const [category, setCategory] = useState('Subscriptions');
  const [amountText, setAmountText] = useState('');
  const [frequency, setFrequency] = useState<SubscriptionFrequency>('monthly');
  const [customDaysText, setCustomDaysText] = useState('30');
  const [startDate, setStartDate] = useState(getTodayDateString());
  const [nextBillingDate, setNextBillingDate] = useState(getTodayDateString());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [accountId, setAccountId] = useState<string>('');
  const [autoRenew, setAutoRenew] = useState(true);
  const [autoRecordMode, setAutoRecordMode] = useState<AutoRecordMode>('remind');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderDays, setReminderDays] = useState(3);
  const [trialEndDate, setTrialEndDate] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<SubscriptionStatus>('active');
  const [suggestions, setSuggestions] = useState(BRAND_REGISTRY.slice(0, 6));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setSaving(false);

    if (initialItem) {
      setKind(initialItem.kind);
      setName(initialItem.name);
      setBrandId(initialItem.brandId);
      setCustomIconUri(initialItem.customIconUri);
      setManualBrandLocked(Boolean(initialItem.brandId));
      setCategory(initialItem.category);
      setAmountText(String(fromPaise(initialItem.amountPaise)));
      setFrequency(initialItem.frequency);
      setCustomDaysText(String(initialItem.customIntervalDays || 30));
      setStartDate(initialItem.startDate);
      setNextBillingDate(initialItem.nextBillingDate);
      setPaymentMethod(initialItem.paymentMethod || 'UPI');
      setAccountId(initialItem.accountId || accounts[0]?.id || '');
      setAutoRenew(initialItem.autoRenew);
      setAutoRecordMode(initialItem.autoRecordMode);
      setReminderEnabled(initialItem.reminderEnabled);
      setReminderDays(initialItem.reminderDaysBefore);
      setTrialEndDate(initialItem.trialEndDate || '');
      setUrl(initialItem.url || '');
      setNotes(initialItem.notes || '');
      setStatus(initialItem.status);
    } else {
      setKind('subscription');
      setName('');
      setBrandId(undefined);
      setCustomIconUri(undefined);
      setManualBrandLocked(false);
      setCategory('Subscriptions');
      setAmountText('');
      setFrequency('monthly');
      setCustomDaysText('30');
      setStartDate(getTodayDateString());
      setNextBillingDate(getTodayDateString());
      setPaymentMethod('UPI');
      setAccountId(accounts[0]?.id || '');
      setAutoRenew(true);
      setAutoRecordMode('remind');
      setReminderEnabled(true);
      setReminderDays(3);
      setTrialEndDate('');
      setUrl('');
      setNotes('');
      setStatus('active');
    }
  }, [accounts, initialItem, visible]);

  // Debounced offline brand matcher
  useEffect(() => {
    const t = setTimeout(() => {
      if (!name.trim()) {
        setSuggestions(
          kind === 'bill'
            ? BRAND_REGISTRY.filter((b) => b.id.startsWith('bill-'))
            : BRAND_REGISTRY.slice(0, 8)
        );
        if (!manualBrandLocked) setBrandId(undefined);
        return;
      }

      const match = matchBrandQuery(name);
      setSuggestions(match.suggestions);
      if (!manualBrandLocked) {
        if (match.exactMatch && !match.isAmbiguous) {
          setBrandId(match.exactMatch.id);
          if (!initialItem && match.exactMatch.category) {
            setCategory(match.exactMatch.category);
          }
          if (!initialItem && match.exactMatch.website && !url) {
            setUrl(match.exactMatch.website);
          }
          if (!initialItem && match.exactMatch.defaultAmount && !amountText) {
            setAmountText(String(match.exactMatch.defaultAmount));
          }
        } else {
          setBrandId(undefined);
        }
      }
    }, 120);
    return () => clearTimeout(t);
  }, [amountText, initialItem, kind, manualBrandLocked, name, url]);

  const handleSelectSuggestion = (entry: (typeof BRAND_REGISTRY)[number]) => {
    setName(entry.name);
    setBrandId(entry.id);
    setCustomIconUri(undefined);
    setManualBrandLocked(true);
    setCategory(entry.category);
    if (entry.website) setUrl(entry.website);
    if (entry.defaultAmount && !amountText) {
      setAmountText(String(entry.defaultAmount));
    }
  };

  const handlePickCustomIcon = async () => {
    try {
      const res = await MediaStorage.pickImage('subscription icon');
      if (res.success && res.uri) {
        setCustomIconUri(res.uri);
      }
    } catch {}
  };

  const handleSave = async () => {
    if (saving) return;
    const cleanName = name.trim();
    const numeric = parseFloat(amountText.replace(/,/g, ''));

    if (!cleanName) {
      setErrorMsg('Enter a subscription or bill name.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setErrorMsg('Enter a valid amount greater than ₹0.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const now = new Date().toISOString();
      await onSave({
        id: initialItem?.id || generateUniqueId('sub'),
        name: cleanName,
        brandId,
        customIconUri,
        kind,
        category,
        amountPaise: toPaise(numeric),
        currency: 'INR',
        frequency,
        customIntervalDays:
          frequency === 'custom' ? Math.max(1, parseInt(customDaysText, 10) || 30) : undefined,
        startDate: startDate.trim() || getTodayDateString(),
        nextBillingDate: nextBillingDate.trim() || getTodayDateString(),
        paymentMethod,
        accountId: accountId || undefined,
        autoRenew,
        autoRecordMode,
        reminderEnabled,
        reminderDaysBefore: reminderDays,
        notificationId: initialItem?.notificationId,
        trialEndDate: trialEndDate.trim() || undefined,
        url: url.trim() || undefined,
        notes: notes.trim() || undefined,
        status,
        lastBilledDate: initialItem?.lastBilledDate,
        createdAt: initialItem?.createdAt || now,
        updatedAt: now,
      });
      onClose();
    } catch (e: any) {
      setErrorMsg(e?.message || 'Failed to save subscription.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title={initialItem ? 'Edit Recurring Payment' : 'Add Subscription or Bill'}
      subtitle="Automatic offline brand logo detection & flexible billing tracking"
      footer={
        <View style={styles.footerRow}>
          {initialItem && onDelete && (
            <Pressable
              onPress={async () => {
                await onDelete(initialItem.id);
                onClose();
              }}
              style={[styles.delBtn, { backgroundColor: semantic.dangerBg }]}
            >
              <Trash2 size={16} color={semantic.danger} />
            </Pressable>
          )}
          <Pressable
            onPress={onClose}
            style={[
              styles.footerBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.footerBtnText, { color: semantic.textPrimary }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.footerBtn, { backgroundColor: semantic.primary, opacity: saving ? 0.65 : 1 }]}
          >
            <Check size={15} color="#FFFFFF" />
            <Text style={[styles.footerBtnText, { color: '#FFFFFF' }]}>
              {saving ? 'Saving...' : 'Save'}
            </Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.body}>
        {/* Kind Switcher */}
        <View style={styles.twoCol}>
          {(
            [
              { id: 'subscription', label: 'App Subscription' },
              { id: 'bill', label: 'Recurring Bill' },
            ] as const
          ).map((k) => {
            const active = kind === k.id;
            return (
              <Pressable
                key={k.id}
                onPress={() => {
                  setKind(k.id);
                  if (k.id === 'bill' && category === 'Subscriptions') setCategory('Utilities');
                  if (k.id === 'subscription' && category === 'Utilities') setCategory('Subscriptions');
                }}
                style={[
                  styles.kindBtn,
                  {
                    backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                    borderColor: active ? semantic.primary : semantic.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: ThemeTypography.fonts.displayBold,
                    fontSize: 12.5,
                    color: active ? '#FFFFFF' : semantic.textPrimary,
                  }}
                >
                  {k.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {errorMsg && (
          <View style={[styles.errBox, { backgroundColor: semantic.dangerBg }]}>
            <Text style={{ color: semantic.danger, fontSize: 12, fontWeight: '600' }}>
              {errorMsg}
            </Text>
          </View>
        )}

        {/* Live Brand Preview + Smart Input */}
        <View style={styles.brandInputRow}>
          <BrandIcon
            brandId={brandId}
            name={name || 'Sub'}
            customIconUri={customIconUri}
            size={46}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>
              Service / Bill Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={(txt) => {
                setName(txt);
                setManualBrandLocked(false);
              }}
              placeholder="Type Netflix, Spotify, ChatGPT, Rent..."
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <Pressable
            onPress={handlePickCustomIcon}
            accessibilityLabel="Upload custom icon"
            style={[
              styles.uploadIconBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Camera size={16} color={semantic.primary} />
          </Pressable>
        </View>

        {/* Smart Suggestions Carousel */}
        {suggestions.length > 0 && (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Sparkles size={12} color={semantic.primary} />
              <Text style={[styles.tinyLabel, { color: semantic.textSecondary }]}>
                Offline Brand Matches
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {suggestions.map((entry) => {
                const active = brandId === entry.id;
                return (
                  <Pressable
                    key={entry.id}
                    onPress={() => handleSelectSuggestion(entry)}
                    style={[
                      styles.brandSugPill,
                      {
                        backgroundColor: active ? semantic.taskPastel : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <BrandIcon brandId={entry.id} name={entry.name} size={22} />
                    <View>
                      <Text style={[styles.sugName, { color: semantic.textPrimary }]}>
                        {entry.name}
                      </Text>
                      <Text style={[styles.sugCat, { color: semantic.textMuted }]}>
                        {entry.category}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Amount (₹) *</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="649"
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
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Next Billing Date</Text>
            <TextInput
              value={nextBillingDate}
              onChangeText={setNextBillingDate}
              placeholder="2026-12-15"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>Billing Frequency</Text>
          <View style={styles.wrapChips}>
            {FREQUENCIES.map((f) => {
              const active = frequency === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setFrequency(f.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                      borderColor: active ? semantic.primary : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: ThemeTypography.fonts.displaySemiBold,
                      fontSize: 12,
                      color: active ? '#FFFFFF' : semantic.textPrimary,
                    }}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {frequency === 'custom' && (
            <TextInput
              value={customDaysText}
              onChangeText={setCustomDaysText}
              placeholder="Repeat every N days (e.g. 45)"
              keyboardType="numeric"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary, marginTop: 4 },
              ]}
            />
          )}
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {Object.keys(EXPENSE_CATEGORY_COLORS).map((cat) => {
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
                  <Text style={{ fontSize: 12, color: active ? semantic.primary : semantic.textPrimary }}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>When Due on Billing Date</Text>
          <View style={styles.wrapChips}>
            {(
              [
                { id: 'remind', label: 'Remind Only (Manual Confirm)' },
                { id: 'pending', label: 'Create Pending Expense' },
                { id: 'auto', label: 'Auto-Record Expense' },
              ] as Array<{ id: AutoRecordMode; label: string }>
            ).map((mode) => {
              const active = autoRecordMode === mode.id;
              return (
                <Pressable
                  key={mode.id}
                  onPress={() => setAutoRecordMode(mode.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? semantic.expensePastel : semantic.surfaceSecondary,
                      borderColor: active ? semantic.expenseAccent : semantic.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: ThemeTypography.fonts.displaySemiBold,
                      fontSize: 11.5,
                      color: active ? semantic.expenseAccent : semantic.textPrimary,
                    }}
                  >
                    {mode.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={[styles.switchBox, { flex: 1, backgroundColor: semantic.surfaceSecondary }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLbl, { color: semantic.textPrimary }]}>Auto-Renew Tracked</Text>
            </View>
            <Switch
              value={autoRenew}
              onValueChange={setAutoRenew}
              trackColor={{ false: semantic.border, true: semantic.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={[styles.switchBox, { flex: 1, backgroundColor: semantic.surfaceSecondary }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLbl, { color: semantic.textPrimary }]}>Renewal Alert</Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{ false: semantic.border, true: semantic.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {initialItem && (
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Status</Text>
            <View style={styles.wrapChips}>
              {(['active', 'paused', 'cancelled', 'archived'] as SubscriptionStatus[]).map((st) => {
                const active = status === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setStatus(st)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : semantic.textPrimary,
                        fontSize: 12,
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
        )}

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>
              Free Trial Ends (Optional)
            </Text>
            <TextInput
              value={trialEndDate}
              onChangeText={setTrialEndDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={semantic.textMuted}
              style={[
                styles.input,
                { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: semantic.textSecondary }]}>Payment Method</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm;
                return (
                  <Pressable
                    key={pm}
                    onPress={() => setPaymentMethod(pm)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? semantic.primary : semantic.surfaceSecondary,
                        borderColor: active ? semantic.primary : semantic.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, color: active ? '#FFFFFF' : semantic.textPrimary }}>
                      {pm}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>

        <View>
          <Text style={[styles.label, { color: semantic.textSecondary }]}>Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Plan tier, shared seats, billing notes..."
            placeholderTextColor={semantic.textMuted}
            style={[
              styles.input,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border, color: semantic.textPrimary },
            ]}
          />
        </View>
      </View>
    </ResponsiveModal>
  );
};

const styles = StyleSheet.create({
  body: { gap: 12 },
  twoCol: { flexDirection: 'row', gap: 10 },
  kindBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errBox: { padding: 10, borderRadius: 10 },
  brandInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  uploadIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5, marginBottom: 4 },
  tinyLabel: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11 },
  input: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
  },
  chipsRow: { gap: 7 },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  brandSugPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 11,
    borderWidth: 1,
  },
  sugName: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12 },
  sugCat: { fontFamily: ThemeTypography.fonts.bodyRegular, fontSize: 10.5 },
  switchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  switchLbl: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  footerRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  delBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerBtnText: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 13.5 },
});
