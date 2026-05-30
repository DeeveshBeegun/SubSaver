// src/screens/insights/InsightsScreen.tsx

import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../hooks/useAuth';
import { usePremium } from '../../hooks/usePremium';
import { useSubscriptions } from '../../hooks/useSubscriptions';
import { Colors } from '../../constants/colors';
import UpgradePrompt from '../../components/UpgradePrompt';
import {
  getTotalMonthlyCost, getTotalYearlyCost,
  getMonthlyCostByCategory, getTopExpenses,
  getUpcomingRenewals, formatCurrency, calculateMonthlyCost,
  getProjectedSpend, getMonthlySpendForecast, getAverageMonthlyCost,
  getDailyCost, getYearlySavings, getSpendByFrequency,
} from '../../utils/calculations';
import { getCategoryMeta } from '../../constants/categories';
import { Category } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

const InsightsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, userProfile } = useAuth();
  const isPremium = usePremium();
  const { subscriptions, loading, refresh } = useSubscriptions(user?.uid ?? null);
  const currency = userProfile?.currency ?? 'Rs';

  const goToPremium = () => navigation.navigate('Premium');

  const monthly   = getTotalMonthlyCost(subscriptions);
  const yearly    = getTotalYearlyCost(subscriptions);
  const byCategory = getMonthlyCostByCategory(subscriptions);
  const top3      = getTopExpenses(subscriptions, 3);
  const upcoming  = getUpcomingRenewals(subscriptions, 14);
  const cancelled = subscriptions.filter(s => s.status === 'Cancelled');

  // Pro analytics
  const next30      = getProjectedSpend(subscriptions, 30);
  const avgPerSub   = getAverageMonthlyCost(subscriptions);
  const perDay      = getDailyCost(subscriptions);
  const yearlySaved = getYearlySavings(subscriptions);
  const forecast    = getMonthlySpendForecast(subscriptions, 6);
  const byFrequency = getSpendByFrequency(subscriptions);
  const forecastMax = Math.max(...forecast.map(f => f.amount), 1);

  if (loading) return <LoadingSpinner message="Crunching numbers..." />;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>Insights</Text>

      {/* Spending overview */}
      <View style={styles.overviewCard}>
        <Text style={styles.overviewLabel}>Monthly Spending</Text>
        <Text style={styles.overviewAmount}>{formatCurrency(monthly, currency)}</Text>
        <View style={styles.overviewDivider} />
        <View style={styles.overviewRow}>
          <View>
            <Text style={styles.overviewSubLabel}>Yearly Projected</Text>
            <Text style={styles.overviewSubValue}>{formatCurrency(yearly, currency)}</Text>
          </View>
          <View>
            <Text style={styles.overviewSubLabel}>Active</Text>
            <Text style={styles.overviewSubValue}>{subscriptions.filter(s => s.status === 'Active').length}</Text>
          </View>
        </View>
      </View>

      {/* Detailed analytics — Pro only */}
      {subscriptions.length > 0 && !isPremium && (
        <View style={styles.section}>
          <UpgradePrompt
            title="Detailed Insights"
            message="Unlock your 6-month spending forecast, 30-day charge projection, category & billing-cycle breakdowns, top expenses and yearly savings with SubSaver Pro."
            onUpgrade={goToPremium}
          />
        </View>
      )}

      {/* Key metrics — Pro */}
      {isPremium && subscriptions.length > 0 && (
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Ionicons name="today-outline" size={18} color={Colors.primary} />
            <Text style={styles.metricValue}>{formatCurrency(perDay, currency)}</Text>
            <Text style={styles.metricLabel}>Per day</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="albums-outline" size={18} color={Colors.info} />
            <Text style={styles.metricValue}>{formatCurrency(avgPerSub, currency)}</Text>
            <Text style={styles.metricLabel}>Avg / sub</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="card-outline" size={18} color={Colors.warning} />
            <Text style={styles.metricValue}>{formatCurrency(next30, currency)}</Text>
            <Text style={styles.metricLabel}>Next 30 days</Text>
          </View>
        </View>
      )}

      {/* 6-month forecast — Pro */}
      {isPremium && subscriptions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6-Month Forecast</Text>
          <View style={styles.card}>
            <View style={styles.chartRow}>
              {forecast.map((f, i) => {
                const h = Math.max(6, Math.round((f.amount / forecastMax) * 90));
                return (
                  <View key={i} style={styles.chartCol}>
                    <Text style={styles.chartAmt}>{Math.round(f.amount)}</Text>
                    <View style={styles.chartTrack}>
                      <View style={[styles.chartBar, { height: h }]} />
                    </View>
                    <Text style={styles.chartLabel}>{f.label}</Text>
                  </View>
                );
              })}
            </View>
            <Text style={styles.chartHint}>
              Projected charges based on each subscription's real renewal date and cycle.
            </Text>
          </View>
        </View>
      )}

      {/* Spending by category */}
      {isPremium && Object.keys(byCategory).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Spending by Category</Text>
          <View style={styles.card}>
            {Object.entries(byCategory)
              .sort(([, a], [, b]) => b - a)
              .map(([cat, amt]) => {
                const meta = getCategoryMeta(cat as Category);
                const pct = monthly > 0 ? Math.round((amt / monthly) * 100) : 0;
                return (
                  <View key={cat} style={styles.catRow}>
                    <View style={[styles.catDot, { backgroundColor: meta.color }]} />
                    <Text style={styles.catName}>{cat}</Text>
                    <View style={styles.barBg}>
                      <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: meta.color }]} />
                    </View>
                    <Text style={styles.catAmt}>{formatCurrency(amt, currency)}</Text>
                  </View>
                );
              })}
          </View>
        </View>
      )}

      {/* Top 3 expenses — Pro only */}
      {isPremium && top3.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Expenses</Text>
          <View style={styles.card}>
            {top3.map((sub, index) => (
              <View key={sub.id} style={[styles.topRow, index < top3.length - 1 && styles.topRowBorder]}>
                <Text style={styles.topRank}>#{index + 1}</Text>
                <View style={styles.topInfo}>
                  <Text style={styles.topName}>{sub.name}</Text>
                  <Text style={styles.topFreq}>{sub.frequency}</Text>
                </View>
                <Text style={styles.topAmt}>
                  {formatCurrency(calculateMonthlyCost(sub), currency)}/mo
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Spending by billing cycle — Pro */}
      {isPremium && Object.keys(byFrequency).length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>By Billing Cycle</Text>
          <View style={styles.card}>
            {Object.entries(byFrequency)
              .sort(([, a], [, b]) => b - a)
              .map(([freq, amt], i, arr) => {
                const pct = monthly > 0 ? Math.round((amt / monthly) * 100) : 0;
                return (
                  <View key={freq} style={[styles.freqRow, i < arr.length - 1 && styles.topRowBorder]}>
                    <Text style={styles.freqName}>{freq}</Text>
                    <Text style={styles.freqPct}>{pct}%</Text>
                    <Text style={styles.freqAmt}>{formatCurrency(amt, currency)}/mo</Text>
                  </View>
                );
              })}
          </View>
        </View>
      )}

      {/* Renewing soon */}
      {upcoming.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Renewing in 14 Days</Text>
          <View style={styles.card}>
            {upcoming.map((sub, i) => (
              <View key={sub.id} style={[styles.renewRow, i < upcoming.length - 1 && styles.topRowBorder]}>
                <Ionicons name="alarm-outline" size={16} color={Colors.warning} />
                <Text style={styles.renewName}>{sub.name}</Text>
                <Text style={styles.renewAmt}>{formatCurrency(sub.amount, sub.currency)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Potential savings */}
      {cancelled.length > 0 && (
        <View style={styles.section}>
          <View style={styles.savingsCard}>
            <Ionicons name="checkmark-circle-outline" size={28} color={Colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.savingsTitle}>You've cancelled {cancelled.length} subscription{cancelled.length > 1 ? 's' : ''}</Text>
              <Text style={styles.savingsSubtitle}>
                {isPremium && yearlySaved > 0
                  ? `That's about ${formatCurrency(yearlySaved, currency)} saved per year. Keep reviewing for more.`
                  : 'Keep reviewing your active subscriptions for more savings opportunities.'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {subscriptions.length === 0 && (
        <View style={styles.emptyContainer}>
          <Ionicons name="analytics-outline" size={48} color={Colors.primaryLight} />
          <Text style={styles.emptyTitle}>No data yet</Text>
          <Text style={styles.emptySubtitle}>Add your subscriptions to see insights here.</Text>
        </View>
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingBottom: 40 },
  pageTitle: {
    fontSize: 24, fontWeight: '800', color: Colors.textPrimary,
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  overviewCard: {
    marginHorizontal: 20, backgroundColor: Colors.primary, borderRadius: 20, padding: 22, marginBottom: 20,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  overviewLabel: { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  overviewAmount: { fontSize: 32, fontWeight: '800', color: Colors.white, marginTop: 4 },
  overviewDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 14 },
  overviewRow: { flexDirection: 'row', gap: 30 },
  overviewSubLabel: { fontSize: 11, color: 'rgba(255,255,255,0.65)', marginBottom: 2 },
  overviewSubValue: { fontSize: 16, fontWeight: '700', color: Colors.white },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 10 },
  card: {
    backgroundColor: Colors.card, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  // Key metrics
  metricsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 20 },
  metricCard: {
    flex: 1, backgroundColor: Colors.card, borderRadius: 14, padding: 12,
    alignItems: 'center', gap: 4, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  metricValue: { fontSize: 14, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
  metricLabel: { fontSize: 10, color: Colors.textMuted },
  // Forecast chart
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 130, paddingTop: 6 },
  chartCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  chartAmt: { fontSize: 9, color: Colors.textMuted, fontWeight: '600' },
  chartTrack: { width: 22, height: 90, justifyContent: 'flex-end', borderRadius: 6, overflow: 'hidden', backgroundColor: Colors.divider },
  chartBar: { width: '100%', backgroundColor: Colors.primary, borderRadius: 6 },
  chartLabel: { fontSize: 10, color: Colors.textSecondary, fontWeight: '600' },
  chartHint: { fontSize: 11, color: Colors.textMuted, marginTop: 12, lineHeight: 16 },
  // Frequency breakdown
  freqRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  freqName: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  freqPct: { fontSize: 12, fontWeight: '700', color: Colors.textMuted, width: 50, textAlign: 'right' },
  freqAmt: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, width: 110, textAlign: 'right' },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  catName: { fontSize: 13, color: Colors.textPrimary, width: 80, fontWeight: '500' },
  barBg: { flex: 1, height: 6, backgroundColor: Colors.divider, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  catAmt: { fontSize: 12, fontWeight: '600', color: Colors.textPrimary, width: 70, textAlign: 'right' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  topRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.divider },
  topRank: { fontSize: 16, fontWeight: '800', color: Colors.primary, width: 28 },
  topInfo: { flex: 1 },
  topName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  topFreq: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  topAmt: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  renewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  renewName: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  renewAmt: { fontSize: 13, fontWeight: '700', color: Colors.warning },
  savingsCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: Colors.successLight, borderRadius: 14, padding: 16,
  },
  savingsTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  savingsSubtitle: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  emptyContainer: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: 40 },
});

export default InsightsScreen;
