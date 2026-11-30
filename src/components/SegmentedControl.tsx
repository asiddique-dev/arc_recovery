import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { RADII } from '../theme/tokens';
import { haptics } from '../services/haptics';
import { AppText } from './AppText';

export interface SegmentedControlProps<T extends string> {
  segments: readonly { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}

const THUMB_SPRING = { damping: 22, stiffness: 260, mass: 0.8 };
const INSET = 2;

/** iOS UISegmentedControl look with a sliding thumb. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors, isDark } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    segments.findIndex(s => s.value === value),
  );
  const segmentWidth = width > 0 ? (width - INSET * 2) / segments.length : 0;

  const thumbStyle = useAnimatedStyle(() => ({
    width: segmentWidth,
    transform: [{ translateX: withSpring(index * segmentWidth, THUMB_SPRING) }],
  }));

  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={[styles.track, { backgroundColor: colors.fill }]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            {
              backgroundColor: isDark ? colors.surfaceElevated : colors.surface,
            },
            thumbStyle,
          ]}
        />
      ) : null}
      {segments.map(segment => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={styles.segment}
            onPress={() => {
              if (!selected) {
                haptics.selection();
                onChange(segment.value);
              }
            }}
          >
            <AppText
              variant="footnote"
              weight={selected ? 'semibold' : 'medium'}
              color={selected ? 'label' : 'secondaryLabel'}
              numberOfLines={1}
            >
              {segment.label}
              {segment.count != null ? ` ${segment.count}` : ''}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: RADII.sm,
    padding: INSET,
    height: 36,
  },
  thumb: {
    position: 'absolute',
    top: INSET,
    bottom: INSET,
    left: INSET,
    borderRadius: RADII.sm - 2,
    boxShadow: '0px 2px 6px rgba(0,0,0,0.10)',
  },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
