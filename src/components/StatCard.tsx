// src/components/StatCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

interface Props {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  subtitle?: string;
  accent?: boolean;
}

const StatCard: React.FC<Props> = ({
  label,
  value,
  icon,
  iconColor = Colors.primary,
  subtitle,
  accent = false,
}) => (
  <View style={[styles.card, accent && styles.cardAccent]}>
    {icon && (
      <View style={[styles.iconBox, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
    )}
    <Text style={[styles.label, accent && styles.labelAccent]}>{label}</Text>
    <Text style={[styles.value, accent && styles.valueAccent]}>{value}</Text>
    {subtitle ? (
      <Text style={[styles.subtitle, accent && styles.subtitleAccent]}>{subtitle}</Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    flex: 1,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  cardAccent: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
    fontWeight: '500',
  },
  labelAccent: {
    color: 'rgba(255,255,255,0.75)',
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  valueAccent: {
    color: Colors.white,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  subtitleAccent: {
    color: 'rgba(255,255,255,0.6)',
  },
});

export default StatCard;
