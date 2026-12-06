import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/Colors';

export interface DistributionSegment {
  label: string;
  value: number;
  color: string;
  valueText?: string;
}

interface SegmentedDistributionBarProps {
  title: string;
  segments: DistributionSegment[];
  subtitle?: string;
}

/**
 * Multi-segment proportional horizontal bar with animated reveal and color legend.
 */
export const SegmentedDistributionBar: React.FC<SegmentedDistributionBarProps> = React.memo(function SegmentedDistributionBar({
  title,
  segments,
  subtitle
}) {
  const total = useMemo(
    () => Math.max(0, segments.reduce((sum, s) => sum + (s.value || 0), 0)),
    [segments]
  );

  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    const timing = Animated.timing(anim, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    });
    timing.start();
    return () => timing.stop();
  }, [anim, total]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.innerRow, { width: widthInterpolated }]}>
          {total === 0 ? (
            <View style={[styles.emptyFill, { backgroundColor: Colors.surface }]} />
          ) : (
            segments
              .filter(s => s.value > 0)
              .map(seg => (
                <View
                  key={seg.label}
                  style={{
                    flex: seg.value,
                    height: '100%',
                    backgroundColor: seg.color
                  }}
                />
              ))
          )}
        </Animated.View>
      </View>

      <View style={styles.legendRow}>
        {segments.map(seg => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <View key={seg.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
              <Text style={styles.legendLabel}>{seg.label}</Text>
              <Text style={styles.legendVal}>
                {seg.valueText ? `${seg.valueText} (${pct}%)` : `${seg.value} (${pct}%)`}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm
  },
  title: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800'
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 11
  },
  track: {
    height: 12,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    marginBottom: Spacing.md
  },
  innerRow: {
    flexDirection: 'row',
    height: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden'
  },
  emptyFill: {
    flex: 1,
    height: '100%'
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5
  },
  legendLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600'
  },
  legendVal: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '800'
  }
});

