import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { barberService, ReviewItem, reviewService, ReviewStats } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import Avatar from '@/components/Avatar';
import StarRating from '@/components/StarRating';
import StatusBadge from '@/components/StatusBadge';
import { AnimatedCounter, AnimatedEntrance, AnimatedPressable } from '@/components/ui/AnimatedContainer';
import { AnimatedProgressBar } from '@/components/charts/AnimatedProgressBar';

export default function BarberDetailScreen() {
  const router = useRouter();
  const { barberId } = useLocalSearchParams<{ barberId: string }>();
  const [activeTab, setActiveTab] = useState<'info' | 'reviews'>('info');
  const [barber, setBarber] = useState<any>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats>({
    totalReviews: 0,
    avgRating: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });
  const [loading, setLoading] = useState(true);

  const fetchBarberAndReviews = useCallback(async () => {
    try {
      const barberData = barberId
        ? await barberService.getById(barberId)
        : await barberService.getPrimary();
      setBarber(barberData);

      if (barberData?._id) {
        const revData = await reviewService.getBarberReviews(barberData._id);
        setReviews(revData.reviews);
        setReviewStats(revData.stats);
      }
    } catch (error: any) {
      console.error('Failed to fetch barber details', error);
      Alert.alert('Error', error.response?.data?.message || 'Could not fetch salon details');
    } finally {
      setLoading(false);
    }
  }, [barberId]);

  useEffect(() => {
    fetchBarberAndReviews();
  }, [fetchBarberAndReviews]);

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.gold} />
      </View>
    );
  }

  if (!barber) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={{ color: Colors.textMuted }}>Salon profile not found.</Text>
        <TouchableOpacity style={{ marginTop: 20 }} onPress={() => router.back()}>
          <Text style={{ color: Colors.gold }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const barberServices = Array.isArray(barber.services) ? barber.services : [];
  const daysAvailable = Array.isArray(barber.daysAvailable) ? barber.daysAvailable : [];
  const shopName = barber.shopName || barber.name || 'Ehsan Salon';
  const location = barber.shopLocation || '142 Oxford Street, London, W1D 1LU, UK';
  const displayRating = reviewStats.totalReviews > 0 ? reviewStats.avgRating : (barber.rating || 4.9);
  const displayReviewCount = reviewStats.totalReviews > 0 ? reviewStats.totalReviews : (barber.reviewCount || 0);

  return (
    <View style={styles.container}>
      {/* Fixed Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Salon Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <AnimatedEntrance delay={30}>
          <View style={styles.profileHeader}>
            <Avatar initials={FormatUtils.initials(shopName)} color={Colors.gold} size={90} fontSize={32} />
            <Text style={styles.barberName}>{shopName}</Text>
            <Text style={styles.shopDetailName}>📍 {location}</Text>
            <Text style={styles.spec}>{barber.specialization || 'Master Barber & Luxury Grooming'}</Text>
            <StarRating rating={displayRating} reviewCount={displayReviewCount} size={15} />
            <View style={{ marginTop: Spacing.sm }}>
              <StatusBadge status={barber.status || 'available'} />
            </View>
          </View>
        </AnimatedEntrance>

        {/* Action Bar */}
        <AnimatedEntrance delay={80}>
          <View style={styles.contactRow}>
            <TouchableOpacity style={styles.contactBtn} onPress={() => Linking.openURL('tel:+447700900077')}>
              <Text style={styles.contactIcon}>📞</Text>
              <Text style={styles.contactText}>Call Salon</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.contactBtn} onPress={() => Linking.openURL('https://maps.google.com')}>
              <Text style={styles.contactIcon}>🗺️</Text>
              <Text style={styles.contactText}>Directions</Text>
            </TouchableOpacity>
          </View>
        </AnimatedEntrance>

        {/* Animated Stats Row */}
        <AnimatedEntrance delay={120}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <AnimatedCounter value={barber.experience || 9} suffix=" yrs" style={styles.statValue} />
              <Text style={styles.statLabel}>Experience</Text>
            </View>
            <View style={styles.statItem}>
              <AnimatedCounter value={displayRating} decimals={1} style={styles.statValue} />
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statItem}>
              <AnimatedCounter value={displayReviewCount} style={styles.statValue} />
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
          </View>
        </AnimatedEntrance>

        {/* Info Card */}
        <AnimatedEntrance delay={160}>
          <View style={styles.infoCard}>
            <Text style={styles.infoText}>
              📝 {barber.bio || 'Premier barbershop in central London offering traditional craftsmanship, modern fades, and luxury grooming experiences.'}
            </Text>
            <Text style={styles.infoText}>🕐 {barber.workingHours || '09:00 AM - 08:00 PM'}</Text>
            <Text style={styles.infoText}>☕ Break: {barber.breakTime || '01:00 PM - 02:00 PM'}</Text>
            <View style={styles.daysRow}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                <View key={day} style={[styles.dayChip, daysAvailable.includes(day) && styles.dayActive]}>
                  <Text style={[styles.dayText, daysAvailable.includes(day) && styles.dayActiveText]}>
                    {day.slice(0, 2)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </AnimatedEntrance>

        {/* Tabs */}
        <View style={styles.tabs}>
          {(['info', 'reviews'] as const).map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, activeTab === t && styles.tabActive]}
              onPress={() => setActiveTab(t)}
            >
              <Text style={[styles.tabText, activeTab === t && styles.tabTextActive]}>
                {t === 'info' ? `Services (${barberServices.length})` : `Client Reviews (${displayReviewCount})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'info' ? (
          <View style={styles.section}>
            {barberServices.length === 0 ? (
              <Text style={{ color: Colors.textMuted, textAlign: 'center' }}>No services listed.</Text>
            ) : (
              barberServices.map((s: any, idx: number) => (
                <AnimatedEntrance key={s._id || `${idx}`} delay={idx * 40}>
                  <View style={styles.serviceRow}>
                    <Text style={styles.serviceIcon}>{s.service?.icon || '✂️'}</Text>
                    <View style={styles.serviceInfo}>
                      <Text style={styles.serviceName}>{s.service?.name || 'Service'}</Text>
                      <Text style={styles.serviceDur}>{s.service?.duration || 30} min</Text>
                    </View>
                    <Text style={styles.servicePrice}>
                      {FormatUtils.currencyGBP(s.customPrice ?? s.service?.price ?? 25)}
                    </Text>
                  </View>
                </AnimatedEntrance>
              ))
            )}
          </View>
        ) : (
          <View style={styles.section}>
            {/* Graphical Rating Distribution Breakdown */}
            <AnimatedEntrance delay={40}>
              <View style={styles.breakdownCard}>
                <View style={styles.breakdownHeader}>
                  <Text style={styles.breakdownBig}>{displayRating.toFixed(1)}</Text>
                  <View>
                    <Text style={styles.reviewStars}>{'★'.repeat(Math.round(displayRating))}</Text>
                    <Text style={styles.breakdownSub}>Based on {displayReviewCount} verified reviews</Text>
                  </View>
                </View>
                {[5, 4, 3, 2, 1].map((star, idx) => {
                  const count = reviewStats.distribution[star] || 0;
                  const pct = FormatUtils.percentage(count, reviewStats.totalReviews);
                  return (
                    <AnimatedProgressBar
                      key={star}
                      label={`${star} ★`}
                      valueText={`${count} (${pct}%)`}
                      percentage={pct}
                      delay={idx * 60}
                      height={7}
                    />
                  );
                })}
              </View>
            </AnimatedEntrance>

            {reviews.length === 0 ? (
              <Text style={{ color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.md }}>
                No client reviews yet.
              </Text>
            ) : (
              reviews.map((r, idx) => (
                <AnimatedEntrance key={r._id || `${idx}`} delay={80 + idx * 45}>
                  <View style={styles.reviewCard}>
                    <View style={styles.reviewHeader}>
                      <Text style={styles.reviewName}>{r.customer?.name || 'Verified Client'}</Text>
                      <Text style={styles.reviewDate}>{FormatUtils.relativeTime(r.createdAt)}</Text>
                    </View>
                    <Text style={styles.reviewStars}>
                      {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                    </Text>
                    <Text style={styles.reviewComment}>{r.comment}</Text>
                  </View>
                </AnimatedEntrance>
              ))
            )}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Book Button */}
      <View style={styles.bookBar}>
        <View>
          <Text style={styles.bookPrice}>
            {FormatUtils.currencyGBP(barberServices[0]?.customPrice || 25)}+
          </Text>
          <Text style={styles.bookPriceLabel}>Starting price</Text>
        </View>
        <AnimatedPressable
          style={[styles.bookBtn, barber.status === 'off_duty' && styles.bookBtnDisabled]}
          onPress={() => router.push({ pathname: '/(customer)/booking' as any, params: { barberId: barber._id } })}
          disabled={barber.status === 'off_duty'}
        >
          <Text style={styles.bookBtnText}>
            {barber.status === 'off_duty' ? 'Salon Closed' : 'Book Appointment ✂️'}
          </Text>
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: 56,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center'
  },
  backText: { color: Colors.text, fontSize: 20 },
  topBarTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  profileHeader: { alignItems: 'center', paddingTop: Spacing.xl, paddingBottom: Spacing.sm, gap: Spacing.xs },
  barberName: { color: Colors.text, fontSize: 24, fontWeight: '800', marginTop: Spacing.sm },
  shopDetailName: { color: Colors.gold, fontSize: 14, fontWeight: '700', marginTop: 2 },
  spec: { color: Colors.textSecondary, fontSize: 13 },
  contactRow: { flexDirection: 'row', marginHorizontal: Spacing.lg, gap: Spacing.sm, marginVertical: Spacing.sm },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    borderRadius: Radius.full,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border
  },
  contactIcon: { fontSize: 14 },
  contactText: { color: Colors.text, fontWeight: '700', fontSize: 13 },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { color: Colors.gold, fontSize: 20, fontWeight: '800' },
  statLabel: { color: Colors.textSecondary, fontSize: 12 },
  infoCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    gap: Spacing.sm
  },
  infoText: { color: Colors.textSecondary, fontSize: 13, lineHeight: 20 },
  daysRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dayChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border
  },
  dayActive: { backgroundColor: Colors.gold + '22', borderColor: Colors.gold },
  dayText: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },
  dayActiveText: { color: Colors.gold },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.sm,
    padding: 4,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border
  },
  tab: { flex: 1, paddingVertical: 8, borderRadius: Radius.sm - 2, alignItems: 'center' },
  tabActive: { backgroundColor: Colors.gold },
  tabText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: Colors.black, fontWeight: '800' },
  section: { paddingHorizontal: Spacing.lg },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border
  },
  serviceIcon: { fontSize: 24 },
  serviceInfo: { flex: 1 },
  serviceName: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  serviceDur: { color: Colors.textSecondary, fontSize: 12 },
  servicePrice: { color: Colors.gold, fontWeight: '800', fontSize: 15 },
  breakdownCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md
  },
  breakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md
  },
  breakdownBig: { color: Colors.goldLight, fontSize: 34, fontWeight: '900' },
  breakdownSub: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  reviewCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewName: { color: Colors.text, fontWeight: '700', fontSize: 14 },
  reviewDate: { color: Colors.textMuted, fontSize: 12 },
  reviewStars: { color: Colors.gold, fontSize: 14 },
  reviewComment: { color: Colors.textSecondary, fontSize: 13, lineHeight: 20 },
  bookBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingBottom: 28
  },
  bookPrice: { color: Colors.gold, fontSize: 20, fontWeight: '800' },
  bookPriceLabel: { color: Colors.textMuted, fontSize: 12 },
  bookBtn: { backgroundColor: Colors.gold, borderRadius: Radius.full, paddingVertical: 13, paddingHorizontal: 24 },
  bookBtnDisabled: { backgroundColor: Colors.textMuted },
  bookBtnText: { color: Colors.black, fontWeight: '800', fontSize: 15 }
});
