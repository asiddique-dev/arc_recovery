import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { AppText } from '../../components/AppText';
import { ProgressRing } from '../../components/ProgressRing';
import { RADII, SPACING } from '../../theme/tokens';
import { formatPKR } from '../../utils/format';

interface HeroCardProps {
  visits: number;
  target: number;
  promised: number;
  collected: number;
}

function motivation(visits: number, target: number): string {
  const remaining = target - visits;
  if (visits === 0) {
    return 'Your route is ready. Let’s start the first visit.';
  }
  if (remaining <= 0) {
    return 'Daily target reached — outstanding work!';
  }
  if (remaining <= 3) {
    return `Only ${remaining} to go. Finish strong!`;
  }
  return `${remaining} visits left to hit today’s target.`;
}

/** Gradient hero with an activity-style ring for today's progress. */
export function HeroCard({
  visits,
  target,
  promised,
  collected,
}: HeroCardProps) {
  const progress = target > 0 ? visits / target : 0;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };
  return (
    <View style={styles.card} onLayout={onLayout}>
      <Svg
        style={StyleSheet.absoluteFill}
        width={size.width}
        height={size.height}
      >
        <Defs>
          <LinearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#1677FF" />
            <Stop offset="0.6" stopColor="#0A4FD8" />
            <Stop offset="1" stopColor="#3A2FD6" />
          </LinearGradient>
          <RadialGradient id="heroGlow" cx="85%" cy="0%" r="70%">
            <Stop offset="0" stopColor="#7DD3FC" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#7DD3FC" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size.width} height={size.height} fill="url(#hero)" />
        <Rect width={size.width} height={size.height} fill="url(#heroGlow)" />
        <Circle
          cx={size.width * 0.92}
          cy={size.height * 1.05}
          r={90}
          fill="#FFFFFF"
          fillOpacity={0.05}
        />
      </Svg>

      <View style={styles.top}>
        <ProgressRing
          size={112}
          strokeWidth={13}
          progress={progress}
          colors={['#7DF9FF', '#FFFFFF']}
          trackColor="rgba(255,255,255,0.18)"
        >
          <AppText variant="title1" tint="#FFFFFF" tabular>
            {visits}
          </AppText>
          <AppText variant="caption2" tint="rgba(255,255,255,0.75)">
            OF {target}
          </AppText>
        </ProgressRing>
        <View style={styles.topText}>
          <AppText
            variant="footnote"
            weight="semibold"
            tint="rgba(255,255,255,0.75)"
            uppercase
          >
            Today’s visits
          </AppText>
          <AppText variant="title3" tint="#FFFFFF">
            {Math.round(Math.min(1, progress) * 100)}% of target
          </AppText>
          <AppText variant="subhead" tint="rgba(255,255,255,0.85)">
            {motivation(visits, target)}
          </AppText>
        </View>
      </View>

      <View style={styles.metrics}>
        <View style={styles.metric}>
          <AppText
            variant="caption"
            weight="semibold"
            tint="rgba(255,255,255,0.7)"
            uppercase
          >
            Promised
          </AppText>
          <AppText variant="headline" tint="#FFFFFF" tabular>
            {formatPKR(promised)}
          </AppText>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metric}>
          <AppText
            variant="caption"
            weight="semibold"
            tint="rgba(255,255,255,0.7)"
            uppercase
          >
            Collected
          </AppText>
          <AppText variant="headline" tint="#FFFFFF" tabular>
            {formatPKR(collected)}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.xl,
    overflow: 'hidden',
    padding: SPACING.xl,
    gap: SPACING.xl,
    boxShadow: '0px 18px 40px rgba(10,79,216,0.35)',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xl },
  topText: { flex: 1, gap: 4 },
  metrics: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  metric: { flex: 1, gap: 2 },
  metricDivider: {
    width: StyleSheet.hairlineWidth * 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: SPACING.lg,
  },
});
