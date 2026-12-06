import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { AnimatedCounter, AnimatedEntrance } from '@/components/ui/AnimatedContainer';

interface StatMetricCardProps {
  icon: string;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  subLabel?: string;
  accentColor?: string;
  delay?: number;
}

/**
 * Animated KPI card with icon badge, smooth count-up value, and optional sub-label.
 */
export const StatMetricCard: React.FC<StatMetricCardProps> = React.memo(function StatMetricCard({
  icon,
  label,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  subLabel,
  accentColor = Colors.gold,
  delay = 0
}) {
  return (
    <AnimatedEntrance delay={delay} style={styles.wrapper}>
      <View style={styles.card}>
        <View style={[styles.iconBadge, { backgroundColor: accentColor + '20', borderColor: accentColor + '44' }]}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>
        <AnimatedCounter
          value={value}
          prefix={prefix}
          suffix={suffix}
          decimals={decimals}
          style={[styles.value, { color: accentColor }]}
        />
        <Text style={styles.label}>{label}</Text>
        {subLabel ? <Text style={styles.subLabel}>{subLabel}</Text> : null}
      </View>
    </AnimatedEntrance>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    width: '48%',
    marginBottom: Spacing.sm
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm
  },
  iconText: {
    fontSize: 16
  },
  value: {
    fontSize: 22,
    fontWeight: '900'
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4
  },
  subLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2
  }
});

