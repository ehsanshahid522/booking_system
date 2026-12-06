import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Radius } from '@/constants/Colors';

const USE_NATIVE = Platform.OS !== 'web';

interface AnimatedPulseDotProps {
  color?: string;
  size?: number;
}

/**
 * Glowing pulsing status dot for live salon availability and active indicators.
 */
export const AnimatedPulseDot: React.FC<AnimatedPulseDotProps> = React.memo(function AnimatedPulseDot({
  color = Colors.success,
  size = 10
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.out(Easing.ease),
          useNativeDriver: USE_NATIVE
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.in(Easing.ease),
          useNativeDriver: USE_NATIVE
        })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.1]
  });
  const haloOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 0]
  });

  return (
    <View style={[styles.dotContainer, { width: size * 2.2, height: size * 2.2 }]}>
      <Animated.View
        style={[
          styles.halo,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: haloOpacity,
            transform: [{ scale: haloScale }]
          }
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color
        }}
      />
    </View>
  );
});

const CATEGORY_ICON_MAP: Record<
  string,
  { icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; colors: readonly [string, string] }
> = {
  Hair: { icon: 'content-cut', colors: [Colors.goldLight, Colors.goldDark] },
  Beard: { icon: 'face-man-shimmer', colors: ['#D4AF37', '#8C6A1D'] },
  Wellness: { icon: 'spa', colors: ['#52C41A', '#237804'] },
  Combo: { icon: 'crown', colors: ['#F6D365', '#C9A84C'] },
  Skin: { icon: 'creation', colors: ['#36CFC9', '#08979C'] },
  Other: { icon: 'star-four-points', colors: [Colors.info, '#096DD9'] }
};

interface CategoryIconBadgeProps {
  category?: string;
  size?: number;
}

/**
 * Gradient vector icon badge mapped to salon service category.
 */
export const CategoryIconBadge: React.FC<CategoryIconBadgeProps> = React.memo(function CategoryIconBadge({
  category = 'Hair',
  size = 44
}) {
  const entry = CATEGORY_ICON_MAP[category] || CATEGORY_ICON_MAP.Hair;

  return (
    <LinearGradient
      colors={entry.colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.iconBadge,
        {
          width: size,
          height: size,
          borderRadius: size / 2
        }
      ]}
    >
      <MaterialCommunityIcons name={entry.icon} size={Math.round(size * 0.48)} color={Colors.black} />
    </LinearGradient>
  );
});

/**
 * Decorative geometric gold orbs for luxury hero/analytics cards.
 */
export const LuxuryOrbBackdrop: React.FC = React.memo(function LuxuryOrbBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.orbTopRight} />
      <View style={styles.orbBottomLeft} />
      <View style={styles.ringAccent} />
    </View>
  );
});

const styles = StyleSheet.create({
  dotContainer: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  halo: {
    position: 'absolute'
  },
  iconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.goldLight + '66'
  },
  orbTopRight: {
    position: 'absolute',
    top: -42,
    right: -36,
    width: 140,
    height: 140,
    borderRadius: Radius.full,
    backgroundColor: Colors.gold + '16'
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -55,
    left: -40,
    width: 130,
    height: 130,
    borderRadius: Radius.full,
    backgroundColor: Colors.goldLight + '0E'
  },
  ringAccent: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 68,
    height: 68,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.gold + '26'
  }
});

