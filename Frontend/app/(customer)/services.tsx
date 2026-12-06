import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { catalogService } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import { AnimatedEntrance, AnimatedPressable } from '@/components/ui/AnimatedContainer';
import { CategoryIconBadge } from '@/components/ui/LuxuryGraphics';

const CATEGORIES = ['All', 'Hair', 'Beard', 'Skin', 'Wellness', 'Combo'];

export default function ServicesScreen() {
  const router = useRouter();
  const [cat, setCat] = useState('All');
  const [selected, setSelected] = useState('');
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchServices() {
      try {
        const data = await catalogService.getActiveServices();
        setServices(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Failed to fetch services', error);
      } finally {
        setLoading(false);
      }
    }
    fetchServices();
  }, []);

  const safeServices = Array.isArray(services) ? services : [];
  const filtered = cat === 'All' ? safeServices : safeServices.filter(s => s && s.category === cat);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.gold} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.title}>Treatment Menu</Text>
          <Text style={styles.subtitle}>{safeServices.length} curated grooming services</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catScroll}
        contentContainerStyle={{ paddingHorizontal: Spacing.lg, gap: 8, paddingVertical: 6 }}
      >
        {CATEGORIES.map(c => (
          <TouchableOpacity key={c} style={[styles.chip, cat === c && styles.chipActive]} onPress={() => setCat(c)}>
            <Text style={[styles.chipText, cat === c && styles.chipTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <Text style={{ color: Colors.textMuted, textAlign: 'center', marginTop: 40 }}>No services found</Text>
        ) : (
          <View style={styles.grid}>
            {filtered.map((svc, idx) => {
              const isSelected = selected === svc._id;
              return (
                <AnimatedEntrance key={svc._id} delay={Math.min(idx * 40, 220)} style={styles.cardWrap}>
                  <AnimatedPressable
                    style={[styles.card, isSelected && styles.cardSelected]}
                    onPress={() => setSelected(isSelected ? '' : svc._id)}
                  >
                    <View style={styles.cardTopRow}>
                      <CategoryIconBadge category={svc.category} size={42} />
                      <View style={styles.priceBadge}>
                        <Text style={styles.priceText}>{FormatUtils.currencyGBP(svc.price || 0)}</Text>
                      </View>
                    </View>
                    <Text style={styles.svcName} numberOfLines={2}>{svc.name || 'Service'}</Text>
                    <Text style={styles.svcDesc} numberOfLines={2}>
                      {svc.description || 'Luxury grooming session'}
                    </Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={12} color={Colors.gold} />
                      <Text style={styles.metaText}>{svc.duration || 30} min</Text>
                      {isSelected && (
                        <View style={styles.selectedTag}>
                          <Ionicons name="checkmark-circle" size={14} color={Colors.goldLight} />
                        </View>
                      )}
                    </View>
                  </AnimatedPressable>
                </AnimatedEntrance>
              );
            })}
          </View>
        )}
      </ScrollView>

      {selected ? (
        <View style={styles.bottomDock}>
          <AnimatedPressable
            onPress={() => router.push({ pathname: '/(customer)/booking' as any, params: { serviceId: selected } })}
          >
            <LinearGradient
              colors={[Colors.goldLight, Colors.goldDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.bookBtn}
            >
              <Text style={styles.bookBtnText}>Book Selected Treatment →</Text>
            </LinearGradient>
          </AnimatedPressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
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
  title: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  subtitle: { color: Colors.textSecondary, fontSize: 11, marginTop: 2 },
  catScroll: { maxHeight: 48, marginBottom: Spacing.xs },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border
  },
  chipActive: { backgroundColor: Colors.gold, borderColor: Colors.gold },
  chipText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: Colors.black, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cardWrap: { width: '48.5%', marginBottom: Spacing.sm },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 6
  },
  cardSelected: {
    borderColor: Colors.gold,
    backgroundColor: Colors.gold + '12'
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  priceBadge: {
    backgroundColor: Colors.gold + '1F',
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full
  },
  priceText: { color: Colors.goldLight, fontSize: 13, fontWeight: '900' },
  svcName: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  svcDesc: { color: Colors.textSecondary, fontSize: 11, lineHeight: 15, minHeight: 30 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  metaText: { color: Colors.textMuted, fontSize: 11, flex: 1 },
  selectedTag: { alignItems: 'flex-end' },
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
    paddingBottom: 28,
    backgroundColor: Colors.surface + 'F2',
    borderTopWidth: 1,
    borderTopColor: Colors.border
  },
  bookBtn: { borderRadius: Radius.full, paddingVertical: 15, alignItems: 'center' },
  bookBtnText: { color: Colors.black, fontWeight: '900', fontSize: 15 }
});
