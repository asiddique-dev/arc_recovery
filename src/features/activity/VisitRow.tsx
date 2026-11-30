import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { IconTile } from '../../components/ListGroup';
import { PressableScale } from '../../components/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { formatTime } from '../../utils/dates';
import { outcomeVisual, syncVisual } from '../visits/outcome-meta';
import type { VisitRecord } from '../accounts/use-accounts';

interface VisitRowProps {
  record: VisitRecord;
  onPress: () => void;
}

export function VisitRow({ record, onPress }: VisitRowProps) {
  const { colors } = useTheme();
  const { visit, syncStatus } = record;
  const outcome = outcomeVisual(visit.details.outcome, colors);
  const sync = syncVisual(syncStatus, colors);

  return (
    <PressableScale
      testID={`visit-row-${visit.id}`}
      onPress={onPress}
      haptic="selection"
      activeScale={0.985}
      style={styles.row}
    >
      <IconTile icon={outcome.icon} color={outcome.color} size={38} />
      <View style={styles.text}>
        <AppText variant="headline" numberOfLines={1}>
          {visit.customerName}
        </AppText>
        <AppText variant="footnote" color="secondaryLabel" numberOfLines={1}>
          {outcome.label} · #{visit.accountNumber}
        </AppText>
      </View>
      <View style={styles.meta}>
        <AppText variant="footnote" color="secondaryLabel">
          {formatTime(visit.createdAt)}
        </AppText>
        <View style={styles.sync}>
          <View style={[styles.dot, { backgroundColor: sync.color }]} />
          <AppText variant="caption" weight="medium" tint={sync.color}>
            {sync.label}
          </AppText>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  text: { flex: 1, gap: 2 },
  meta: { alignItems: 'flex-end', gap: 3 },
  sync: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
