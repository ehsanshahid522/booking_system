import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/Colors';
import { AnimatedCounter } from '@/components/ui/AnimatedContainer';

interface AnimatedRadialGaugeProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label: string;
  subLabel?: string;
  centerTextPrefix?: string;
  centerTextSuffix?: string;
}

/**
 * Pure React Native animated circular/donut progress gauge using clipped half-circle arcs.
 */
export const AnimatedRadialGauge: React.FC<AnimatedRadialGaugeProps> = React.memo(function AnimatedRadialGauge({
  percentage,
  size = 112,
  strokeWidth = 10,
  color = Colors.gold,
  trackColor = Colors.surface,
  label,
  subLabel,
  centerTextPrefix = '',
  centerTextSuffix = '%'
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(percentage)));
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: clamped,
      duration: 850,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    });
    anim.start();
    return () => anim.stop();
  }, [clamped, progress]);

  const half = size / 2;

  const rightRotation = progress.interpolate({
    inputRange: [0, 50, 100],
    outputRange: ['-180deg', '0deg', '0deg'],
    extrapolate: 'clamp'
  });

  const leftRotation = progress.interpolate({
    inputRange: [0, 50, 100],
    outputRange: ['-180deg', '-180deg', '0deg'],
    extrapolate: 'clamp'
  });

  const leftOpacity = progress.interpolate({
    inputRange: [0, 49.9, 50, 100],
    outputRange: [0, 0, 1, 1],
    extrapolate: 'clamp'
  });

  return (
    <View style={styles.container}>
      <View style={[styles.ringWrap, { width: size, height: size }]}>
        {/* Background track */}
        <View
          style={[
            styles.trackCircle,
            {
              width: size,
              height: size,
              borderRadius: half,
              borderWidth: strokeWidth,
              borderColor: trackColor
            }
          ]}
        />

        {/* Right half (0% -> 50%) */}
        <View style={[styles.halfClip, { width: half, height: size, right: 0 }]}>
          <Animated.View
            style={[
              styles.halfCircle,
              {
                width: size,
                height: size,
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: color,
                left: -half,
                borderLeftColor: 'transparent',
                borderBottomColor: 'transparent',
                transform: [{ rotate: rightRotation }]
              }
            ]}
          />
        </View>

        {/* Left half (50% -> 100%) */}
        <Animated.View style={[styles.halfClip, { width: half, height: size, left: 0, opacity: leftOpacity }]}>
          <Animated.View
            style={[
              styles.halfCircle,
              {
                width: size,
                height: size,
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: color,
                left: 0,
                borderRightColor: 'transparent',
                borderTopColor: 'transparent',
                transform: [{ rotate: leftRotation }]
              }
            ]}
          />
        </Animated.View>

        {/* Center Readout */}
        <View
          style={[
            styles.centerCap,
            {
              width: size - strokeWidth * 2.2,
              height: size - strokeWidth * 2.2,
              borderRadius: (size - strokeWidth * 2.2) / 2
            }
          ]}
        >
          <AnimatedCounter
            value={clamped}
            prefix={centerTextPrefix}
            suffix={centerTextSuffix}
            style={[styles.centerValue, { color }]}
          />
        </View>
      </View>

      <Text style={styles.label}>{label}</Text>
      {subLabel ? <Text style={styles.subLabel}>{subLabel}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  ringWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center'
  },
  trackCircle: {
    position: 'absolute'
  },
  halfClip: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden'
  },
  halfCircle: {
    position: 'absolute',
    top: 0
  },
  centerCap: {
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center'
  },
  centerValue: {
    fontSize: 19,
    fontWeight: '900'
  },
  label: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center'
  },
  subLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center'
  }
});

