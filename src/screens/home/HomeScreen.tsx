// src/screens/home/HomeScreen.tsx

import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { HomeStackParamList, MainTabParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { useAuth } from '../../hooks/useAuth';
import { useSubscriptions } from '../../hooks/useSubscriptions';
import {
  getTotalMonthlyCost, getTotalYearlyCost,
  getUpcomingRenewals, getBiggestExpense, formatCurrency,
} from '../../utils/calculations';
import StatCard from '../../components/StatCard';
import RenewalItem from '../../components/RenewalItem';
import SubscriptionCard from '../../components/SubscriptionCard';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';

type Props = {
  navigation: CompositeNavigationProp<
    NativeStackNavigationProp<HomeStackParamList, 'HomeMain'>,
    BottomTabNavigationProp<MainTabParamList>
  >;
};

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { user, userProfile } = useAuth();
  const { subscriptions, loading, refresh } = useSubscriptions(user?.uid ?? null);

  const monthly   = getTotalMonthlyCost(subscriptions);
  const yearly    = getTotalYearlyCost(subscriptions);
  const upcoming  = getUpcomingRenewals(subscriptions, 7);
  const biggest   = getBiggestExpense(subscriptions);
  const active    = subscriptions.filter(s => s.status === 'Active').length;
  const currency  = userProfile?.currency ?? 'Rs';

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) return <LoadingSpinner message="Loading your subscriptions..." />;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting()},</Text>
          <Text style={styles.name}>
            {userProfile?.displayName?.split(' ')[0] ?? 'there'} 👋
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AddSubscription', {})}
        >
          <Ionicons name="add" size={22} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Main spending card */}
      <View style={styles.mainCard}>
        <Text style={styles.mainCardLabel}>Monthly Spending</Text>
        <Text style={styles.mainCardAmount}>{formatCurrency(monthly, currency)}</Text>
        <View style={styles.mainCardDivider} />
        <View style={styles.mainCardRow}>
          <View>
            <Text style={styles.mainCardSubLabel}>Yearly</Text>
            <Text style={styles.mainCardSubValue}>{formatCurrency(yearly, currency)}</Text>
          </View>
          <View style={styles.mainCardDot} />
          <View>
            <Text style={styles.mainCardSubLabel}>Active</Text>
            <Text style={styles.mainCardSubValue}>{active} subs</Text>
          </View>
        </View>
      </View>

      {/* Stat cards row */}
      <View style={styles.statsRow}>
        <StatCard
          label="Active Subs"
          value={String(active)}
          icon="layers-outline"
          iconColor={Colors.primary}
        />
        <StatCard
          label="Renewing Soon"
          value={String(upcoming.length)}
          icon="alarm-outline"
          iconColor={upcoming.length > 0 ? Colors.warning : Colors.success}
        />
      </View>

      {/* Biggest expense */}
      {biggest && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Biggest Expense</Text>
          <TouchableOpacity
            style={styles.biggestCard}
            onPress={() => navigation.navigate('SubscriptionDetails', { subscriptionId: biggest.id })}
            activeOpacity={0.8}
          >
            <View>
              <Text style={styles.biggestName}>{biggest.name}</Text>
              <Text style={styles.biggestFreq}>{biggest.frequency}</Text>
            </View>
            <Text style={styles.biggestAmount}>
              {formatCurrency(biggest.amount, biggest.currency)}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Upcoming renewals */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Renewing in 7 Days</Text>
          {upcoming.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{upcoming.length}</Text>
            </View>
          )}
        </View>

        {upcoming.length === 0 ? (
          <View style={styles.emptyRenewals}>
            <Ionicons name="checkmark-circle-outline" size={24} color={Colors.success} />
            <Text style={styles.emptyRenewalsText}>No renewals in the next 7 days</Text>
          </View>
        ) : (
          upcoming.map(sub => (
            <RenewalItem
              key={sub.id}
              subscription={sub}
              onPress={() => navigation.navigate('SubscriptionDetails', { subscriptionId: sub.id })}
            />
          ))
        )}
      </View>

      {/* All subscriptions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All Subscriptions</Text>
          {subscriptions.length > 0 && (
            <Text style={styles.countLabel}>{subscriptions.length}</Text>
          )}
        </View>

        {subscriptions.length === 0 ? (
          <EmptyState
            icon="wallet-outline"
            title="No subscriptions yet"
            subtitle="Add your first subscription to start tracking your spending."
            actionLabel="Add Subscription"
            onAction={() => navigation.navigate('AddSubscription', {})}
          />
        ) : (
          subscriptions.map(sub => (
            <SubscriptionCard
              key={sub.id}
              subscription={sub}
              onPress={() => navigation.navigate('SubscriptionDetails', { subscriptionId: sub.id })}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingBottom: 100 },
  header: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 20,
  },
  greeting: { fontSize: 14, color: Colors.textSecondary },
  name: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
  addButton: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  mainCard: {
    marginHorizontal: 20, marginBottom: 16,
    backgroundColor: Colors.primary, borderRadius: 20, padding: 22,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  mainCardLabel: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginBottom: 4 },
  mainCardAmount: { fontSize: 34, fontWeight: '800', color: Colors.white },
  mainCardDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 16 },
  mainCardRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  mainCardDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.4)' },
  mainCardSubLabel: { fontSize: 11, color: 'rgba(255,255,255,0.65)', marginBottom: 2 },
  mainCardSubValue: { fontSize: 16, fontWeight: '700', color: Colors.white },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 16 },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  badge: {
    backgroundColor: Colors.warning, borderRadius: 10,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: Colors.white },
  biggestCard: {
    backgroundColor: Colors.card, borderRadius: 14, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1, borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 1,
  },
  biggestName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  biggestFreq: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  biggestAmount: { fontSize: 18, fontWeight: '800', color: Colors.primary },
  countLabel: {
    fontSize: 12, fontWeight: '700', color: Colors.textMuted,
    backgroundColor: Colors.divider, borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  emptyRenewals: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.successLight, borderRadius: 12, padding: 14,
  },
  emptyRenewalsText: { fontSize: 13, color: Colors.success, fontWeight: '500' },
});

export default HomeScreen;
