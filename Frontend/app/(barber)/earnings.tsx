import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { BarberEarningsData, barberService } from '@/services';
import { FormatUtils } from '@/utils/FormatUtils';
import { AnimatedCounter, AnimatedEntrance } from '@/components/ui/AnimatedContainer';
import { LuxuryOrbBackdrop } from '@/components/ui/LuxuryGraphics';
import { AnimatedBarChart } from '@/components/charts/AnimatedBarChart';
import { AnimatedRadialGauge } from '@/components/charts/AnimatedRadialGauge';
import { SegmentedDistributionBar } from '@/components/charts/SegmentedDistributionBar';
import { StatMetricCard } from '@/components/charts/StatMetricCard';

type PeriodOption = 'week' | 'month' | 'all';

const WEEKLY_TARGET_GBP = 1500;

export default function EarningsScreen() {
  const [period, setPeriod] = useState<PeriodOption>('week');
  const [earnings, setEarnings] = useState<BarberEarningsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadEarnings = useCallback(async (force = false) => {
    try {
      const data = await barberService.getEarnings(force);
      setEarnings(data);
    } catch (error) {
      console.error('Failed to load earnings:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEarnings(false);
  }, [loadEarnings]);

  const chartData = useMemo(() => {
    const breakdown = earnings?.dailyBreakdown || [];
    return breakdown.map(item => ({
      label: item.day,
      value: item.amount || 0,
      count: item.count || 0
    }));
  }, [earnings]);

  const displayedRevenue = useMemo(() => {
    if (!earnings) return 0;
    if (period === 'week') return earnings.weekRevenue;
    if (period === 'month') return earnings.monthRevenue;
    return earnings.totalRevenue;
  }, [earnings, period]);

  const completionRate = useMemo(
    () => FormatUtils.percentage(earnings?.completedAppointments || 0, earnings?.totalAppointments || 0),
    [earnings]
  );

  const weeklyGoalPct = useMemo(
    () => FormatUtils.percentage(earnings?.weekRevenue || 0, WEEKLY_TARGET_GBP),
    [earnings]
  );

  const paymentMethodSegments = useMemo(() => {
    const txs = earnings?.recentTransactions || [];
    let cardTotal = 0;
    let cashTotal = 0;
    let onlineTotal = 0;

    for (const tx of txs) {
      const method = (tx.paymentMethod || 'cash').toLowerCase();
      if (method === 'card') cardTotal += tx.amount || 0;
      else if (method === 'online') onlineTotal += tx.amount || 0;
      else cashTotal += tx.amount || 0;
    }

    return [
      { label: 'Card', value: cardTotal, color: Colors.gold, valueText: FormatUtils.currencyGBP(cardTotal) },
      { label: 'Cash', value: cashTotal, color: Colors.success, valueText: FormatUtils.currencyGBP(cashTotal) },
      { label: 'Online', value: onlineTotal, color: Colors.info, valueText: FormatUtils.currencyGBP(onlineTotal) }
    ];
  }, [earnings]);

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.gold} />
        <Text style={styles.loadingText}>Loading salon analytics...</Text>
      </View>
    );
  }

  const periodLabel = period === 'week' ? 'Weekly' : period === 'month' ? 'Monthly' : 'All-Time';

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadEarnings(true);
          }}
          tintColor={Colors.gold}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.title}>Revenue Analytics</Text>
            <Text style={styles.subtitle}>Ehsan Salon · Live Financial Telemetry</Text>
          </View>
          <View style={styles.headerIconCircle}>
            <MaterialCommunityIcons name="chart-areaspline" size={22} color={Colors.goldLight} />
          </View>
        </View>
        <View style={styles.periodRow}>
          {([
            { key: 'week', label: 'This Week' },
            { key: 'month', label: 'This Month' },
            { key: 'all', label: 'All Time' }
          ] as const).map(p => (
            <TouchableOpacity
              key={p.key}
              style={[styles.periodBtn, period === p.key && styles.periodBtnActive]}
              onPress={() => setPeriod(p.key)}
            >
              <Text style={[styles.periodText, period === p.key && styles.periodTextActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Luxury Revenue Hero Card */}
      <AnimatedEntrance delay={40}>
        <LinearGradient
          colors={[Colors.goldDark + '45', Colors.card, Colors.surface]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.totalCard}
        >
          <LuxuryOrbBackdrop />
          <View style={styles.heroPill}>
            <MaterialCommunityIcons name="crown" size={13} color={Colors.goldLight} />
            <Text style={styles.heroPillText}>{periodLabel.toUpperCase()} REVENUE</Text>
          </View>
          <AnimatedCounter
            value={displayedRevenue}
            prefix="£"
            style={styles.totalAmount}
          />
          <View style={styles.totalStats}>
            <View style={styles.totalStat}>
              <AnimatedCounter value={earnings?.totalAppointments || 0} style={styles.totalStatValue} />
              <Text style={styles.totalStatLabel}>Total Bookings</Text>
            </View>
            <View style={styles.totalStatDivider} />
            <View style={styles.totalStat}>
              <AnimatedCounter
                value={earnings?.rating || 0}
                decimals={1}
                suffix=" ★"
                style={styles.totalStatValue}
              />
              <Text style={styles.totalStatLabel}>{earnings?.reviewCount || 0} Reviews</Text>
            </View>
            <View style={styles.totalStatDivider} />
            <View style={styles.totalStat}>
              <AnimatedCounter
                value={earnings?.todayRevenue || 0}
                prefix="£"
                style={styles.totalStatValue}
              />
              <Text style={styles.totalStatLabel}>Today</Text>
            </View>
          </View>
        </LinearGradient>
      </AnimatedEntrance>

      {/* Animated KPI Grid */}
      <View style={styles.kpiGrid}>
        <StatMetricCard
          icon="💷"
          label="Today Revenue"
          value={earnings?.todayRevenue || 0}
          prefix="£"
          subLabel={`${earnings?.todayCompletedCount || 0} completed today`}
          accentColor={Colors.gold}
          delay={80}
        />
        <StatMetricCard
          icon="✅"
          label="Completed"
          value={earnings?.completedAppointments || 0}
          subLabel={`${completionRate}% completion rate`}
          accentColor={Colors.success}
          delay={140}
        />
      </View>

      {/* Dual Animated Radial Donut Gauges */}
      <AnimatedEntrance delay={160} style={styles.sectionPad}>
        <View style={styles.gaugesCard}>
          <View style={styles.gaugesHeader}>
            <Text style={styles.sectionTitle}>Performance Gauges</Text>
            <MaterialCommunityIcons name="gauge" size={18} color={Colors.gold} />
          </View>
          <View style={styles.gaugesRow}>
            <AnimatedRadialGauge
              percentage={completionRate}
              color={Colors.success}
              label="Completion Rate"
              subLabel={`${earnings?.completedAppointments || 0} of ${earnings?.totalAppointments || 0}`}
            />
            <AnimatedRadialGauge
              percentage={weeklyGoalPct}
              color={Colors.goldLight}
              label="Weekly Target"
              subLabel={`${FormatUtils.currencyGBP(earnings?.weekRevenue || 0)} / £${WEEKLY_TARGET_GBP}`}
            />
          </View>
        </View>
      </AnimatedEntrance>

      {/* Interactive Animated Daily Revenue Bar Chart */}
      <AnimatedEntrance delay={200} style={styles.sectionPad}>
        <AnimatedBarChart
          title="Weekly Daily Revenue (£)"
          data={chartData}
        />
      </AnimatedEntrance>

      {/* Payment Method Graphical Split */}
      <AnimatedEntrance delay={240} style={styles.sectionPad}>
        <SegmentedDistributionBar
          title="Payment Method Split"
          subtitle="Recent paid visits"
          segments={paymentMethodSegments}
        />
      </AnimatedEntrance>

      {/* Recent Completed Transactions */}
      <AnimatedEntrance delay={280}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Completed Transactions</Text>
        </View>
        {(earnings?.recentTransactions || []).length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No completed transactions yet.</Text>
          </View>
        ) : (
          (earnings?.recentTransactions || []).map((apt, idx) => (
            <AnimatedEntrance key={apt.id || `${idx}`} delay={300 + idx * 30}>
              <View style={styles.payRow}>
                <View style={styles.txIconWrap}>
                  <MaterialCommunityIcons
                    name={(apt.paymentMethod || 'cash') === 'card' ? 'credit-card-outline' : 'cash'}
                    size={18}
                    color={Colors.goldLight}
                  />
                </View>
                <View style={styles.payLeft}>
                  <Text style={styles.payCustomer}>{apt.customerName}</Text>
                  <Text style={styles.payService}>
                    {apt.service} · {(apt.paymentMethod || 'cash').toUpperCase()}
                  </Text>
                </View>
                <View style={styles.payRight}>
                  <Text style={styles.payAmount}>+ {FormatUtils.currencyGBP(apt.amount)}</Text>
                  <Text style={styles.payTime}>{apt.date} · {apt.time}</Text>
                </View>
              </View>
            </AnimatedEntrance>
          ))
        )}
      </AnimatedEntrance>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { color: Colors.textSecondary, fontSize: 13 },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 56,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm
  },
  headerIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.gold + '1F',
    borderWidth: 1,
    borderColor: Colors.gold + '55',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { color: Colors.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  periodRow: { flexDirection: 'row', gap: Spacing.sm },
  periodBtn: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border
  },
  periodBtnActive: { backgroundColor: Colors.gold, borderColor: Colors.gold },
  periodText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  periodTextActive: { color: Colors.black, fontWeight: '800' },
  totalCard: {
    margin: Spacing.lg,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.gold + '55',
    alignItems: 'center',
    overflow: 'hidden'
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.gold + '22',
    borderWidth: 1,
    borderColor: Colors.gold + '55',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    marginBottom: Spacing.xs
  },
  heroPillText: { color: Colors.goldLight, fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  totalAmount: {
    color: Colors.goldLight,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: Spacing.md
  },
  totalStats: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  totalStat: { alignItems: 'center', gap: 3 },
  totalStatValue: { color: Colors.text, fontSize: 16, fontWeight: '800' },
  totalStatLabel: { color: Colors.textMuted, fontSize: 11 },
  totalStatDivider: { width: 1, height: 30, backgroundColor: Colors.border },
  kpiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm
  },
  sectionPad: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md
  },
  gaugesCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border
  },
  gaugesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md
  },
  gaugesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center'
  },
  sectionHeader: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: '800' },
  emptyBox: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center'
  },
  emptyText: { color: Colors.textMuted, fontSize: 13 },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm
  },
  txIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  payLeft: { flex: 1, paddingRight: Spacing.sm },
  payCustomer: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  payService: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  payRight: { alignItems: 'flex-end' },
  payAmount: { color: Colors.success, fontSize: 14, fontWeight: '800' },
  payTime: { color: Colors.textMuted, fontSize: 11, marginTop: 2 }
});
