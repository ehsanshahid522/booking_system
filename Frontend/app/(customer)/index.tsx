import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { barberService, catalogService } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import StatusBadge from '@/components/StatusBadge';
import { AnimatedCounter, AnimatedEntrance, AnimatedPressable } from '@/components/ui/AnimatedContainer';
import { AnimatedPulseDot, CategoryIconBadge, LuxuryOrbBackdrop } from '@/components/ui/LuxuryGraphics';

const { width } = Dimensions.get('window');
const CATEGORIES = ['All', 'Hair', 'Beard', 'Wellness', 'Combo'];

export default function CustomerHome() {
  const router = useRouter();
  const [selectedCat, setSelectedCat] = useState('All');
  const [primaryBarber, setPrimaryBarber] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [sData, bData] = await Promise.all([
        catalogService.getActiveServices(),
        barberService.getPrimary()
      ]);

      setServices(Array.isArray(sData) ? sData : []);
      setPrimaryBarber(bData || null);
    } catch (e) {
      console.error('Failed to fetch home data:', e);
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const safeServices = useMemo(() => (Array.isArray(services) ? services : []), [services]);

  const filteredServices = useMemo(
    () => (selectedCat === 'All' ? safeServices : safeServices.filter(s => s && s.category === selectedCat)),
    [safeServices, selectedCat]
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.gold} />
      </View>
    );
  }

  const shopName = primaryBarber?.shopName || 'Ehsan Salon';
  const shopLocation = primaryBarber?.shopLocation || '142 Oxford Street, London, W1D 1LU, UK';
  const shopRating = primaryBarber?.rating || 4.9;
  const shopReviews = primaryBarber?.reviewCount || 148;
  const shopStatus = primaryBarber?.status || 'available';
  const statusColor = shopStatus === 'available' ? Colors.success : shopStatus === 'busy' ? Colors.warning : Colors.error;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome to</Text>
          <Text style={styles.name}>{shopName}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/(customer)/notifications' as any)}>
            <Ionicons name="notifications-outline" size={20} color={Colors.goldLight} />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Luxury Hero Salon Showcase Banner */}
      <AnimatedEntrance delay={40}>
        <LinearGradient
          colors={[Colors.goldDark + '48', Colors.card, '#141414']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <LuxuryOrbBackdrop />
          <View style={styles.heroHeaderRow}>
            <View style={styles.salonBadgeContainer}>
              <MaterialCommunityIcons name="crown" size={12} color={Colors.goldLight} />
              <Text style={styles.salonBadgeText}>PREMIER UK SALON</Text>
            </View>
            <View style={styles.liveBadgeRow}>
              <AnimatedPulseDot color={statusColor} size={8} />
              <StatusBadge status={shopStatus} />
            </View>
          </View>

          <Text style={styles.heroTitle}>{shopName}</Text>
          <View style={styles.heroMetaLine}>
            <Ionicons name="location-outline" size={14} color={Colors.gold} />
            <Text style={styles.heroLoc}>{shopLocation}</Text>
          </View>
          <View style={styles.heroMetaLine}>
            <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.heroHours}>Open Today: {primaryBarber?.workingHours || '09:00 AM - 08:00 PM'}</Text>
          </View>

          {/* Graphical Highlights Strip inside Hero */}
          <View style={styles.heroStatsStrip}>
            <View style={styles.heroStatBox}>
              <AnimatedCounter value={shopRating} decimals={1} suffix=" ★" style={styles.heroStatVal} />
              <Text style={styles.heroStatLbl}>Rating</Text>
            </View>
            <View style={styles.heroStatDiv} />
            <View style={styles.heroStatBox}>
              <AnimatedCounter value={shopReviews} style={styles.heroStatVal} />
              <Text style={styles.heroStatLbl}>Reviews</Text>
            </View>
            <View style={styles.heroStatDiv} />
            <View style={styles.heroStatBox}>
              <AnimatedCounter value={safeServices.length} style={styles.heroStatVal} />
              <Text style={styles.heroStatLbl}>Treatments</Text>
            </View>
          </View>

          {/* Quick Action Buttons */}
          <View style={styles.heroActionsRow}>
            <AnimatedPressable
              style={styles.heroBookBtnWrap}
              onPress={() => router.push({ pathname: '/(customer)/booking' as any, params: { barberId: primaryBarber?._id } })}
            >
              <LinearGradient
                colors={[Colors.goldLight, Colors.goldDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.heroBookBtn}
              >
                <MaterialCommunityIcons name="calendar-check" size={17} color={Colors.black} />
                <Text style={styles.heroBookText}>Book Appointment</Text>
              </LinearGradient>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.heroCallBtn}
              onPress={() => Linking.openURL('tel:+447700900077')}
            >
              <Ionicons name="call-outline" size={16} color={Colors.goldLight} />
              <Text style={styles.heroCallText}>Call</Text>
            </AnimatedPressable>
          </View>
        </LinearGradient>
      </AnimatedEntrance>

      {/* Special Offer Banner */}
      <AnimatedEntrance delay={100}>
        <LinearGradient
          colors={[Colors.goldDark + '36', Colors.card]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.promoBanner}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.promoTitle}>VIP Luxury Grooming Package</Text>
            <Text style={styles.promoSub}>Precision Fade, Hot Towel Shave & Facial Care</Text>
            <TouchableOpacity
              style={styles.promoBtn}
              onPress={() => router.push('/(customer)/services' as any)}
            >
              <Text style={styles.promoBtnText}>Explore Menu →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.promoIconCircle}>
            <MaterialCommunityIcons name="razor-double-edge" size={30} color={Colors.goldLight} />
          </View>
        </LinearGradient>
      </AnimatedEntrance>

      {/* Services Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Salon Services & Menu</Text>
        <TouchableOpacity onPress={() => router.push('/(customer)/services' as any)}>
          <Text style={styles.seeAll}>View All</Text>
        </TouchableOpacity>
      </View>

      {/* Category Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={{ paddingHorizontal: Spacing.lg, gap: 8 }}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.catChip, selectedCat === cat && styles.catChipActive]}
            onPress={() => setSelectedCat(cat)}
          >
            <Text style={[styles.catText, selectedCat === cat && styles.catTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Services List Grid */}
      <View style={styles.servicesGrid}>
        {filteredServices.length === 0 ? (
          <Text style={{ color: Colors.textMuted, paddingHorizontal: Spacing.lg }}>No services found in this category.</Text>
        ) : (
          filteredServices.map((svc, idx) => (
            <AnimatedEntrance key={svc._id} delay={Math.min(idx * 40, 200)}>
              <View style={styles.serviceItemCard}>
                <View style={styles.svcLeft}>
                  <CategoryIconBadge category={svc.category} size={46} />
                  <View style={styles.svcTextDetails}>
                    <Text style={styles.svcItemTitle}>{svc.name}</Text>
                    <Text style={styles.svcItemSub} numberOfLines={2}>
                      {svc.description || 'Professional styling service'}
                    </Text>
                    <View style={styles.durPill}>
                      <Ionicons name="time-outline" size={11} color={Colors.gold} />
                      <Text style={styles.svcDuration}>{svc.duration} min · {svc.category}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.svcRight}>
                  <Text style={styles.svcPriceTag}>{FormatUtils.currencyGBP(svc.price)}</Text>
                  <AnimatedPressable
                    style={styles.bookSmallBtn}
                    onPress={() => router.push({ pathname: '/(customer)/booking' as any, params: { serviceId: svc._id, barberId: primaryBarber?._id } })}
                  >
                    <Text style={styles.bookSmallText}>Book</Text>
                  </AnimatedPressable>
                </View>
              </View>
            </AnimatedEntrance>
          ))
        )}
      </View>

      {/* Why Choose Ehsan Salon */}
      <View style={styles.whySection}>
        <Text style={styles.whyTitle}>Why Choose {shopName}?</Text>
        <View style={styles.whyGrid}>
          {[
            { icon: 'content-cut' as const, title: 'Master Barbers', sub: 'Certified UK & International stylists' },
            { icon: 'coffee-outline' as const, title: 'VIP Lounge', sub: 'Complimentary espresso & refreshments' },
            { icon: 'fire' as const, title: 'Hot Towel Shave', sub: 'Luxury straight razor & aromatherapy' },
            { icon: 'star-circle-outline' as const, title: 'Top Rated', sub: 'Verified luxury grooming standards' }
          ].map((item, idx) => (
            <AnimatedEntrance key={item.title} delay={60 + idx * 45} style={styles.whyCard}>
              <View style={styles.whyIconBox}>
                <MaterialCommunityIcons name={item.icon} size={20} color={Colors.goldLight} />
              </View>
              <Text style={styles.whyCardTitle}>{item.title}</Text>
              <Text style={styles.whyCardSub}>{item.sub}</Text>
            </AnimatedEntrance>
          ))}
        </View>
      </View>

      {/* Quick Direct Book Banner */}
      <AnimatedPressable
        style={styles.quickBookBanner}
        onPress={() => router.push({ pathname: '/(customer)/booking' as any, params: { barberId: primaryBarber?._id } })}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.quickBookTitle}>Reserve Your Chair in 30s</Text>
          <Text style={styles.quickBookSub}>Live slot availability & instant confirmation</Text>
        </View>
        <View style={styles.quickBookCircle}>
          <Ionicons name="arrow-forward" size={18} color={Colors.black} />
        </View>
      </AnimatedPressable>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.lg,
    paddingTop: 56,
    paddingBottom: Spacing.md
  },
  greeting: { color: Colors.textSecondary, fontSize: 13 },
  name: { color: Colors.text, fontSize: 24, fontWeight: '800', marginTop: 2 },
  headerRight: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative'
  },
  notifDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gold,
    borderWidth: 1.5,
    borderColor: Colors.background
  },
  heroCard: {
    marginHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gold + '55',
    marginBottom: Spacing.lg,
    gap: 8,
    overflow: 'hidden'
  },
  heroHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  salonBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.gold + '22',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.gold + '55'
  },
  salonBadgeText: { color: Colors.goldLight, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  liveBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroTitle: { color: Colors.text, fontSize: 25, fontWeight: '900' },
  heroMetaLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroLoc: { color: Colors.textSecondary, fontSize: 13, flex: 1 },
  heroHours: { color: Colors.textMuted, fontSize: 12 },
  heroStatsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.surface + 'CC',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    marginTop: 6
  },
  heroStatBox: { alignItems: 'center' },
  heroStatVal: { color: Colors.goldLight, fontSize: 16, fontWeight: '900' },
  heroStatLbl: { color: Colors.textMuted, fontSize: 10, marginTop: 2 },
  heroStatDiv: { width: 1, height: 24, backgroundColor: Colors.border },
  heroActionsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  heroBookBtnWrap: { flex: 1 },
  heroBookBtn: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: Radius.full,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroBookText: { color: Colors.black, fontWeight: '800', fontSize: 14 },
  heroCallBtn: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    borderRadius: Radius.full,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroCallText: { color: Colors.text, fontWeight: '700', fontSize: 14 },
  promoBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: Radius.md,
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    marginBottom: Spacing.lg,
    gap: Spacing.md
  },
  promoTitle: { color: Colors.goldLight, fontSize: 16, fontWeight: '800' },
  promoSub: { color: Colors.textSecondary, fontSize: 12, marginTop: 2, marginBottom: Spacing.sm },
  promoBtn: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.full,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignSelf: 'flex-start'
  },
  promoBtnText: { color: Colors.black, fontSize: 12, fontWeight: '700' },
  promoIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.gold + '1F',
    borderWidth: 1,
    borderColor: Colors.gold + '55',
    alignItems: 'center',
    justifyContent: 'center'
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm
  },
  sectionTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  seeAll: { color: Colors.gold, fontSize: 13, fontWeight: '600' },
  catScroll: { marginBottom: Spacing.md },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border
  },
  catChipActive: { backgroundColor: Colors.gold, borderColor: Colors.gold },
  catText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  catTextActive: { color: Colors.black, fontWeight: '800' },
  servicesGrid: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, marginBottom: Spacing.xl },
  serviceItemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border
  },
  svcLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  svcTextDetails: { flex: 1 },
  svcItemTitle: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  svcItemSub: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  durPill: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  svcDuration: { color: Colors.textMuted, fontSize: 11 },
  svcRight: { alignItems: 'flex-end', gap: 6, marginLeft: 8 },
  svcPriceTag: { color: Colors.goldLight, fontSize: 16, fontWeight: '900' },
  bookSmallBtn: {
    backgroundColor: Colors.gold + '22',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: Radius.full,
    paddingVertical: 5,
    paddingHorizontal: 14
  },
  bookSmallText: { color: Colors.gold, fontSize: 12, fontWeight: '800' },
  whySection: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.xl },
  whyTitle: { color: Colors.text, fontSize: 18, fontWeight: '800', marginBottom: Spacing.md },
  whyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  whyCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5
  },
  whyIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.gold + '1F',
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },
  whyCardTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  whyCardSub: { color: Colors.textMuted, fontSize: 11, lineHeight: 15 },
  quickBookBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gold + '66',
    gap: Spacing.sm
  },
  quickBookTitle: { color: Colors.goldLight, fontSize: 16, fontWeight: '800' },
  quickBookSub: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  quickBookCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
