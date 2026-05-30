// src/components/RenewalItem.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Subscription } from '../types';
import { Colors } from '../constants/colors';
import { getDaysUntilRenewal, formatCurrency } from '../utils/calculations';
import { getCategoryMeta } from '../constants/categories';

interface Props {
  subscription: Subscription;
  onPress: () => void;
}

const RenewalItem: React.FC<Props> = ({ subscription, onPress }) => {
  const meta = getCategoryMeta(subscription.category);
  const days = getDaysUntilRenewal(subscription.renewalDate);
  const isToday = days === 0;
  const isTomorrow = days === 1;
  const isUrgent = days <= 1;

  const dayLabel = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : `${days}d`;

  return (
    <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.dayBadge, isUrgent && styles.dayBadgeUrgent]}>
        <Text style={[styles.dayText, isUrgent && styles.dayTextUrgent]}>{dayLabel}</Text>
      </View>
      <View style={[styles.icon, { backgroundColor: meta.color + '20' }]}>
        <Ionicons name={meta.icon as any} size={16} color={meta.color} />
      </View>
      <Text style={styles.name} numberOfLines={1}>{subscription.name}</Text>
      <Text style={styles.amount}>
        {formatCurrency(subscription.amount, subscription.currency)}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: Colors.card,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 10,
  },
  dayBadge: {
    minWidth: 44,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
  },
  dayBadgeUrgent: {
    backgroundColor: Colors.warningLight,
  },
  dayText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  dayTextUrgent: {
    color: Colors.warning,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  amount: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
});

export default RenewalItem;
