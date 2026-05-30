// src/screens/settings/SettingsScreen.tsx

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { HomeStackParamList, MainTabParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { useAuth } from '../../hooks/useAuth';
import { logOut, updateUserCurrency, cancelPremium } from '../../services/auth.service';
import { cancelAllReminders } from '../../services/notification.service';

type Props = {
  navigation: CompositeNavigationProp<
    NativeStackNavigationProp<HomeStackParamList>,
    BottomTabNavigationProp<MainTabParamList>
  >;
};

const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const { user, userProfile, refreshProfile } = useAuth();
  const [currency, setCurrency] = useState(userProfile?.currency ?? 'Rs');
  const [saving, setSaving] = useState(false);

  const handleSaveCurrency = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserCurrency(user.uid, currency.trim() || 'Rs');
      await refreshProfile();
      Alert.alert('Saved', 'Currency preference updated.');
    } catch {
      Alert.alert('Error', 'Failed to save currency.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelPremium = () => {
    if (!user) return;
    Alert.alert(
      'Cancel SubSaver Pro',
      'You will keep Pro features until the end of your billing period, then return to the free plan (up to 5 active subscriptions). Continue?',
      [
        { text: 'Keep Pro', style: 'cancel' },
        {
          text: 'Cancel Plan',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelPremium(user.uid);
              await refreshProfile();
              Alert.alert('Plan Cancelled', 'You have been moved to the free plan.');
            } catch {
              Alert.alert('Error', 'Failed to cancel your plan. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await cancelAllReminders();
          await logOut();
        },
      },
    ]);
  };

  const SettingRow = ({
    icon, iconColor = Colors.primary, label, sublabel, onPress, right, danger = false,
  }: {
    icon: string; iconColor?: string; label: string; sublabel?: string;
    onPress?: () => void; right?: React.ReactNode; danger?: boolean;
  }) => (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIcon, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingLabel, danger && { color: Colors.danger }]}>{label}</Text>
        {sublabel && <Text style={styles.settingSubLabel}>{sublabel}</Text>}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} /> : null)}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Settings</Text>

      {/* Account */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>Account</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userProfile?.displayName?.charAt(0).toUpperCase() ?? 'U'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{userProfile?.displayName ?? 'User'}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
          {userProfile?.isPremium && (
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumBadgeText}>PRO</Text>
            </View>
          )}
        </View>
      </View>

      {/* Preferences */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>Preferences</Text>
      </View>
      <View style={styles.card}>
        {/* Currency */}
        <View style={styles.currencyRow}>
          <View style={[styles.settingIcon, { backgroundColor: Colors.primary + '20' }]}>
            <Ionicons name="cash-outline" size={18} color={Colors.primary} />
          </View>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Currency Symbol</Text>
            <Text style={styles.settingSubLabel}>Used across all subscriptions</Text>
          </View>
          <TextInput
            style={styles.currencyInput}
            value={currency}
            onChangeText={setCurrency}
            maxLength={5}
            selectTextOnFocus
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveCurrency} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? '...' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Plan */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>Plan</Text>
      </View>
      <View style={styles.card}>
        <SettingRow
          icon={userProfile?.isPremium ? 'star' : 'star-outline'}
          iconColor={Colors.warning}
          label={userProfile?.isPremium ? 'SubSaver Pro' : 'Free Plan'}
          sublabel={userProfile?.isPremium ? 'Unlimited subscriptions' : 'Up to 5 active subscriptions'}
          onPress={() => (navigation as any).navigate('Premium')}
          right={
            userProfile?.isPremium ? (
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumBadgeText}>PRO</Text>
              </View>
            ) : (
              <View style={styles.upgradePill}>
                <Text style={styles.upgradePillText}>Upgrade</Text>
              </View>
            )
          }
        />
        {userProfile?.isPremium && (
          <>
            <View style={styles.divider} />
            <SettingRow
              icon="close-circle-outline"
              iconColor={Colors.danger}
              label="Cancel Subscription"
              sublabel="Return to the free plan"
              onPress={handleCancelPremium}
            />
          </>
        )}
      </View>

      {/* Logout */}
      <View style={styles.sectionHeader} />
      <View style={styles.card}>
        <SettingRow
          icon="log-out-outline"
          iconColor={Colors.danger}
          label="Log Out"
          danger
          onPress={handleLogout}
        />
      </View>

      <Text style={styles.version}>SubSaver AI v1.0.0</Text>
      <View style={{ height: 80 }} />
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
  sectionHeader: { paddingHorizontal: 20, paddingBottom: 6, paddingTop: 16 },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: {
    marginHorizontal: 20, backgroundColor: Colors.card, borderRadius: 16,
    paddingHorizontal: 16, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  avatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: Colors.white },
  profileName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  profileEmail: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  premiumBadge: {
    backgroundColor: Colors.warning, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  premiumBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.white },
  upgradePill: {
    backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12,
  },
  upgradePillText: { fontSize: 12, fontWeight: '700', color: Colors.white },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  settingSubLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  divider: { height: 1, backgroundColor: Colors.divider },
  currencyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  currencyInput: {
    borderWidth: 1, borderColor: Colors.inputBorder, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, color: Colors.textPrimary,
    width: 50, textAlign: 'center', backgroundColor: Colors.inputBackground,
  },
  saveBtn: {
    backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
  },
  saveBtnText: { fontSize: 12, fontWeight: '700', color: Colors.white },
  version: { textAlign: 'center', fontSize: 12, color: Colors.textMuted, marginTop: 24 },
});

export default SettingsScreen;
