import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { InfoRow } from '../../components/ListGroup';
import { Divider } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { withAlpha } from '../../theme/colors';
import { RADII, SPACING } from '../../theme/tokens';
import type { Account } from '../../domain/types';
import { formatMonth, formatShortDate } from '../../utils/dates';
import { formatPKR } from '../../utils/format';

export function OutstandingCard({ account }: { account: Account }) {
  const { colors } = useTheme();
  const { outstanding } = account;
  return (
    <Card style={styles.gap}>
      <View style={styles.totalRow}>
        <View>
          <AppText
            variant="footnote"
            weight="semibold"
            color="secondaryLabel"
            uppercase
          >
            Total outstanding
          </AppText>
          <AppText
            variant="largeTitle"
            tabular
            tint={outstanding.total > 0 ? colors.red : colors.green}
          >
            {formatPKR(outstanding.total)}
          </AppText>
        </View>
        <View
          style={[
            styles.overdue,
            { backgroundColor: withAlpha(colors.red, 0.12) },
          ]}
        >
          <AppText variant="title3" tint={colors.red} tabular align="center">
            {account.monthsOverdue}
          </AppText>
          <AppText variant="caption2" tint={colors.red} align="center">
            MONTHS
          </AppText>
        </View>
      </View>
      <Divider />
      <View>
        <InfoRow
          label="Current bill"
          value={formatPKR(outstanding.currentBill)}
        />
        <InfoRow label="Arrears" value={formatPKR(outstanding.arrears)} />
        <InfoRow
          label="Late surcharge"
          value={formatPKR(outstanding.surcharge)}
        />
        <InfoRow
          label="Bill due date"
          value={formatShortDate(account.dueDate)}
        />
        <InfoRow
          label="Last payment"
          value={
            account.lastPayment
              ? `${formatPKR(account.lastPayment.amount)} · ${formatShortDate(
                  account.lastPayment.date,
                )}`
              : 'No record'
          }
        />
      </View>
    </Card>
  );
}

export function BillHistory({ account }: { account: Account }) {
  const { colors } = useTheme();
  return (
    <Card style={styles.gap}>
      <AppText variant="headline">Last 6 bills</AppText>
      <View style={styles.months}>
        {account.billHistory.map(month => {
          const color = month.paid ? colors.green : colors.red;
          return (
            <View key={month.month} style={styles.month}>
              <View
                style={[
                  styles.monthBar,
                  { backgroundColor: withAlpha(color, 0.16) },
                ]}
              >
                <View
                  style={[
                    styles.monthFill,
                    {
                      backgroundColor: color,
                      height: month.paid ? '100%' : '35%',
                    },
                  ]}
                />
              </View>
              <AppText variant="caption2" color="secondaryLabel">
                {formatMonth(month.month)}
              </AppText>
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        <View style={[styles.dot, { backgroundColor: colors.green }]} />
        <AppText variant="caption" color="secondaryLabel">
          Paid
        </AppText>
        <View
          style={[
            styles.dot,
            { backgroundColor: colors.red, marginLeft: SPACING.md },
          ]}
        />
        <AppText variant="caption" color="secondaryLabel">
          Unpaid
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  gap: { gap: SPACING.md },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overdue: { width: 64, paddingVertical: SPACING.sm, borderRadius: RADII.md },
  months: { flexDirection: 'row', justifyContent: 'space-between' },
  month: { alignItems: 'center', gap: 6 },
  monthBar: {
    width: 30,
    height: 54,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  monthFill: { width: '100%', borderRadius: 8 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
