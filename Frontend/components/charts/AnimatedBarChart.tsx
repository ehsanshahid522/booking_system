import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Spacing } from '@/constants/Colors';
import { FormatUtils } from '@/utils/FormatUtils';

export interface BarChartDatum {
  label: string;
  value: number;
  count?: number;
  subLabel?: string;
}

interface AnimatedBarChartProps {
  title?: string;
  data: BarChartDatum[];
  height?: number;
  valuePrefix?: string;
}

/**
 * Interactive animated bar chart with staggered bar growth, gradient peak highlight,
 * average reference line, and tap-to-inspect tooltip.
 */
export const AnimatedBarChart: React.FC<AnimatedBarChartProps> = React.memo(function AnimatedBarChart({
  title = 'Daily Revenue (£)',
  data,
  height = 148,
  valuePrefix = '£'
}) {
  const safeData = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const maxVal = useMemo(
    () => Math.max(1, ...safeData.map(d => d.value || 0)),
    [safeData]
  );
  const avgVal = useMemo(() => {
    if (safeData.length === 0) return 0;
    return safeData.reduce((sum, d) => sum + (d.value || 0), 0) / safeData.length;
  }, [safeData]);

  const peakIndex = useMemo(() => {
    let bestIdx = 0;
    safeData.forEach((d, idx) => {
      if ((d.value || 0) > (safeData[bestIdx]?.value || 0)) bestIdx = idx;
    });
    return bestIdx;
  }, [safeData]);

  const [selectedIndex, setSelectedIndex] = useState<number>(peakIndex);

  useEffect(() => {
    setSelectedIndex(peakIndex);
  }, [peakIndex]);

  const barAnims = useRef<Animated.Value[]>([]).current;
  while (barAnims.length < safeData.length) {
    barAnims.push(new Animated.Value(0));
  }

  useEffect(() => {
    if (safeData.length === 0) return;
    barAnims.forEach(a => a.setValue(0));

    const animations = safeData.map((d, idx) => {
      const target = d.value > 0 ? Math.max(10, (d.value / maxVal) * height) : 6;
      return Animated.timing(barAnims[idx], {
        toValue: target,
        duration: 520,
        delay: idx * 55,
        easing: Easing.out(Easing.back(0.9)),
        useNativeDriver: false
      });
    });

    const parallel = Animated.parallel(animations);
    parallel.start();
    return () => parallel.stop();
  }, [barAnims, height, maxVal, safeData]);

  const activePoint = safeData[selectedIndex] || safeData[0];
  const avgOffset = avgVal > 0 ? Math.min(height, Math.max(8, (avgVal / maxVal) * height)) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.avgText}>
            Avg: {valuePrefix}{Math.round(avgVal).toLocaleString('en-GB')} / day
          </Text>
        </View>
        {activePoint && (
          <View style={styles.tooltipPill}>
            <Text style={styles.tooltipDay}>{activePoint.label}</Text>
            <Text style={styles.tooltipVal}>
              {FormatUtils.currencyGBP(activePoint.value)}
            </Text>
            {typeof activePoint.count === 'number' && (
              <Text style={styles.tooltipCount}>
                {activePoint.count} {activePoint.count === 1 ? 'apt' : 'apts'}
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={[styles.chartArea, { height: height + 44 }]}>
        {/* Subtle horizontal grid lines */}
        <View style={[styles.gridWrap, { height }]} pointerEvents="none">
          <View style={styles.gridLine} />
          <View style={styles.gridLine} />
          <View style={styles.gridLine} />
          {avgOffset > 0 && (
            <View style={[styles.avgLine, { bottom: avgOffset }]} />
          )}
        </View>

        <View style={styles.barsRow}>
          {safeData.map((d, idx) => {
            const isSelected = idx === selectedIndex;
            const isPeak = idx === peakIndex && d.value > 0;
            return (
              <TouchableOpacity
                key={`${d.label}-${idx}`}
                style={styles.barCol}
                activeOpacity={0.8}
                onPress={() => setSelectedIndex(idx)}
              >
                <Text style={[styles.barValue, isSelected && styles.barValueActive]}>
                  {d.value > 0 ? `${valuePrefix}${Math.round(d.value)}` : '—'}
                </Text>
                <View style={[styles.barTrack, { height }]}>
                  <Animated.View
                    style={[
                      styles.barWrapper,
                      { height: barAnims[idx] || 6 },
                      isSelected && styles.barWrapperSelected
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isSelected || isPeak
                          ? [Colors.goldLight, Colors.goldDark]
                          : [Colors.gold + '99', Colors.goldDark + '55']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={styles.barGradient}
                    />
                  </Animated.View>
                </View>
                <Text style={[styles.barLabel, isSelected && styles.barLabelActive]}>
                  {d.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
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
    marginBottom: Spacing.md
  },
  title: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800'
  },
  avgText: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2
  },
  tooltipPill: {
    backgroundColor: Colors.gold + '1F',
    borderColor: Colors.gold + '66',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'flex-end'
  },
  tooltipDay: {
    color: Colors.goldLight,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  tooltipVal: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '900'
  },
  tooltipCount: {
    color: Colors.textSecondary,
    fontSize: 10
  },
  chartArea: {
    position: 'relative',
    justifyContent: 'flex-end'
  },
  gridWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 22,
    justifyContent: 'space-between'
  },
  gridLine: {
    height: 1,
    backgroundColor: Colors.border + '66'
  },
  avgLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.gold + '66'
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between'
  },
  barCol: {
    flex: 1,
    alignItems: 'center'
  },
  barValue: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4
  },
  barValueActive: {
    color: Colors.goldLight,
    fontWeight: '800'
  },
  barTrack: {
    width: 24,
    justifyContent: 'flex-end',
    alignItems: 'center'
  },
  barWrapper: {
    width: '100%',
    borderRadius: 6,
    overflow: 'hidden',
    minHeight: 6
  },
  barWrapperSelected: {
    borderWidth: 1,
    borderColor: Colors.goldLight
  },
  barGradient: {
    flex: 1,
    borderRadius: 6
  },
  barLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6
  },
  barLabelActive: {
    color: Colors.gold,
    fontWeight: '800'
  }
});

