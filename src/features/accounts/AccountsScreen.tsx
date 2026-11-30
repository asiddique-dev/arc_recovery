import React, { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowUpDown,
  Check,
  List,
  Map as MapIcon,
  Search,
  SearchX,
  X,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { TextField } from '../../components/TextField';
import { SegmentedControl } from '../../components/SegmentedControl';
import { PressableScale } from '../../components/PressableScale';
import { Sheet } from '../../components/Sheet';
import { EmptyState, SkeletonCard } from '../../components/Feedback';
import { OfflineBanner } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { RADII, SPACING } from '../../theme/tokens';
import { toUserMessage } from '../../services/api';
import type { TabScreenProps } from '../../app/navigation/types';
import { AccountCard } from './AccountCard';
import { AccountsMap } from './AccountsMap';
import {
  countByStatus,
  filterAccounts,
  SORT_OPTIONS,
  type AccountFilter,
  type AccountSort,
} from './accounts-filter';
import { useAccountViews, type AccountView } from './use-accounts';
import { useLocationStore } from './location-store';

type ViewMode = 'list' | 'map';

function ListSeparator() {
  return <View style={styles.separator} />;
}

export function AccountsScreen({ navigation }: TabScreenProps<'Accounts'>) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { views, query } = useAccountViews();
  const [filter, setFilter] = useState<AccountFilter>('all');
  const [sort, setSort] = useState<AccountSort>('nearest');
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<ViewMode>('list');
  const [isSortOpen, setSortOpen] = useState(false);

  const counts = useMemo(() => countByStatus(views), [views]);
  const visible = useMemo(
    () => filterAccounts(views, filter, search, sort),
    [views, filter, search, sort],
  );
  const open = (accountId: string) =>
    navigation.navigate('AccountDetail', { accountId });

  const refresh = () => {
    useLocationStore.getState().refresh({ force: true });
    query.refetch();
  };

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
      <View style={styles.titleRow}>
        <AppText variant="largeTitle">Accounts</AppText>
        <View style={styles.titleActions}>
          <PressableScale
            testID="sort-button"
            accessibilityLabel="Sort accounts"
            haptic="selection"
            onPress={() => setSortOpen(true)}
            style={[styles.roundButton, { backgroundColor: colors.fill }]}
          >
            <ArrowUpDown size={19} color={colors.tint} strokeWidth={2.4} />
          </PressableScale>
          <PressableScale
            testID="toggle-map"
            accessibilityLabel={mode === 'list' ? 'Show map' : 'Show list'}
            haptic="selection"
            onPress={() => setMode(m => (m === 'list' ? 'map' : 'list'))}
            style={[
              styles.roundButton,
              { backgroundColor: mode === 'map' ? colors.tint : colors.fill },
            ]}
          >
            {mode === 'list' ? (
              <MapIcon size={19} color={colors.tint} strokeWidth={2.4} />
            ) : (
              <List size={19} color={colors.onTint} strokeWidth={2.4} />
            )}
          </PressableScale>
        </View>
      </View>
      <TextField
        testID="accounts-search"
        icon={Search}
        placeholder="Account no., name or address"
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
        returnKeyType="search"
        accessory={
          search ? (
            <PressableScale
              accessibilityLabel="Clear search"
              haptic="selection"
              onPress={() => setSearch('')}
              hitSlop={10}
            >
              <View
                style={[styles.clear, { backgroundColor: colors.fillStrong }]}
              >
                <X size={12} color={colors.surface} strokeWidth={3} />
              </View>
            </PressableScale>
          ) : null
        }
      />
      <SegmentedControl
        value={filter}
        onChange={setFilter}
        segments={[
          { value: 'all', label: 'All', count: counts.all },
          { value: 'pending', label: 'Pending', count: counts.pending },
          { value: 'follow_up', label: 'Follow-up', count: counts.follow_up },
          { value: 'visited', label: 'Visited', count: counts.visited },
        ]}
      />
      <OfflineBanner />
    </View>
  );

  const renderEmpty = () => {
    if (query.isLoading) {
      return (
        <View>
          {[0, 1, 2, 3].map(i => (
            <SkeletonCard key={i} />
          ))}
        </View>
      );
    }
    if (query.isError) {
      return (
        <EmptyState
          icon={SearchX}
          title="Couldn’t load accounts"
          message={toUserMessage(query.error)}
          actionLabel="Try again"
          onAction={refresh}
          color={colors.red}
        />
      );
    }
    return (
      <EmptyState
        icon={SearchX}
        title="No matching accounts"
        message={
          search
            ? `Nothing matches “${search}”. Check the account number and try again.`
            : 'No accounts in this list right now.'
        }
        actionLabel={search || filter !== 'all' ? 'Clear filters' : undefined}
        onAction={() => {
          setSearch('');
          setFilter('all');
        }}
      />
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {header}
      {mode === 'map' ? (
        <Animated.View
          entering={FadeIn.duration(250)}
          style={[styles.mapWrap, shadows.card]}
        >
          <AccountsMap views={visible} onOpen={open} />
        </Animated.View>
      ) : (
        <Animated.FlatList<AccountView>
          data={visible}
          keyExtractor={v => v.account.id}
          renderItem={({ item, index }) => (
            <Animated.View layout={LinearTransition.springify().damping(20)}>
              <AccountCard
                view={item}
                onPress={() => open(item.account.id)}
                testID={`account-card-${index}`}
              />
            </Animated.View>
          )}
          ItemSeparatorComponent={ListSeparator}
          ListEmptyComponent={renderEmpty}
          ListHeaderComponent={
            visible.length > 0 ? (
              <AppText
                variant="footnote"
                color="secondaryLabel"
                style={styles.resultCount}
              >
                {visible.length} accounts ·{' '}
                {SORT_OPTIONS.find(o => o.value === sort)?.label}
              </AppText>
            ) : undefined
          }
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={refresh}
              tintColor={colors.tint}
              colors={[colors.tint]}
            />
          }
        />
      )}

      <Sheet
        visible={isSortOpen}
        onClose={() => setSortOpen(false)}
        title="Sort accounts"
      >
        <View style={[styles.sortList, { backgroundColor: colors.background }]}>
          {SORT_OPTIONS.map((option, i) => (
            <PressableScale
              key={option.value}
              testID={`sort-${option.value}`}
              haptic="selection"
              onPress={() => {
                setSort(option.value);
                setSortOpen(false);
              }}
              style={[
                styles.sortRow,
                i > 0 && {
                  borderTopColor: colors.separator,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <AppText variant="body">{option.label}</AppText>
              {sort === option.value ? (
                <Check size={20} color={colors.tint} strokeWidth={2.6} />
              ) : null}
            </PressableScale>
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleActions: { flexDirection: 'row', gap: SPACING.sm },
  roundButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clear: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    flexGrow: 1,
  },
  separator: { height: SPACING.md },
  resultCount: { marginBottom: SPACING.sm, marginLeft: SPACING.xs },
  mapWrap: {
    flex: 1,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    borderRadius: RADII.lg,
  },
  sortList: { borderRadius: RADII.lg, overflow: 'hidden' },
  sortRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
  },
});
