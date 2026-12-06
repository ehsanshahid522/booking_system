import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, FlatList, TextInput, Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { Colors, Spacing, Radius } from '@/constants/Colors';
import { barberService, bookingService, catalogService } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import StatusBadge from '@/components/StatusBadge';
import { AnimatedCounter, AnimatedEntrance } from '@/components/ui/AnimatedContainer';
import { AnimatedPulseDot, LuxuryOrbBackdrop } from '@/components/ui/LuxuryGraphics';
import { AnimatedRadialGauge } from '@/components/charts/AnimatedRadialGauge';
import { SegmentedDistributionBar } from '@/components/charts/SegmentedDistributionBar';

interface ServiceOption { _id: string; name: string; price: number; duration: number; icon: string; category: string; }
interface BarberService { service: ServiceOption; customPrice: number; isActive: boolean; _id: string; }
interface Booking { _id: string; customer: { name: string; phone?: string }; service: { name: string }; date: string; startTime: string; status: string; amount: number; }

export default function BarberDashboard() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [myServices, setMyServices] = useState<BarberService[]>([]);
  const [globalServices, setGlobalServices] = useState<ServiceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceOption | null>(null);
  const [customPrice, setCustomPrice] = useState('');
  const [savingService, setSavingService] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const fetchData = useCallback(async (force = false) => {
    try {
      const [allBookings, barberData, gs] = await Promise.all([
        bookingService.getMyBookings(force),
        barberService.getPrimary(force),
        catalogService.getActiveServices(),
      ]);

      setBookings(Array.isArray(allBookings) ? allBookings : []);
      if (barberData?.services) setMyServices(barberData.services);
      setGlobalServices(Array.isArray(gs) ? gs : []);
    } catch (e: any) {
      console.error('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(false); }, [fetchData]);

  const todayBookings = useMemo(
    () => bookings.filter(b => b.date && b.date.startsWith(today)),
    [bookings, today]
  );
  const pending = useMemo(
    () => bookings.filter(b => b.status === 'pending'),
    [bookings]
  );
  const completed = useMemo(
    () => todayBookings.filter(b => b.status === 'completed'),
    [todayBookings]
  );
  const upcomingToday = useMemo(
    () => todayBookings.filter(b => b.status === 'confirmed').length,
    [todayBookings]
  );
  const earnedToday = useMemo(
    () => completed.reduce((s, b) => s + (b.amount || 0), 0),
    [completed]
  );
  const todayCompletionPct = useMemo(
    () => FormatUtils.percentage(completed.length, todayBookings.length),
    [completed.length, todayBookings.length]
  );

  const handleStatusToggle = async (newStatus: 'available' | 'busy' | 'off_duty') => {
    try {
      setUpdatingStatus(true);
      await barberService.updateStatus(newStatus);
      if (refreshUser) await refreshUser();
      fetchData(true);
      Alert.alert('Status Updated', `Salon is now ${newStatus.replace('_', ' ').toUpperCase()}`);
    } catch {
      Alert.alert('Error', 'Could not update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAccept = async (id: string) => {
    try {
      await bookingService.updateStatus(id, 'confirmed');
      Alert.alert('Accepted', 'Booking confirmed!');
      fetchData(true);
    } catch { Alert.alert('Error', 'Could not accept booking'); }
  };

  const handleReject = async (id: string) => {
    Alert.alert('Decline Booking', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: async () => {
        try {
          await bookingService.updateStatus(id, 'cancelled');
          fetchData(true);
        } catch { Alert.alert('Error', 'Could not decline booking'); }
      }},
    ]);
  };

  const handleAddService = async () => {
    if (!selectedService || !customPrice) {
      Alert.alert('Error', 'Please select a service and enter a price in £.');
      return;
    }
    setSavingService(true);
    try {
      await barberService.updateServicePricing({
        serviceId: selectedService._id,
        customPrice: parseFloat(customPrice),
      });

      const newServiceEntry = {
        _id: Math.random().toString(),
        service: selectedService,
        customPrice: parseFloat(customPrice),
        isActive: true
      };
      
      setMyServices(prev => [...prev, newServiceEntry]);
      
      Alert.alert('Success', `${selectedService.name} added at £${customPrice}!`);
      setShowAddService(false);
      setSelectedService(null);
      setCustomPrice('');
      fetchData(true);
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to add service');
    } finally {
      setSavingService(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={Colors.gold} size="large" />
      </View>
    );
  }

  const shopName = user?.shopName || 'Ehsan Salon';
  const shopStatus = user?.status || 'available';
  const statusColor = shopStatus === 'available' ? Colors.success : shopStatus === 'busy' ? Colors.warning : Colors.error;

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(true); }} tintColor={Colors.gold} />}
    >
      {/* Luxury Salon Header */}
      <LinearGradient
        colors={[Colors.goldDark + '38', Colors.card, Colors.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerBanner}
      >
        <LuxuryOrbBackdrop />
        <View style={styles.header}>
          <View>
            <View style={styles.adminPill}>
              <MaterialCommunityIcons name="crown" size={12} color={Colors.goldLight} />
              <Text style={styles.greeting}>SALON COMMAND CENTER</Text>
            </View>
            <Text style={styles.name}>{shopName}</Text>
            <Text style={styles.shopName}>📍 142 Oxford Street, London W1D 1LU, UK</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Live Salon Status Toggle Box */}
      <View style={styles.statusToggleCard}>
        <View style={styles.statusHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AnimatedPulseDot color={statusColor} size={8} />
            <Text style={styles.statusTitle}>Salon Status</Text>
          </View>
          <StatusBadge status={shopStatus} />
        </View>
        <Text style={styles.statusSub}>Toggle your salon availability for client bookings:</Text>
        <View style={styles.statusBtnGroup}>
          {(['available', 'busy', 'off_duty'] as const).map(st => (
            <TouchableOpacity
              key={st}
              style={[styles.statusBtn, shopStatus === st && styles.statusBtnActive]}
              onPress={() => handleStatusToggle(st)}
              disabled={updatingStatus}
            >
              <Text style={[styles.statusBtnText, shopStatus === st && styles.statusBtnTextActive]}>
                {st === 'available' ? '● Open' : st === 'busy' ? '● Busy' : '● Closed'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Animated KPI Cards in £ GBP */}
      <AnimatedEntrance delay={60}>
        <View style={styles.kpiRow}>
          {[
            { label: 'Today Done', value: completed.length, prefix: '', icon: '✅', color: Colors.success },
            { label: 'Upcoming', value: upcomingToday, prefix: '', icon: '⏳', color: Colors.info },
            { label: 'Requests', value: pending.length, prefix: '', icon: '📩', color: Colors.warning },
            { label: 'Earned Today', value: earnedToday, prefix: '£', icon: '💰', color: Colors.gold },
          ].map(kpi => (
            <View key={kpi.label} style={styles.kpiCard}>
              <Text style={styles.kpiIcon}>{kpi.icon}</Text>
              <AnimatedCounter value={kpi.value} prefix={kpi.prefix} style={[styles.kpiValue, { color: kpi.color }]} />
              <Text style={styles.kpiLabel}>{kpi.label}</Text>
            </View>
          ))}
        </View>
      </AnimatedEntrance>

      {/* Graphical Today Snapshot: Radial Gauge + Pipeline Split */}
      <AnimatedEntrance delay={110}>
        <View style={styles.visualPanel}>
          <AnimatedRadialGauge
            percentage={todayCompletionPct}
            size={98}
            strokeWidth={9}
            color={Colors.goldLight}
            label="Today Completion"
            subLabel={`${completed.length} of ${todayBookings.length} slots`}
          />
          <View style={styles.visualPanelRight}>
            <SegmentedDistributionBar
              title="Live Queue Mix"
              segments={[
                { label: 'Done', value: completed.length, color: Colors.success },
                { label: 'Confirmed', value: upcomingToday, color: Colors.info },
                { label: 'Pending', value: pending.length, color: Colors.warning }
              ]}
            />
          </View>
        </View>
      </AnimatedEntrance>

      {/* Salon Services */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Services & Pricing (£ GBP)</Text>
        <TouchableOpacity onPress={() => setShowAddService(true)}>
          <Text style={styles.addBtn}>+ Add Service</Text>
        </TouchableOpacity>
      </View>

      {myServices.length === 0 ? (
        <TouchableOpacity style={styles.emptyServiceCard} onPress={() => setShowAddService(true)}>
          <Text style={styles.emptyIcon}>✂️</Text>
          <Text style={styles.emptyTitle}>No custom services set</Text>
          <Text style={styles.emptySubtitle}>Tap to add services and set custom UK £ prices</Text>
        </TouchableOpacity>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.lg, gap: Spacing.sm }}>
          {myServices.filter(s => s.isActive).map(s => (
            <View key={s._id} style={styles.serviceChip}>
              <Text style={styles.serviceChipIcon}>{s.service?.icon || '✂️'}</Text>
              <Text style={styles.serviceChipName}>{s.service?.name}</Text>
              <Text style={styles.serviceChipPrice}>£{s.customPrice?.toLocaleString()}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Pending Booking Requests */}
      <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
        <Text style={styles.sectionTitle}>Pending Requests</Text>
        <TouchableOpacity onPress={() => router.push('/(barber)/requests' as any)}>
          <Text style={styles.seeAll}>See All ({pending.length})</Text>
        </TouchableOpacity>
      </View>

      {pending.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No pending requests 🎉</Text>
        </View>
      ) : (
        pending.slice(0, 3).map(req => (
          <View key={req._id} style={styles.requestCard}>
            <View style={styles.requestInfo}>
              <Text style={styles.reqCustomer}>{req.customer?.name || 'Customer'}</Text>
              <Text style={styles.reqService}>{req.service?.name || 'Service'}</Text>
              <Text style={styles.reqDate}>📅 {req.date ? req.date.split('T')[0] : 'Today'} · {req.startTime || 'Slot'}</Text>
            </View>
            <View style={styles.reqRight}>
              <Text style={styles.reqAmount}>£{req.amount || 25}</Text>
              <View style={styles.reqButtons}>
                <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(req._id)}>
                  <Text style={styles.acceptText}>✓ Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(req._id)}>
                  <Text style={styles.rejectText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))
      )}

      {/* Today's Schedule */}
      <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
        <Text style={styles.sectionTitle}>Today&apos;s Appointments</Text>
        <TouchableOpacity onPress={() => router.push('/(barber)/schedule' as any)}>
          <Text style={styles.seeAll}>View Timeline</Text>
        </TouchableOpacity>
      </View>

      {todayBookings.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No appointments scheduled for today</Text>
        </View>
      ) : (
        todayBookings.slice(0, 4).map(appt => (
          <View key={appt._id} style={styles.scheduleRow}>
            <View style={styles.timeBox}>
              <Text style={styles.timeText}>{appt.startTime}</Text>
            </View>
            <View style={styles.scheduleLine} />
            <View style={styles.scheduleCard}>
              <View style={styles.scheduleInfo}>
                <Text style={styles.customerName}>{appt.customer?.name || 'Client'}</Text>
                <Text style={styles.serviceName}>{appt.service?.name || 'Cut & Style'}</Text>
              </View>
              <Text style={[styles.scheduleAmount, { color: appt.status === 'completed' ? Colors.success : Colors.gold }]}>
                £{appt.amount}
              </Text>
            </View>
          </View>
        ))
      )}

      <View style={{ height: 32 }} />

      {/* Add Service Modal */}
      <Modal visible={showAddService} animationType="slide" transparent onRequestClose={() => setShowAddService(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Service to Menu</Text>
              <TouchableOpacity onPress={() => setShowAddService(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedService ? (
              <View style={styles.selectedServiceCard}>
                <Text style={styles.selectedServiceIcon}>{selectedService.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.selectedServiceName}>{selectedService.name}</Text>
                  <Text style={styles.selectedServiceMeta}>Standard price: £{selectedService.price} · {selectedService.duration} min</Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedService(null)}>
                  <Text style={{ color: Colors.textMuted }}>✕</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={globalServices}
                keyExtractor={item => item._id}
                style={{ maxHeight: 220 }}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.serviceOption} onPress={() => setSelectedService(item)}>
                    <Text style={styles.serviceOptionIcon}>{item.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.serviceOptionName}>{item.name}</Text>
                      <Text style={styles.serviceOptionMeta}>{item.category} · {item.duration} min</Text>
                    </View>
                    <Text style={styles.serviceOptionPrice}>£{item.price}</Text>
                  </TouchableOpacity>
                )}
              />
            )}

            {selectedService && (
              <>
                <Text style={styles.priceLabel}>Your Salon Price (£ GBP)</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="e.g. 25"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  value={customPrice}
                  onChangeText={setCustomPrice}
                />
                <TouchableOpacity style={styles.saveBtn} onPress={handleAddService} disabled={savingService}>
                  {savingService ? <ActivityIndicator color={Colors.background} /> : <Text style={styles.saveBtnText}>Save Service to Menu</Text>}
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerBanner: { paddingTop: 48, paddingBottom: Spacing.sm, marginBottom: Spacing.sm, overflow: 'hidden' },
  header: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  adminPill: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  greeting: { color: Colors.goldLight, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  name: { color: Colors.text, fontSize: 24, fontWeight: '800', marginTop: 2 },
  shopName: { color: Colors.gold, fontSize: 13, marginTop: 4 },

  statusToggleCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.lg, gap: 6 },
  statusHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  statusSub: { color: Colors.textSecondary, fontSize: 12 },
  statusBtnGroup: { flexDirection: 'row', gap: Spacing.xs, marginTop: 6 },
  statusBtn: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.sm, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  statusBtnActive: { backgroundColor: Colors.gold + '22', borderColor: Colors.gold },
  statusBtnText: { color: Colors.textMuted, fontSize: 12, fontWeight: '700' },
  statusBtnTextActive: { color: Colors.gold },

  kpiRow: { flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.sm, marginBottom: Spacing.md },
  visualPanel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.lg },
  visualPanelRight: { flex: 1 },
  kpiCard: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.sm, alignItems: 'center', gap: 3, borderWidth: 1, borderColor: Colors.border },
  kpiIcon: { fontSize: 18 },
  kpiValue: { fontSize: 13, fontWeight: '800' },
  kpiLabel: { color: Colors.textMuted, fontSize: 9, textAlign: 'center' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm },
  sectionTitle: { color: Colors.text, fontSize: 17, fontWeight: '800' },
  seeAll: { color: Colors.gold, fontSize: 13, fontWeight: '600' },
  addBtn: { color: Colors.gold, fontSize: 13, fontWeight: '700', borderWidth: 1, borderColor: Colors.gold, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  emptyServiceCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.card, borderRadius: Radius.md, padding: 28, alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', gap: 8 },
  emptyIcon: { fontSize: 32 },
  emptyTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  emptySubtitle: { color: Colors.textMuted, fontSize: 13, textAlign: 'center' },
  serviceChip: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', minWidth: 100, gap: 4, marginBottom: 4 },
  serviceChipIcon: { fontSize: 24 },
  serviceChipName: { color: Colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  serviceChipPrice: { color: Colors.gold, fontSize: 13, fontWeight: '800' },
  emptyState: { marginHorizontal: Spacing.lg, padding: Spacing.lg, alignItems: 'center' },
  emptyStateText: { color: Colors.textMuted, fontSize: 14 },

  requestCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.md, marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  requestInfo: { flex: 1, gap: 2 },
  reqCustomer: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  reqService: { color: Colors.textSecondary, fontSize: 13 },
  reqDate: { color: Colors.textMuted, fontSize: 12 },
  reqRight: { alignItems: 'flex-end', gap: 6 },
  reqAmount: { color: Colors.gold, fontSize: 15, fontWeight: '800' },
  reqButtons: { flexDirection: 'row', gap: 6 },
  acceptBtn: { backgroundColor: Colors.success + '22', borderRadius: Radius.full, paddingVertical: 5, paddingHorizontal: 12, borderWidth: 1, borderColor: Colors.success },
  acceptText: { color: Colors.success, fontWeight: '800', fontSize: 12 },
  rejectBtn: { backgroundColor: Colors.error + '22', borderRadius: Radius.full, paddingVertical: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: Colors.error },
  rejectText: { color: Colors.error, fontWeight: '800', fontSize: 12 },

  scheduleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm },
  timeBox: { width: 65, alignItems: 'flex-end', marginRight: 8 },
  timeText: { color: Colors.gold, fontSize: 12, fontWeight: '700' },
  scheduleLine: { width: 2, height: 40, backgroundColor: Colors.gold + '44', marginRight: 8 },
  scheduleCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.card, borderRadius: Radius.sm, padding: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  scheduleInfo: { flex: 1 },
  customerName: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  serviceName: { color: Colors.textSecondary, fontSize: 12 },
  scheduleAmount: { fontWeight: '800', fontSize: 13 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: Spacing.lg, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  modalTitle: { color: Colors.text, fontSize: 20, fontWeight: '800' },
  modalClose: { color: Colors.textMuted, fontSize: 20 },
  serviceOption: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  serviceOptionIcon: { fontSize: 24, width: 36, textAlign: 'center' },
  serviceOptionName: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  serviceOptionMeta: { color: Colors.textMuted, fontSize: 12 },
  serviceOptionPrice: { color: Colors.gold, fontWeight: '800' },
  selectedServiceCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.card, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.gold + '66', marginBottom: Spacing.md },
  selectedServiceIcon: { fontSize: 28 },
  selectedServiceName: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  selectedServiceMeta: { color: Colors.textMuted, fontSize: 12 },
  priceLabel: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 4 },
  priceInput: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, padding: 14, color: Colors.text, fontSize: 16, marginBottom: Spacing.md },
  saveBtn: { backgroundColor: Colors.gold, borderRadius: 12, padding: 16, alignItems: 'center' },
  saveBtnText: { color: Colors.background, fontWeight: '800', fontSize: 16 },
});
