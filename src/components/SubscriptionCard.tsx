// src/components/SubscriptionCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Subscription } from '../types';
import { Colors } from '../constants/colors';
import { calculateMonthlyCost, formatCurrency, getRenewalLabel, getDaysUntilRenewal } from '../utils/calculations';
import { getCategoryMeta } from '../constants/categories';
import CategoryBadge from './CategoryBadge';

interface Props {
  subscription: Subscription;
  onPress: () => void;
}

const SubscriptionCard: React.FC<Props> = ({ subscription, onPress }) => {
  const meta = getCategoryMeta(subscription.category);
  const monthlyCost = calculateMonthlyCost(subscription);
  const renewalLabel = getRenewalLabel(subscription.renewalDate);
  const daysUntil = getDaysUntilRenewal(subscription.renewalDate);
  const isCancelled = subscription.status === 'Cancelled';
  const isUrgent = daysUntil >= 0 && daysUntil <= 3 && !isCancelled;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconBox, { backgroundColor: meta.color + '20' }]}>
        <Ionicons name={meta.icon as any} size={22} color={meta.color} />
      </View>

      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{subscription.name}</Text>
          {isCancelled && (
            <View style={styles.cancelledBadge}>
              <Text style={styles.cancelledText}>Cancelled</Text>
            </View>
          )}
        </View>
        <CategoryBadge category={subscription.category} size="sm" />
        <View style={styles.bottomRow}>
          <Text style={[styles.renewal, isUrgent && styles.renewalUrgent]}>
            {isCancelled ? 'Cancelled' : renewalLabel}
          </Text>
          <Text style={styles.frequency}>{subscription.frequency}</Text>
        </View>
      </View>

      <View style={styles.amountBox}>
        <Text style={styles.amount}>
          {subscription.currency} {subscription.amount.toFixed(0)}
        </Text>
        {subscription.frequency !== 'Monthly' && subscription.frequency !== 'One-time' && (
          <Text style={styles.monthly}>
            {formatCurrency(monthlyCost, subscription.currency)}/mo
          </Text>
        )}
        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} style={{ marginTop: 4 }} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  cancelledBadge: {
    backgroundColor: Colors.dangerLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cancelledText: {
    fontSize: 10,
    color: Colors.danger,
    fontWeight: '600',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  renewal: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  renewalUrgent: {
    color: Colors.warning,
    fontWeight: '600',
  },
  frequency: {
    fontSize: 11,
    color: Colors.textMuted,
    backgroundColor: Colors.divider,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  amountBox: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  monthly: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
});

export default SubscriptionCard;
