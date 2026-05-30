// src/components/CategoryBadge.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Category } from '../types';
import { getCategoryMeta } from '../constants/categories';

interface Props {
  category: Category;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

const CategoryBadge: React.FC<Props> = ({ category, showLabel = true, size = 'md' }) => {
  const meta = getCategoryMeta(category);
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: meta.color + '20' },
        isSmall && styles.badgeSm,
      ]}
    >
      <Ionicons
        name={meta.icon as any}
        size={isSmall ? 12 : 14}
        color={meta.color}
      />
      {showLabel && (
        <Text style={[styles.label, { color: meta.color }, isSmall && styles.labelSm]}>
          {category}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
    alignSelf: 'flex-start',
  },
  badgeSm: {
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  labelSm: {
    fontSize: 10,
  },
});

export default CategoryBadge;
