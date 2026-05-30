// src/screens/subscriptions/AddSubscriptionScreen.tsx

import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { HomeStackParamList, Category, Frequency, ReminderDays } from '../../types';
import { Colors } from '../../constants/colors';
import { CATEGORIES, FREQUENCIES, REMINDER_OPTIONS, FREE_PLAN_LIMIT } from '../../constants/categories';
import { useAuth } from '../../hooks/useAuth';
import { usePremium } from '../../hooks/usePremium';
import {
  addSubscription, updateSubscription,
  getSubscriptionById, getActiveSubscriptionCount,
} from '../../services/firestore.service';
import { scheduleRenewalReminder } from '../../services/notification.service';
import { logEvent } from '../../services/analytics.service';

type Props = {
  navigation: NativeStackNavigationProp<HomeStackParamList, 'AddSubscription'>;
  route: RouteProp<HomeStackParamList, 'AddSubscription'>;
};

// Pro-gated options for free users
const FREE_REMINDER: ReminderDays = 3; // free plan: fixed 3-day reminder

const AddSubscriptionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { user, userProfile } = useAuth();
  const isPremium = usePremium();
  const editId = route.params?.subscriptionId;
  const isEdit = !!editId;

  const [name, setName]           = useState('');
  const [category, setCategory]   = useState<Category>('Streaming');
  const [amount, setAmount]       = useState('');
  const [currency, setCurrency]   = useState(userProfile?.currency ?? 'Rs');
  const [frequency, setFrequency] = useState<Frequency>('Monthly');
  const [renewalDate, setRenewalDate] = useState('');
  const [reminder, setReminder]   = useState<ReminderDays>(3);
  const [notes, setNotes]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [errors, setErrors]       = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEdit && editId) {
      getSubscriptionById(editId).then(sub => {
        if (sub) {
          setName(sub.name);
          setCategory(sub.category);
          setAmount(sub.amount.toString());
          setCurrency(sub.currency);
          setFrequency(sub.frequency);
          setRenewalDate(sub.renewalDate);
          setReminder(sub.reminderDaysBefore);
          setNotes(sub.notes);
        }
      });
    }
  }, [editId]);

  const promptUpgrade = (feature: string) => {
    Alert.alert(
      'Pro Feature',
      `${feature} is available on SubSaver Pro. Upgrade to unlock it.`,
      [
        { text: 'Not now', style: 'cancel' },
        { text: 'Upgrade', onPress: () => (navigation as any).navigate('Premium') },
      ]
    );
  };

  const handleSelectReminder = (value: ReminderDays) => {
    if (!isPremium && value !== FREE_REMINDER) {
      promptUpgrade('Custom reminder timing');
      return;
    }
    setReminder(value);
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required.';
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0) e.amount = 'Enter a valid positive amount.';
    if (!renewalDate) e.renewalDate = 'Renewal date is required.';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(renewalDate)) e.renewalDate = 'Use format YYYY-MM-DD.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !user) return;
    setLoading(true);

    try {
      // Free plan limit check
      if (!isEdit && !userProfile?.isPremium) {
        const count = await getActiveSubscriptionCount(user.uid);
        if (count >= FREE_PLAN_LIMIT) {
          logEvent('free_limit_hit', { count });
          (navigation as any).navigate('Premium');
          return;
        }
      }

      const data = {
        name: name.trim(),
        category,
        amount: parseFloat(amount),
        currency,
        frequency,
        renewalDate,
        reminderDaysBefore: reminder,
        notes: notes.trim(),
        status: 'Active' as const,
      };

      if (isEdit && editId) {
        await updateSubscription(editId, data);
        // Re-schedule reminder for updated subscription
        await scheduleRenewalReminder({ ...data, id: editId, userId: user.uid, createdAt: '', updatedAt: '' });
      } else {
        const newId = await addSubscription(user.uid, data);
        await scheduleRenewalReminder({ ...data, id: newId, userId: user.uid, createdAt: '', updatedAt: '' });
        logEvent('subscription_added', { category: data.category, frequency: data.frequency });
      }

      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'Failed to save subscription. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const SectionLabel = ({ text }: { text: string }) => (
    <Text style={styles.sectionLabel}>{text}</Text>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEdit ? 'Edit Subscription' : 'Add Subscription'}</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Name */}
          <SectionLabel text="Subscription Name *" />
          <View style={[styles.inputBox, errors.name ? styles.inputError : null]}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Netflix, Gym Membership"
              placeholderTextColor={Colors.placeholder}
              value={name}
              onChangeText={setName}
            />
          </View>
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}

          {/* Category */}
          <SectionLabel text="Category" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {CATEGORIES.map(cat => {
              const selected = category === cat.label;
              return (
                <TouchableOpacity
                  key={cat.label}
                  style={[styles.chip, selected && { backgroundColor: cat.color, borderColor: cat.color }]}
                  onPress={() => setCategory(cat.label)}
                >
                  <Ionicons name={cat.icon as any} size={14} color={selected ? Colors.white : cat.color} />
                  <Text style={[styles.chipText, selected && { color: Colors.white }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Amount + Currency */}
          <SectionLabel text="Amount *" />
          <View style={styles.row}>
            <View style={[styles.inputBox, styles.currencyBox]}>
              <TextInput
                style={styles.input}
                value={currency}
                onChangeText={setCurrency}
                maxLength={4}
              />
            </View>
            <View style={[styles.inputBox, styles.amountBox, errors.amount ? styles.inputError : null]}>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                placeholderTextColor={Colors.placeholder}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          {errors.amount ? <Text style={styles.errorText}>{errors.amount}</Text> : null}

          {/* Frequency */}
          <SectionLabel text="Billing Frequency" />
          <View style={styles.optionRow}>
            {FREQUENCIES.map(f => (
              <TouchableOpacity
                key={f}
                style={[styles.optionBtn, frequency === f && styles.optionBtnActive]}
                onPress={() => setFrequency(f as Frequency)}
              >
                <Text style={[styles.optionText, frequency === f && styles.optionTextActive]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Renewal Date */}
          <SectionLabel text="Renewal Date * (YYYY-MM-DD)" />
          <View style={[styles.inputBox, errors.renewalDate ? styles.inputError : null]}>
            <Ionicons name="calendar-outline" size={18} color={Colors.placeholder} />
            <TextInput
              style={styles.input}
              placeholder="2025-12-01"
              placeholderTextColor={Colors.placeholder}
              value={renewalDate}
              onChangeText={setRenewalDate}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          {errors.renewalDate ? <Text style={styles.errorText}>{errors.renewalDate}</Text> : null}

          {/* Reminder */}
          <SectionLabel text="Remind Me" />
          <View style={styles.optionRow}>
            {REMINDER_OPTIONS.map(r => {
              const locked = !isPremium && r.value !== FREE_REMINDER;
              const active = reminder === r.value;
              return (
                <TouchableOpacity
                  key={r.value}
                  style={[styles.optionBtn, active && styles.optionBtnActive]}
                  onPress={() => handleSelectReminder(r.value)}
                >
                  {locked && <Ionicons name="lock-closed" size={11} color={Colors.textMuted} style={{ marginRight: 4 }} />}
                  <Text style={[styles.optionText, active && styles.optionTextActive, locked && { color: Colors.textMuted }]}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {!isPremium && (
            <Text style={styles.proHint}>
              <Ionicons name="star" size={11} color={Colors.warning} /> Pro unlocks custom reminder timing
            </Text>
          )}

          {/* Notes */}
          <SectionLabel text="Notes (optional)" />
          <View style={[styles.inputBox, styles.notesBox]}>
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="e.g. Shared with family, use for work..."
              placeholderTextColor={Colors.placeholder}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Save */}
          <TouchableOpacity
            style={[styles.saveButton, loading && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={loading}
          >
            <Text style={styles.saveText}>{loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Subscription'}</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
    backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  form: { paddingHorizontal: 20, paddingTop: 20 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, marginBottom: 8, marginTop: 16 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.inputBorder,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, gap: 8,
  },
  inputError: { borderColor: Colors.danger },
  input: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  errorText: { fontSize: 12, color: Colors.danger, marginTop: 4 },
  chipScroll: { marginBottom: 4 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1.5, borderColor: Colors.inputBorder,
    marginRight: 8, backgroundColor: Colors.card,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  row: { flexDirection: 'row', gap: 10 },
  currencyBox: { width: 70, flex: 0 },
  amountBox: { flex: 1 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10, borderWidth: 1.5, borderColor: Colors.inputBorder,
    backgroundColor: Colors.card,
  },
  optionBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  optionTextActive: { color: Colors.white },
  proHint: { fontSize: 11, color: Colors.textSecondary, marginTop: 8 },
  notesBox: { alignItems: 'flex-start', paddingVertical: 12 },
  notesInput: { textAlignVertical: 'top', height: 80 },
  saveButton: {
    backgroundColor: Colors.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginTop: 24,
  },
  saveText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});

export default AddSubscriptionScreen;
