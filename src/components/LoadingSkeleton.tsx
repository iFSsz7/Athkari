import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useAppTheme } from '@/theme/ThemeProvider';

interface LoadingSkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: object;
}

export function LoadingSkeleton({ width = '100%', height = 16, borderRadius = 8, style }: LoadingSkeletonProps) {
  const theme = useAppTheme();
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    if (theme.reduceMotionEnabled) {
      opacity.value = 0.5;
      return;
    }
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [theme.reduceMotionEnabled, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.base,
        { width, height, borderRadius, backgroundColor: theme.colors.surfaceSelected },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function MatchCardSkeleton() {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg },
      ]}
    >
      <LoadingSkeleton width={80} height={18} />
      <View style={styles.row}>
        <LoadingSkeleton width={36} height={36} borderRadius={18} />
        <LoadingSkeleton width={48} height={20} />
        <LoadingSkeleton width={36} height={36} borderRadius={18} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
});
