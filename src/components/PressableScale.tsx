import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { haptics } from '../services/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** How far the element shrinks while pressed (1 = no scale). */
  activeScale?: number;
  haptic?: 'selection' | 'light' | 'medium' | false;
}

const PRESS_SPRING = { damping: 20, stiffness: 400, mass: 0.6 };

/** Apple-style press feedback: a quick spring shrink plus optional haptic. */
export function PressableScale({
  activeScale = 0.97,
  haptic = false,
  style,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={e => {
        scale.value = withSpring(activeScale, PRESS_SPRING);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        scale.value = withSpring(1, PRESS_SPRING);
        onPressOut?.(e);
      }}
      onPress={e => {
        if (haptic) {
          haptics[haptic]();
        }
        onPress?.(e);
      }}
      style={[style, animatedStyle, disabled ? { opacity: 0.45 } : null]}
    />
  );
}
