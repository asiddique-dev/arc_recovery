import React, { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarCheck } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { SegmentedControl } from '../../components/SegmentedControl';
import { EmptyState } from '../../components/Feedback';
import { useTheme } from '../../theme/ThemeProvider';
import { RADII, SPACING } from '../../theme/tokens';
import type { FollowUp, FollowUpKind } from '../../domain/account-status';
import { formatPKR } from '../../utils/format';
import type { TabScreenProps } from '../../app/navigation/types';
import { useAccountViews, useFollowUps } from '../accounts/use-accounts';
import { FollowUpRow } from './FollowUpRow';

type KindFilter = 'all' | FollowUpKind;

interface Section {
  title: string;
  tone: 'red' | 'orange' | 'secondaryLabel';
  data: FollowUp[];
}

export function FollowUpsScreen({ navigation }: TabScreenProps<'FollowUps'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const followUps = useFollowUps();
  const { query } = useAccountViews();
  const [kind, setKind] = useState<KindFilter>('all');

  const filtered = useMemo(
    () => followUps.filter(f => kind === 'all' || f.kind === kind),
    [followUps, kind],
  );
  const sections = useMemo<Section[]>(() => {
    const overdue = filtered.filter(f => f.daysUntilDue < 0);
    const today = filtered.filter(f => f.daysUntilDue === 0);
    const upcoming = filtered.filter(f => f.daysUntilDue > 0);
    return [
      {
        title: `Overdue · ${overdue.length}`,
        tone: 'red' as const,
        data: overdue,
      },
      {
        title: `Today · ${today.length}`,
        tone: 'orange' as const,
        data: today,
      },
      {
        title: `Upcoming · ${upcoming.length}`,
        tone: 'secondaryLabel' as const,
        data: upcoming,
      },
    ].filter(s => s.data.length > 0);
  }, [filtered]);

  const promisedTotal = followUps
    .filter(f => f.kind === 'promise')
    .reduce((sum, f) => sum + (f.amount ?? 0), 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
        <AppText variant="largeTitle">Follow-ups</AppText>
        <AppText variant="subhead" color="secondaryLabel">
          {followUps.length} commitments · {formatPKR(promisedTotal)} promised
        </AppText>
        <SegmentedControl
          value={kind}
          onChange={setKind}
          segments={[
            { value: 'all', label: 'All' },
            { value: 'promise', label: 'Promises' },
            { value: 'revisit', label: 'Revisits' },
            { value: 'installment', label: 'Plans' },
          ]}
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              query.refetch();
            }}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
        renderSectionHeader={({ section }) => (
          <AppText
            variant="footnote"
            weight="semibold"
            color={section.tone}
            uppercase
            style={styles.sectionHeader}
          >
            {section.title}
          </AppText>
        )}
        renderItem={({ item, index, section }) => (
          <View
            style={[
              { backgroundColor: colors.surface },
              index === 0 && styles.first,
              index === section.data.length - 1 && styles.last,
              index > 0 && {
                borderTopColor: colors.separator,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <FollowUpRow
              followUp={item}
              onPress={() =>
                navigation.navigate('AccountDetail', {
                  accountId: item.account.id,
                })
              }
            />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={CalendarCheck}
            title="Nothing to follow up"
            message="Promises to pay, revisits and installment plans you record will appear here with their due dates."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    flexGrow: 1,
  },
  sectionHeader: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.lg,
  },
  first: { borderTopLeftRadius: RADII.lg, borderTopRightRadius: RADII.lg },
  last: { borderBottomLeftRadius: RADII.lg, borderBottomRightRadius: RADII.lg },
});
