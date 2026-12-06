import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Radius } from '@/constants/Colors';
import { BookingStatus } from '@/constants/types';
import { bookingService } from '@/services';
import BookingCard from '@/components/BookingCard';

const TABS: { label: string; statuses: BookingStatus[] }[] = [
  { label: 'Upcoming', statuses: ['pending', 'confirmed', 'rescheduled'] },
  { label: 'Completed', statuses: ['completed'] },
  { label: 'Cancelled', statuses: ['cancelled', 'rejected', 'no_show'] },
];

export default function MyBookingsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = useCallback(async (force = false) => {
    try {
      const data = await bookingService.getMyBookings(force);
      setBookings(data);
    } catch (e: any) {
      console.error('Fetch bookings error:', e);
      Alert.alert('Error', e.response?.data?.message || 'Could not fetch bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings(true);
  };

  const filtered = bookings.filter(b => TABS[activeTab].statuses.includes(b.status));

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={Colors.gold} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <TouchableOpacity style={styles.plusBtn} onPress={() => router.push('/(customer)/booking' as any)}>
          <Text style={styles.plusText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {TABS.map((t, i) => (
          <TouchableOpacity key={t.label} style={[styles.tab, activeTab === i && styles.tabActive]} onPress={() => setActiveTab(i)}>
            <Text style={[styles.tabText, activeTab === i && styles.tabTextActive]}>{t.label}</Text>
            <View style={[styles.tabBadge, activeTab === i && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeTab === i && { color: Colors.black }]}>
                {bookings.filter(b => t.statuses.includes(b.status)).length}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView 
        style={styles.list} 
        contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: 24 }} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.gold} />}
      >
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyTitle}>No {TABS[activeTab].label} Bookings</Text>
            <Text style={styles.emptySub}>Your {TABS[activeTab].label.toLowerCase()} appointments will appear here</Text>
            {activeTab === 0 && (
              <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(customer)/booking' as any)}>
                <Text style={styles.emptyBtnText}>Book Now</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filtered.map(b => (
            <BookingCard
              key={b._id}
              id={b._id}
              barberName={b.barber?.name || 'Barber'}
              barberInitials={b.barber?.name?.substring(0, 2).toUpperCase() || 'BB'}
              barberColor={Colors.gold}
              serviceName={b.service?.name || 'Service'}
              date={b.date}
              startTime={b.startTime || '10:00 AM'}
              status={b.status}
              amount={b.amount || 0}
              onPress={() => router.push({ pathname: '/(customer)/booking-detail' as any, params: { bookingId: b._id } })}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: 56, paddingBottom: Spacing.md },
  title: { color: Colors.text, fontSize: 26, fontWeight: '800' },
  plusBtn: { backgroundColor: Colors.gold, borderRadius: Radius.full, paddingVertical: 8, paddingHorizontal: 16 },
  plusText: { color: Colors.black, fontWeight: '700', fontSize: 13 },
  tabRow: { flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.sm, marginBottom: Spacing.sm },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: Radius.sm, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.gold + '18', borderColor: Colors.gold },
  tabText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: Colors.gold },
  tabBadge: { backgroundColor: Colors.surface, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeActive: { backgroundColor: Colors.gold },
  tabBadgeText: { color: Colors.textSecondary, fontSize: 10, fontWeight: '700' },
  list: { flex: 1 },
  empty: { alignItems: 'center', paddingTop: 60, gap: Spacing.md, paddingHorizontal: Spacing.lg },
  emptyIcon: { fontSize: 56 },
  emptyTitle: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  emptySub: { color: Colors.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { backgroundColor: Colors.gold, borderRadius: Radius.full, paddingVertical: 12, paddingHorizontal: 28, marginTop: Spacing.sm },
  emptyBtnText: { color: Colors.black, fontWeight: '700', fontSize: 14 },
});
