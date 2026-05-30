// src/screens/subscriptions/SubscriptionDetailsScreen.tsx

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { format, parseISO } from 'date-fns';
import { HomeStackParamList, Subscription } from '../../types';
import { Colors } from '../../constants/colors';
import {
  getSubscriptionById, deleteSubscription, cancelSubscription,
} from '../../services/firestore.service';
import { cancelRenewalReminder } from '../../services/notification.service';
import {
  calculateMonthlyCost, calculateYearlyCost,
  formatCurrency, getRenewalLabel,
} from '../../utils/calculations';
import CategoryBadge from '../../components/CategoryBadge';

type Props = {
  navigation: NativeStackNavigationProp<HomeStackParamList, 'SubscriptionDetails'>;
  route: RouteProp<HomeStackParamList, 'SubscriptionDetails'>;
};

const SubscriptionDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { subscriptionId } = route.params;
  const [sub, setSub]     = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const data = await getSubscriptionById(subscriptionId);
    setSub(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [subscriptionId]);

  const handleDelete = () => {
    Alert.alert(
      'Delete Subscription',
      `Are you sure you want to delete "${sub?.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteSubscription(subscriptionId);
            await cancelRenewalReminder(subscriptionId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleCancel = () => {
    Alert.alert(
      'Mark as Cancelled',
      `Mark "${sub?.name}" as cancelled? You can still view it but it won't be counted in your spending.`,
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Mark Cancelled',
          onPress: async () => {
            await cancelSubscription(subscriptionId);
            await cancelRenewalReminder(subscriptionId);
            load();
          },
        },
      ]
    );
  };

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );

  if (!sub) return (
    <View style={styles.loadingContainer}>
      <Text style={{ color: Colors.textSecondary }}>Subscription not found.</Text>
    </View>
  );

  const monthly = calculateMonthlyCost(sub);
  const yearly  = calculateYearlyCost(sub);
  const isCancelled = sub.status === 'Cancelled';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate('AddSubscription', { subscriptionId })}
          style={styles.editBtn}
        >
          <Ionicons name="create-outline" size={20} color={Colors.primary} />
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      </View>

      {/* Title Card */}
      <View style={styles.titleCard}>
        <View style={styles.titleRow}>
          <Text style={styles.subName}>{sub.name}</Text>
          {isCancelled && (
            <View style={styles.cancelledBadge}>
              <Text style={styles.cancelledText}>Cancelled</Text>
            </View>
          )}
        </View>
        <CategoryBadge category={sub.category} />
        <Text style={styles.renewalText}>
          {isCancelled ? 'Cancelled' : getRenewalLabel(sub.renewalDate)}
        </Text>
      </View>

      {/* Cost breakdown */}
      <View style={styles.costRow}>
        <View style={styles.costCard}>
          <Text style={styles.costLabel}>Amount</Text>
          <Text style={styles.costValue}>{formatCurrency(sub.amount, sub.currency)}</Text>
          <Text style={styles.costFreq}>{sub.frequency}</Text>
        </View>
        <View style={styles.costCard}>
          <Text style={styles.costLabel}>Per Month</Text>
          <Text style={styles.costValue}>{formatCurrency(monthly, sub.currency)}</Text>
          <Text style={styles.costFreq}>equivalent</Text>
        </View>
        <View style={styles.costCard}>
          <Text style={styles.costLabel}>Per Year</Text>
          <Text style={styles.costValue}>{formatCurrency(yearly, sub.currency)}</Text>
          <Text style={styles.costFreq}>projected</Text>
        </View>
      </View>

      {/* Details */}
      <View style={styles.detailsCard}>
        <DetailRow icon="calendar-outline"  label="Renewal Date" value={(() => {
          try { return format(parseISO(sub.renewalDate), 'MMMM d, yyyy'); }
          catch { return sub.renewalDate; }
        })()} />
        <DetailRow icon="notifications-outline" label="Reminder"  value={`${sub.reminderDaysBefore} day${sub.reminderDaysBefore > 1 ? 's' : ''} before`} />
        {sub.notes ? <DetailRow icon="document-text-outline" label="Notes" value={sub.notes} /> : null}
        <DetailRow icon="information-circle-outline" label="Status" value={sub.status} valueColor={isCancelled ? Colors.danger : Colors.success} />
      </View>

      {/* Actions */}
      <View style={styles.actionsSection}>
        {!isCancelled && (
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <Ionicons name="ban-outline" size={18} color={Colors.warning} />
            <Text style={styles.cancelButtonText}>Mark as Cancelled</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
          <Text style={styles.deleteButtonText}>Delete Subscription</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
};

const DetailRow = ({
  icon, label, value, valueColor,
}: {
  icon: string; label: string; value: string; valueColor?: string;
}) => (
  <View style={styles.detailRow}>
    <Ionicons name={icon as any} size={18} color={Colors.textSecondary} />
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingBottom: 40 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.primaryLight, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
  },
  editText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  titleCard: {
    marginHorizontal: 20, backgroundColor: Colors.card, borderRadius: 20, padding: 20,
    marginBottom: 12, gap: 10,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subName: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, flex: 1 },
  cancelledBadge: { backgroundColor: Colors.dangerLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cancelledText: { fontSize: 11, color: Colors.danger, fontWeight: '700' },
  renewalText: { fontSize: 13, color: Colors.textSecondary },
  costRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 12 },
  costCard: {
    flex: 1, backgroundColor: Colors.card, borderRadius: 14, padding: 12,
    alignItems: 'center', borderWidth: 1, borderColor: Colors.cardBorder,
  },
  costLabel: { fontSize: 10, color: Colors.textMuted, marginBottom: 4 },
  costValue: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  costFreq: { fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  detailsCard: {
    marginHorizontal: 20, backgroundColor: Colors.card, borderRadius: 16, padding: 16,
    marginBottom: 20, gap: 2,
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  detailLabel: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  detailValue: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, textAlign: 'right', flex: 1 },
  actionsSection: { paddingHorizontal: 20, gap: 10 },
  cancelButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.warningLight, borderRadius: 14, paddingVertical: 14,
    borderWidth: 1, borderColor: Colors.warning + '40',
  },
  cancelButtonText: { fontSize: 15, fontWeight: '700', color: Colors.warning },
  deleteButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.dangerLight, borderRadius: 14, paddingVertical: 14,
    borderWidth: 1, borderColor: Colors.danger + '40',
  },
  deleteButtonText: { fontSize: 15, fontWeight: '700', color: Colors.danger },
});

export default SubscriptionDetailsScreen;
