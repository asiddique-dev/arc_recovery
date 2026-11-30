import React, { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { SegmentedControl } from '../../components/SegmentedControl';
import { EmptyState } from '../../components/Feedback';
import { ConnectionPill } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { RADII, SPACING } from '../../theme/tokens';
import { getOutcome } from '../../domain/catalog';
import { formatDayLabel, isoDateKey } from '../../utils/dates';
import type { TabScreenProps } from '../../app/navigation/types';
import {
  useAccountViews,
  useVisitRecords,
  type VisitRecord,
} from '../accounts/use-accounts';
import { selectPendingCount, useOutboxStore } from '../sync/outbox-store';
import { syncNow } from '../sync/sync-service';
import { VisitRow } from './VisitRow';

type ActivityFilter = 'all' | 'met' | 'not_met' | 'unsynced';

function matches(record: VisitRecord, filter: ActivityFilter): boolean {
  switch (filter) {
    case 'met':
      return getOutcome(record.visit.details.outcome).group === 'met';
    case 'not_met':
      return getOutcome(record.visit.details.outcome).group !== 'met';
    case 'unsynced':
      return record.syncStatus !== 'synced';
    default:
      return true;
  }
}

export function ActivityScreen({ navigation }: TabScreenProps<'Activity'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const records = useVisitRecords();
  const { query } = useAccountViews();
  const pending = useOutboxStore(selectPendingCount);
  const [filter, setFilter] = useState<ActivityFilter>('all');

  const sections = useMemo(() => {
    const groups = new Map<string, VisitRecord[]>();
    records
      .filter(r => matches(r, filter))
      .forEach(r => {
        const key = isoDateKey(r.visit.createdAt);
        groups.set(key, [...(groups.get(key) ?? []), r]);
      });
    return Array.from(groups.entries()).map(([key, data]) => ({
      title: formatDayLabel(key),
      data,
    }));
  }, [records, filter]);

  const refresh = () => {
    syncNow({ force: true });
    query.refetch();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
        <View style={styles.titleRow}>
          <AppText variant="largeTitle">Activity</AppText>
          <ConnectionPill
            pending={pending}
            onPress={() => syncNow({ force: true })}
          />
        </View>
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          segments={[
            { value: 'all', label: 'All' },
            { value: 'met', label: 'Met' },
            { value: 'not_met', label: 'Not met' },
            { value: 'unsynced', label: 'Unsynced', count: pending },
          ]}
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={item => item.visit.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={refresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
        renderSectionHeader={({ section }) => (
          <AppText
            variant="footnote"
            weight="semibold"
            color="secondaryLabel"
            uppercase
            style={styles.sectionHeader}
          >
            {section.title} · {section.data.length}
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
            <VisitRow
              record={item}
              onPress={() =>
                navigation.navigate('VisitDetail', { visitId: item.visit.id })
              }
            />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={ClipboardList}
            title={
              filter === 'unsynced' ? 'Everything is uploaded' : 'No visits yet'
            }
            message={
              filter === 'unsynced'
                ? 'All recorded visits have reached the server.'
                : 'Visits you record will appear here, grouped by day.'
            }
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
    gap: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
