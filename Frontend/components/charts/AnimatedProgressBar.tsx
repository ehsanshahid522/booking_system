import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Spacing } from '@/constants/Colors';

interface AnimatedProgressBarProps {
  label: string;
  valueText?: string;
  percentage: number;
  delay?: number;
  colors?: readonly [string, string, ...string[]];
  height?: number;
}

/**
 * Smooth animated horizontal progress bar for rating breakdowns, completion rates, and goals.
 */
export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = React.memo(function AnimatedProgressBar({
  label,
  valueText,
  percentage,
  delay = 0,
  colors = [Colors.goldLight, Colors.goldDark] as const,
  height = 8
}) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    widthAnim.setValue(0);
    const anim = Animated.timing(widthAnim, {
      toValue: clamped,
      duration: 600,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    });
    anim.start();
    return () => anim.stop();
  }, [clamped, delay, widthAnim]);

  const widthInterpolated = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.row}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{valueText ?? `${clamped}%`}</Text>
      </View>
      <View style={[styles.track, { height }]}>
        <Animated.View style={[styles.fillWrap, { width: widthInterpolated, height }]}>
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradient}
          />
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    marginBottom: Spacing.sm
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600'
  },
  value: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '700'
  },
  track: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    overflow: 'hidden'
  },
  fillWrap: {
    borderRadius: Radius.full,
    overflow: 'hidden'
  },
  gradient: {
    flex: 1
  }
});
