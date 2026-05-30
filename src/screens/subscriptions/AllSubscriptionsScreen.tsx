// src/screens/subscriptions/AllSubscriptionsScreen.tsx

import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TextInput, TouchableOpacity, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { HomeStackParamList, MainTabParamList, Subscription, Category, SubscriptionStatus } from '../../types';
import { Colors } from '../../constants/colors';
import { CATEGORIES } from '../../constants/categories';
import { useAuth } from '../../hooks/useAuth';
import { useSubscriptions } from '../../hooks/useSubscriptions';
import { calculateMonthlyCost, getDaysUntilRenewal } from '../../utils/calculations';
import SubscriptionCard from '../../components/SubscriptionCard';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';

type Props = {
  navigation: CompositeNavigationProp<
    NativeStackNavigationProp<HomeStackParamList>,
    BottomTabNavigationProp<MainTabParamList>
  >;
};

type SortOption = 'renewal' | 'amount' | 'name';
type StatusFilter = 'All' | SubscriptionStatus;

const AllSubscriptionsScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const { subscriptions, loading, refresh } = useSubscriptions(user?.uid ?? null);

  const [search, setSearch]           = useState('');
  const [categoryFilter, setCategory] = useState<Category | 'All'>('All');
  const [statusFilter, setStatus]     = useState<StatusFilter>('All');
  const [sortBy, setSortBy]           = useState<SortOption>('renewal');

  const filtered = useMemo(() => {
    let result = [...subscriptions];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(s => s.name.toLowerCase().includes(q));
    }
    if (categoryFilter !== 'All') {
      result = result.filter(s => s.category === categoryFilter);
    }
    if (statusFilter !== 'All') {
      result = result.filter(s => s.status === statusFilter);
    }

    result.sort((a, b) => {
      if (sortBy === 'renewal') return getDaysUntilRenewal(a.renewalDate) - getDaysUntilRenewal(b.renewalDate);
      if (sortBy === 'amount')  return calculateMonthlyCost(b) - calculateMonthlyCost(a);
      if (sortBy === 'name')    return a.name.localeCompare(b.name);
      return 0;
    });

    return result;
  }, [subscriptions, search, categoryFilter, statusFilter, sortBy]);

  if (loading) return <LoadingSpinner message="Loading subscriptions..." />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>All Subscriptions</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => (navigation as any).navigate('HomeStack', { screen: 'AddSubscription', params: {} })}
        >
          <Ionicons name="add" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={Colors.placeholder} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search subscriptions..."
          placeholderTextColor={Colors.placeholder}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.placeholder} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter + Sort */}
      <View style={styles.filters}>
        {/* Status */}
        <View style={styles.filterRow}>
          {(['All', 'Active', 'Cancelled'] as StatusFilter[]).map(s => (
            <TouchableOpacity
              key={s}
              style={[styles.filterChip, statusFilter === s && styles.filterChipActive]}
              onPress={() => setStatus(s)}
            >
              <Text style={[styles.filterChipText, statusFilter === s && styles.filterChipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sort */}
        <View style={styles.filterRow}>
          <Text style={styles.sortLabel}>Sort:</Text>
          {([
            { value: 'renewal', label: 'Date' },
            { value: 'amount',  label: 'Amount' },
            { value: 'name',    label: 'Name' },
          ] as { value: SortOption; label: string }[]).map(s => (
            <TouchableOpacity
              key={s.value}
              style={[styles.filterChip, sortBy === s.value && styles.filterChipActive]}
              onPress={() => setSortBy(s.value)}
            >
              <Text style={[styles.filterChipText, sortBy === s.value && styles.filterChipTextActive]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Count */}
      <Text style={styles.countText}>{filtered.length} subscription{filtered.length !== 1 ? 's' : ''}</Text>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <SubscriptionCard
            subscription={item}
            onPress={() => (navigation as any).navigate('HomeStack', {
              screen: 'SubscriptionDetails',
              params: { subscriptionId: item.id },
            })}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No subscriptions found"
            subtitle="Try changing your filters or add a new subscription."
          />
        }
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  addBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: 12, marginHorizontal: 20, marginBottom: 12,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.inputBorder, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  filters: { paddingHorizontal: 20, gap: 8, marginBottom: 8 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sortLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  filterChip: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1.5, borderColor: Colors.inputBorder, backgroundColor: Colors.card,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.white },
  countText: { fontSize: 12, color: Colors.textMuted, paddingHorizontal: 20, marginBottom: 8 },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
});

export default AllSubscriptionsScreen;
