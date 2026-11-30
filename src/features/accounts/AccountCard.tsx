import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  CircleExclamationPoint,
  MapPinOff,
  Navigation,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Chip';
import { useTheme } from '../../theme/ThemeProvider';
import type { Palette } from '../../theme/colors';
import { SPACING } from '../../theme/tokens';
import type { AccountStatus } from '../../domain/account-status';
import { formatDistance, formatPKR } from '../../utils/format';
import { outcomeVisual } from '../visits/outcome-meta';
import type { AccountView } from './use-accounts';

export function statusVisual(
  status: AccountStatus,
  colors: Palette,
): { label: string; color: string } {
  switch (status) {
    case 'visited':
      return { label: 'Visited', color: colors.green };
    case 'follow_up':
      return { label: 'Follow-up', color: colors.tint };
    default:
      return { label: 'Pending', color: colors.orange };
  }
}

interface AccountCardProps {
  view: AccountView;
  onPress: () => void;
  testID?: string;
}

export function AccountCard({ view, onPress, testID }: AccountCardProps) {
  const { colors } = useTheme();
  const { account, status, latest, distance } = view;
  const statusMeta = statusVisual(status, colors);
  const lastOutcome = latest
    ? outcomeVisual(latest.details.outcome, colors)
    : null;
  const overdueColor = account.monthsOverdue >= 6 ? colors.red : colors.orange;

  return (
    <Card onPress={onPress} testID={testID} style={styles.card}>
      <View style={[styles.statusBar, { backgroundColor: statusMeta.color }]} />
      <View style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="headline" numberOfLines={1}>
            {account.customerName}
          </AppText>
          <AppText variant="footnote" color="secondaryLabel" numberOfLines={1}>
            #{account.accountNumber} · {account.area}
          </AppText>
        </View>
        <View style={styles.amount}>
          <AppText variant="headline" tabular>
            {formatPKR(account.outstanding.total)}
          </AppText>
          <AppText variant="caption" weight="semibold" tint={overdueColor}>
            {account.monthsOverdue} months due
          </AppText>
        </View>
      </View>
      <View style={styles.tags}>
        <Tag label={statusMeta.label} color={statusMeta.color} />
        {lastOutcome ? (
          <Tag
            label={lastOutcome.label}
            color={lastOutcome.color}
            icon={lastOutcome.icon}
          />
        ) : null}
        {view.isBrokenPromise ? (
          <Tag
            label="Broken promise"
            color={colors.red}
            icon={CircleExclamationPoint}
          />
        ) : null}
        <View style={styles.distance}>
          {account.location ? (
            <>
              <Navigation
                size={12}
                color={colors.secondaryLabel}
                strokeWidth={2.4}
              />
              <AppText variant="caption" color="secondaryLabel" tabular>
                {formatDistance(distance)}
              </AppText>
            </>
          ) : (
            <>
              <MapPinOff
                size={12}
                color={colors.tertiaryLabel}
                strokeWidth={2.4}
              />
              <AppText variant="caption" color="tertiaryLabel">
                No pin
              </AppText>
            </>
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: SPACING.md, overflow: 'hidden', paddingLeft: SPACING.lg + 4 },
  statusBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  row: { flexDirection: 'row', gap: SPACING.md },
  flex: { flex: 1, gap: 2 },
  amount: { alignItems: 'flex-end', gap: 2 },
  tags: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  distance: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
