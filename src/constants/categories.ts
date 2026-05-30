// src/constants/categories.ts

import { Category } from '../types';
import { Colors } from './colors';

export interface CategoryMeta {
  label: Category;
  color: string;
  icon: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { label: 'Streaming',  color: Colors.categoryStreaming,  icon: 'tv-outline' },
  { label: 'Internet',   color: Colors.categoryInternet,   icon: 'wifi-outline' },
  { label: 'Mobile',     color: Colors.categoryMobile,     icon: 'phone-portrait-outline' },
  { label: 'Gym',        color: Colors.categoryGym,        icon: 'barbell-outline' },
  { label: 'Insurance',  color: Colors.categoryInsurance,  icon: 'shield-checkmark-outline' },
  { label: 'Software',   color: Colors.categorySoftware,   icon: 'laptop-outline' },
  { label: 'Other',      color: Colors.categoryOther,      icon: 'ellipsis-horizontal-circle-outline' },
];

export const getCategoryMeta = (category: Category): CategoryMeta => {
  return CATEGORIES.find(c => c.label === category) ?? CATEGORIES[CATEGORIES.length - 1];
};

export const FREQUENCIES = ['Weekly', 'Monthly', 'Yearly', 'One-time'] as const;

export const REMINDER_OPTIONS: { label: string; value: 1 | 3 | 7 }[] = [
  { label: '1 day before',  value: 1 },
  { label: '3 days before', value: 3 },
  { label: '7 days before', value: 7 },
];

export const FREE_PLAN_LIMIT = 5;
