// src/screens/premium/PremiumScreen.tsx

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format } from 'date-fns';
import { RootStackParamList, PremiumPlan } from '../../types';
import { Colors } from '../../constants/colors';
import { useAuth } from '../../hooks/useAuth';
import { activatePremium } from '../../services/auth.service';
import { purchaseSubscription, restorePurchases, isBillingAvailable } from '../../services/billing.service';
import { logEvent } from '../../services/analytics.service';
import {
  PREMIUM_PLANS, PREMIUM_FEATURES, PREMIUM_CURRENCY, getPlanMeta,
} from '../../constants/premium';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Premium'>;
};

const PremiumScreen: React.FC<Props> = ({ navigation }) => {
  const { user, userProfile, refreshProfile } = useAuth();
  const isPremium = !!userProfile?.isPremium;

  const [selectedPlan, setSelectedPlan] = useState<PremiumPlan>('annual');
  const [processing, setProcessing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    logEvent('paywall_viewed', { isPremium });
  }, []);

  // Grant entitlement after a confirmed purchase (or dev fallback) and refresh.
  const grantPlan = async (plan: PremiumPlan) => {
    await activatePremium(user!.uid, plan);
    await refreshProfile();
    logEvent('upgrade_completed', { plan, billing: isBillingAvailable() ? 'play' : 'dev' });
    Alert.alert(
      'Welcome to Pro! 🎉',
      'You now have unlimited subscriptions and all premium features unlocked.',
      [{ text: 'Great', onPress: () => navigation.goBack() }]
    );
  };

  const handleUpgrade = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to upgrade to Pro.');
      return;
    }

    const plan = getPlanMeta(selectedPlan);
    Alert.alert(
      'Confirm Upgrade',
      `Subscribe to SubSaver Pro ${plan.label} for ${PREMIUM_CURRENCY} ${plan.price.toLocaleString()}/${plan.period}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Subscribe',
          onPress: async () => {
            setProcessing(true);
            logEvent('upgrade_started', { plan: selectedPlan });
            try {
              if (isBillingAvailable()) {
                // Real Google Play purchase flow.
                const result = await purchaseSubscription(selectedPlan);
                if (result.success) {
                  await grantPlan(result.plan ?? selectedPlan);
                } else if (result.cancelled) {
                  logEvent('upgrade_failed', { plan: selectedPlan, reason: 'cancelled' });
                } else {
                  logEvent('upgrade_failed', { plan: selectedPlan, reason: result.error ?? 'unknown' });
                  Alert.alert('Purchase Failed', 'Your purchase could not be completed. Please try again.');
                }
              } else {
                // Dev/Expo Go fallback — no native billing available.
                // Replaced by the Play flow above in production builds.
                await new Promise(res => setTimeout(res, 1000));
                await grantPlan(selectedPlan);
              }
            } catch {
              logEvent('upgrade_failed', { plan: selectedPlan, reason: 'exception' });
              Alert.alert('Upgrade Failed', 'Something went wrong. Please try again.');
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleRestore = async () => {
    if (!user) return;
    setRestoring(true);
    try {
      const { active, plan } = await restorePurchases();
      if (active) {
        await activatePremium(user.uid, plan ?? 'monthly');
        await refreshProfile();
        logEvent('purchase_restored', { plan: plan ?? 'unknown' });
        Alert.alert('Restored', 'Your SubSaver Pro subscription has been restored.');
      } else {
        Alert.alert('Nothing to Restore', 'No active subscription was found for this account.');
      }
    } catch {
      Alert.alert('Restore Failed', 'Could not restore purchases. Please try again.');
    } finally {
      setRestoring(false);
    }
  };

  // ----- Already Pro: show active-plan summary -----
  if (isPremium) {
    const plan = userProfile?.premiumPlan ? getPlanMeta(userProfile.premiumPlan) : null;
    const renews = userProfile?.premiumExpiresAt
      ? format(new Date(userProfile.premiumExpiresAt), 'd MMM yyyy')
      : null;

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.hero}>
          <View style={[styles.heroIcon, { backgroundColor: Colors.successLight }]}>
            <Ionicons name="checkmark-circle" size={40} color={Colors.success} />
          </View>
          <Text style={styles.heroTitle}>You're on Pro</Text>
          <Text style={styles.heroSubtitle}>
            All premium features are unlocked. Thank you for supporting SubSaver AI!
          </Text>
        </View>

        <View style={styles.activeCard}>
          <View style={styles.activeRow}>
            <Text style={styles.activeLabel}>Plan</Text>
            <Text style={styles.activeValue}>{plan?.label ?? 'SubSaver Pro'}</Text>
          </View>
          {renews && (
            <>
              <View style={styles.activeDivider} />
              <View style={styles.activeRow}>
                <Text style={styles.activeLabel}>Renews on</Text>
                <Text style={styles.activeValue}>{renews}</Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.featuresCard}>
          {PREMIUM_FEATURES.map((f, i) => (
            <View key={f.label} style={[styles.featureRow, i < PREMIUM_FEATURES.length - 1 && styles.featureBorder]}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon as any} size={20} color={Colors.primary} />
              </View>
              <View style={styles.featureInfo}>
                <Text style={styles.featureLabel}>{f.label}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            </View>
          ))}
        </View>

        <Text style={styles.note}>Manage or cancel your plan anytime from Settings → Plan.</Text>
        <View style={{ height: 60 }} />
      </ScrollView>
    );
  }

  // ----- Free user: upgrade flow -----
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="close" size={20} color={Colors.textPrimary} />
      </TouchableOpacity>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="star" size={40} color={Colors.warning} />
        </View>
        <Text style={styles.heroTitle}>SubSaver Pro</Text>
        <Text style={styles.heroSubtitle}>
          Unlock unlimited subscriptions, smart messages and detailed insights to save even more.
        </Text>
      </View>

      {/* Features */}
      <View style={styles.featuresCard}>
        {PREMIUM_FEATURES.map((f, i) => (
          <View key={f.label} style={[styles.featureRow, i < PREMIUM_FEATURES.length - 1 && styles.featureBorder]}>
            <View style={styles.featureIcon}>
              <Ionicons name={f.icon as any} size={20} color={Colors.primary} />
            </View>
            <View style={styles.featureInfo}>
              <Text style={styles.featureLabel}>{f.label}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
          </View>
        ))}
      </View>

      {/* Plan selector */}
      <Text style={styles.planHeading}>Choose your plan</Text>
      <View style={styles.planList}>
        {PREMIUM_PLANS.map(plan => {
          const active = selectedPlan === plan.id;
          return (
            <TouchableOpacity
              key={plan.id}
              style={[styles.planCard, active && styles.planCardActive]}
              onPress={() => setSelectedPlan(plan.id)}
              activeOpacity={0.85}
            >
              <View style={styles.planRadio}>
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={active ? Colors.primary : Colors.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.planTitleRow}>
                  <Text style={styles.planLabel}>{plan.label}</Text>
                  {plan.badge && (
                    <View style={styles.planBadge}>
                      <Text style={styles.planBadgeText}>{plan.badge}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.planBilled}>{plan.billedAs}</Text>
              </View>
              <View style={styles.planPriceBox}>
                <Text style={styles.planPrice}>
                  {PREMIUM_CURRENCY} {plan.price.toLocaleString()}
                </Text>
                <Text style={styles.planPeriod}>/{plan.period}</Text>
                {plan.savingsLabel && <Text style={styles.planSave}>{plan.savingsLabel}</Text>}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* CTA */}
      <TouchableOpacity
        style={[styles.upgradeBtn, processing && { opacity: 0.7 }]}
        onPress={handleUpgrade}
        disabled={processing}
        activeOpacity={0.85}
      >
        {processing ? (
          <ActivityIndicator color={Colors.white} />
        ) : (
          <>
            <Ionicons name="star" size={18} color={Colors.white} />
            <Text style={styles.upgradeText}>Upgrade to Pro</Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.restoreBtn} onPress={handleRestore} disabled={restoring}>
        <Text style={styles.restoreText}>{restoring ? 'Restoring…' : 'Restore Purchases'}</Text>
      </TouchableOpacity>

      <Text style={styles.note}>Cancel anytime. Your plan renews automatically until cancelled.</Text>
      <View style={{ height: 60 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  closeBtn: {
    alignSelf: 'flex-start', marginTop: 56, marginBottom: 20,
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  hero: { alignItems: 'center', marginBottom: 28, gap: 12 },
  heroIcon: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: Colors.warningLight, alignItems: 'center', justifyContent: 'center',
  },
  heroTitle: { fontSize: 28, fontWeight: '800', color: Colors.textPrimary },
  heroSubtitle: {
    fontSize: 14, color: Colors.textSecondary,
    textAlign: 'center', lineHeight: 20,
  },
  featuresCard: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 16,
    borderWidth: 1, borderColor: Colors.cardBorder, marginBottom: 20,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  featureBorder: { borderBottomWidth: 1, borderBottomColor: Colors.divider },
  featureIcon: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  featureInfo: { flex: 1 },
  featureLabel: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  featureDesc: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },

  // Plan selector
  planHeading: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 12 },
  planList: { gap: 12, marginBottom: 20 },
  planCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.card, borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: Colors.cardBorder,
  },
  planCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  planRadio: { width: 24, alignItems: 'center' },
  planTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  planLabel: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  planBadge: {
    backgroundColor: Colors.success, borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  planBadgeText: { fontSize: 9, fontWeight: '800', color: Colors.white, textTransform: 'uppercase' },
  planBilled: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  planPriceBox: { alignItems: 'flex-end' },
  planPrice: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  planPeriod: { fontSize: 11, color: Colors.textMuted },
  planSave: { fontSize: 10, fontWeight: '700', color: Colors.success, marginTop: 2 },

  // Active (already-pro) state
  activeCard: {
    backgroundColor: Colors.card, borderRadius: 16, padding: 18,
    borderWidth: 1, borderColor: Colors.cardBorder, marginBottom: 20,
  },
  activeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  activeLabel: { fontSize: 13, color: Colors.textSecondary },
  activeValue: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  activeDivider: { height: 1, backgroundColor: Colors.divider, marginVertical: 12 },

  upgradeBtn: {
    backgroundColor: Colors.primary, borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    marginBottom: 12, minHeight: 54,
  },
  upgradeText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  restoreBtn: { alignSelf: 'center', paddingVertical: 8, marginBottom: 4 },
  restoreText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  note: { textAlign: 'center', fontSize: 12, color: Colors.textMuted },
});

export default PremiumScreen;
