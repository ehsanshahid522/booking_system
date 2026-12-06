import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  Text,
  TextStyle,
  ViewStyle
} from 'react-native';

const USE_NATIVE = Platform.OS !== 'web';

interface AnimatedEntranceProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Staggered fade + slide-up entrance wrapper.
 */
export const AnimatedEntrance: React.FC<AnimatedEntranceProps> = React.memo(function AnimatedEntrance({
  children,
  delay = 0,
  duration = 420,
  offsetY = 16,
  style
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE
      })
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, duration, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
});

interface AnimatedPressableProps extends PressableProps {
  children: React.ReactNode;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tactile spring-animated pressable wrapper.
 */
export const AnimatedPressable: React.FC<AnimatedPressableProps> = React.memo(function AnimatedPressable({
  children,
  scaleTo = 0.97,
  style,
  onPressIn,
  onPressOut,
  ...rest
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (target: number) => {
    Animated.spring(scale, {
      toValue: target,
      speed: 28,
      bounciness: 6,
      useNativeDriver: USE_NATIVE
    }).start();
  };

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        animateTo(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animateTo(1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
});

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  style?: StyleProp<TextStyle>;
}

/**
 * Smooth numeric count-up text display for revenue, ratings, and counts.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = React.memo(function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  duration = 700,
  style
}) {
  const animVal = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const id = animVal.addListener(({ value: v }) => setDisplay(v));
    animVal.setValue(0);
    Animated.timing(animVal, {
      toValue: Number.isFinite(value) ? value : 0,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    }).start();
    return () => animVal.removeListener(id);
  }, [animVal, duration, value]);

  const formatted = decimals > 0
    ? display.toFixed(decimals)
    : Math.round(display).toLocaleString('en-GB');

  return <Text style={style}>{`${prefix}${formatted}${suffix}`}</Text>;
});

