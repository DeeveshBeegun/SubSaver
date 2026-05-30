// src/components/UpgradePrompt.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

interface Props {
  title?: string;
  message: string;
  onUpgrade: () => void;
  /** Compact inline variant (smaller padding, no large icon). */
  compact?: boolean;
}

/**
 * Reusable "locked feature" card prompting a free user to upgrade to Pro.
 * Navigation is left to the caller via onUpgrade so this stays screen-agnostic.
 */
const UpgradePrompt: React.FC<Props> = ({ title = 'Pro Feature', message, onUpgrade, compact }) => (
  <View style={[styles.card, compact && styles.cardCompact]}>
    {!compact && (
      <View style={styles.iconCircle}>
        <Ionicons name="lock-closed" size={22} color={Colors.primary} />
      </View>
    )}
    <View style={styles.textWrap}>
      <View style={styles.titleRow}>
        {compact && <Ionicons name="lock-closed" size={13} color={Colors.primary} />}
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.message}>{message}</Text>
    </View>
    <TouchableOpacity style={styles.button} onPress={onUpgrade} activeOpacity={0.85}>
      <Ionicons name="star" size={14} color={Colors.white} />
      <Text style={styles.buttonText}>Upgrade to Pro</Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  cardCompact: { padding: 14, gap: 10 },
  iconCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center',
  },
  textWrap: { alignItems: 'center', gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  message: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18 },
  button: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.primary, borderRadius: 12,
    paddingHorizontal: 18, paddingVertical: 10,
  },
  buttonText: { fontSize: 13, fontWeight: '700', color: Colors.white },
});

export default UpgradePrompt;
