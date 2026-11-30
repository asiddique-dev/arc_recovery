import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  CalendarCheck,
  DoorClosed,
  Layers,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { IconTile } from '../../components/ListGroup';
import { PressableScale } from '../../components/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import type { FollowUp, FollowUpKind } from '../../domain/account-status';
import { formatDayLabel, relativeDayPhrase } from '../../utils/dates';
import { formatPKR } from '../../utils/format';

const KIND_META: Record<FollowUpKind, { label: string; icon: LucideIcon }> = {
  promise: { label: 'Promise to pay', icon: CalendarCheck },
  revisit: { label: 'Revisit', icon: DoorClosed },
  installment: { label: 'Installment due', icon: Layers },
};

interface FollowUpRowProps {
  followUp: FollowUp;
  onPress: () => void;
}

export function FollowUpRow({ followUp, onPress }: FollowUpRowProps) {
  const { colors } = useTheme();
  const meta = KIND_META[followUp.kind];
  const isOverdue = followUp.daysUntilDue < 0;
  const isToday = followUp.daysUntilDue === 0;
  const tileColor =
    followUp.kind === 'promise'
      ? colors.tint
      : followUp.kind === 'installment'
      ? colors.purple
      : colors.yellow;
  const dueColor = isOverdue
    ? colors.red
    : isToday
    ? colors.orange
    : colors.secondaryLabel;

  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      activeScale={0.985}
      style={styles.row}
    >
      <IconTile icon={meta.icon} color={tileColor} size={38} />
      <View style={styles.text}>
        <AppText variant="headline" numberOfLines={1}>
          {followUp.account.customerName}
        </AppText>
        <AppText variant="footnote" color="secondaryLabel" numberOfLines={1}>
          {meta.label}
          {followUp.amount != null ? ` · ${formatPKR(followUp.amount)}` : ''}
        </AppText>
      </View>
      <View style={styles.due}>
        <AppText variant="subhead" weight="semibold" tint={dueColor}>
          {formatDayLabel(followUp.dueDate)}
        </AppText>
        <AppText variant="caption" tint={dueColor}>
          {relativeDayPhrase(followUp.dueDate)}
        </AppText>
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
  due: { alignItems: 'flex-end', gap: 1 },
});
