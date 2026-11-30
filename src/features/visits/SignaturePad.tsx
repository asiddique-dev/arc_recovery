import React, { useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Eraser, Signature } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { RADII, SPACING } from '../../theme/tokens';
import type { SignatureData } from '../../domain/types';

interface SignaturePadProps {
  value: SignatureData | null;
  onChange: (value: SignatureData | null) => void;
  /** Lets the parent disable scrolling while the customer signs. */
  onDrawingChange?: (isDrawing: boolean) => void;
  error?: string;
  signerName?: string;
}

const PAD_HEIGHT = 190;
const MIN_POINTS = 6;

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

export function SignaturePad({
  value,
  onChange,
  onDrawingChange,
  error,
  signerName,
}: SignaturePadProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [paths, setPaths] = useState<string[]>(value?.paths ?? []);
  const [current, setCurrent] = useState('');
  const currentRef = useRef('');
  const pointCount = useRef(0);
  const pathsRef = useRef(paths);
  pathsRef.current = paths;
  const widthRef = useRef(width);
  widthRef.current = width;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onDrawingRef = useRef(onDrawingChange);
  onDrawingRef.current = onDrawingChange;

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: e => {
          onDrawingRef.current?.(true);
          const { locationX, locationY } = e.nativeEvent;
          currentRef.current = `M${round(locationX)} ${round(locationY)}`;
          pointCount.current = 1;
          setCurrent(currentRef.current);
        },
        onPanResponderMove: e => {
          const { locationX, locationY } = e.nativeEvent;
          currentRef.current += ` L${round(locationX)} ${round(locationY)}`;
          pointCount.current += 1;
          setCurrent(currentRef.current);
        },
        onPanResponderRelease: () => finishStroke(),
        // Android may still hand the gesture to the ScrollView; treat that as the end of the stroke.
        onPanResponderTerminate: () => finishStroke(),
      }),
    [],
  );

  function finishStroke() {
    onDrawingRef.current?.(false);
    const stroke = currentRef.current;
    currentRef.current = '';
    setCurrent('');
    if (!stroke) {
      return;
    }
    const next = [...pathsRef.current, stroke];
    setPaths(next);
    const totalPoints = next.join(' ').split('L').length;
    if (totalPoints >= MIN_POINTS) {
      onChangeRef.current({
        paths: next,
        width: widthRef.current,
        height: PAD_HEIGHT,
        signedAt: new Date().toISOString(),
      });
    }
  }

  const clear = () => {
    setPaths([]);
    onChange(null);
  };

  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);
  const hasInk = paths.length > 0 || current.length > 0;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <AppText variant="title3">Customer signature</AppText>
        {hasInk ? (
          <PressableScale
            testID="signature-clear"
            haptic="light"
            onPress={clear}
            style={styles.clear}
          >
            <Eraser size={16} color={colors.tint} strokeWidth={2.2} />
            <AppText variant="subhead" weight="semibold" color="tint">
              Clear
            </AppText>
          </PressableScale>
        ) : null}
      </View>
      <View
        testID="signature-pad"
        onLayout={onLayout}
        {...responder.panHandlers}
        style={[
          styles.pad,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.red : colors.separator,
          },
        ]}
      >
        {!hasInk ? (
          <View pointerEvents="none" style={styles.placeholder}>
            <Signature size={28} color={colors.tertiaryLabel} />
            <AppText variant="subhead" color="tertiaryLabel">
              Hand the phone to {signerName || 'the customer'} to sign here
            </AppText>
          </View>
        ) : null}
        <Svg width="100%" height={PAD_HEIGHT} pointerEvents="none">
          {paths.map((d, i) => (
            <Path
              key={i}
              d={d}
              stroke={colors.label}
              strokeWidth={2.6}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {current ? (
            <Path
              d={current}
              stroke={colors.label}
              strokeWidth={2.6}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </Svg>
        <View
          pointerEvents="none"
          style={[styles.baseline, { backgroundColor: colors.separator }]}
        />
      </View>
      <AppText variant="footnote" color={error ? 'red' : 'secondaryLabel'}>
        {error ?? 'By signing, the customer acknowledges this commitment.'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.sm },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clear: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pad: {
    height: PAD_HEIGHT,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  placeholder: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
  },
  baseline: {
    position: 'absolute',
    left: SPACING.xl,
    right: SPACING.xl,
    bottom: 44,
    height: 1,
  },
});
