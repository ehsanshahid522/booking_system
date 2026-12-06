import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { AdminDashboardData, adminService } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import { AnimatedEntrance } from '@/components/ui/AnimatedContainer';
import { LuxuryOrbBackdrop } from '@/components/ui/LuxuryGraphics';
import { AnimatedRadialGauge } from '@/components/charts/AnimatedRadialGauge';
import { SegmentedDistributionBar } from '@/components/charts/SegmentedDistributionBar';
import { StatMetricCard } from '@/components/charts/StatMetricCard';

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await adminService.getDashboard();
        setDashboard(data);
      } catch (error) {
        console.error('Admin dashboard error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.gold} />
      </View>
    );
  }

  const totalBookings = dashboard?.totalBookings ?? 0;
  const completedBookings = dashboard?.completedBookings ?? 0;
  const remainingBookings = Math.max(0, totalBookings - completedBookings);
  const completionPct = FormatUtils.percentage(completedBookings, totalBookings);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg }}>
      <AnimatedEntrance delay={20}>
        <LinearGradient
          colors={[Colors.goldDark + '33', Colors.card]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroHeader}
        >
          <LuxuryOrbBackdrop />
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Admin Control</Text>
              <Text style={styles.subtitle}>Real-time salon telemetry & revenue overview</Text>
            </View>
            <View style={styles.badgeCircle}>
              <MaterialCommunityIcons name="shield-crown-outline" size={24} color={Colors.goldLight} />
            </View>
          </View>
        </LinearGradient>
      </AnimatedEntrance>

      <View style={styles.grid}>
        <StatMetricCard
          icon="👥"
          label="Total Customers"
          value={dashboard?.totalCustomers ?? 0}
          accentColor={Colors.info}
          delay={60}
        />
        <StatMetricCard
          icon="💈"
          label="Barbers"
          value={dashboard?.totalBarbers ?? 0}
          accentColor={Colors.gold}
          delay={110}
        />
        <StatMetricCard
          icon="📅"
          label="Bookings"
          value={totalBookings}
          accentColor={Colors.warning}
          delay={160}
        />
        <StatMetricCard
          icon="💷"
          label="Revenue"
          value={dashboard?.revenue ?? 0}
          prefix="£"
          accentColor={Colors.success}
          delay={210}
        />
      </View>

      <AnimatedEntrance delay={250}>
        <View style={styles.gaugeCard}>
          <AnimatedRadialGauge
            percentage={completionPct}
            color={Colors.goldLight}
            label="Overall Booking Completion"
            subLabel={`${completedBookings} of ${totalBookings} appointments`}
          />
        </View>
      </AnimatedEntrance>

      <AnimatedEntrance delay={300} style={{ marginTop: Spacing.md }}>
        <SegmentedDistributionBar
          title="Booking Pipeline Breakdown"
          subtitle={`Pipeline: ${FormatUtils.currencyGBP(dashboard?.revenue ?? 0)}`}
          segments={[
            { label: 'Completed', value: completedBookings, color: Colors.success },
            { label: 'Active / Other', value: remainingBookings, color: Colors.gold }
          ]}
        />
      </AnimatedEntrance>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  heroHeader: {
    marginTop: 42,
    marginBottom: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gold + '44',
    overflow: 'hidden'
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.gold + '22',
    borderWidth: 1,
    borderColor: Colors.gold + '55',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { color: Colors.text, fontSize: 26, fontWeight: '900' },
  subtitle: { color: Colors.textSecondary, fontSize: 13, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gaugeCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    marginTop: Spacing.xs
  }
});
