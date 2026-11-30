import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
  Circle,
} from 'react-native-svg';

interface GlowProps {
  color: string;
  size: number;
  x: number;
  y: number;
  driftX: number;
  driftY: number;
  duration: number;
}

/** A soft radial light that drifts slowly — no blur filter needed. */
function Glow({ color, size, x, y, driftX, driftY, duration }: GlowProps) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [t, duration]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x + driftX * t.value },
      { translateY: y + driftY * t.value },
      { scale: 1 + 0.12 * t.value },
    ],
  }));
  const id = `glow-${color.replace('#', '')}`;
  return (
    <Animated.View style={[styles.glow, { width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.85} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Deep-blue "aurora" backdrop for the sign-in screen. */
export function AuroraBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="aurora-bg" x1="0" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor="#041434" />
            <Stop offset="0.5" stopColor="#0A3FB8" />
            <Stop offset="1" stopColor="#2C1FA8" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#aurora-bg)" />
      </Svg>
      <Glow
        color="#22D3EE"
        size={width * 1.1}
        x={-width * 0.45}
        y={-height * 0.12}
        driftX={width * 0.25}
        driftY={height * 0.06}
        duration={9000}
      />
      <Glow
        color="#3B82F6"
        size={width * 1.2}
        x={width * 0.25}
        y={height * 0.08}
        driftX={-width * 0.3}
        driftY={height * 0.08}
        duration={11000}
      />
      <Glow
        color="#8B5CF6"
        size={width}
        x={-width * 0.1}
        y={height * 0.32}
        driftX={width * 0.2}
        driftY={-height * 0.1}
        duration={13000}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0 },
});
