import React, { useCallback } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  DoorClosed,
  Layers,
  PenLine,
  Route,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Card } from '../../components/Card';
import { IconTile, SectionHeader } from '../../components/ListGroup';
import { Button } from '../../components/Button';
import { Avatar, ConnectionPill, OfflineBanner } from '../../components/Misc';
import {
  CompactHeader,
  LargeTitle,
  useCollapsingTitle,
} from '../../components/Headers';
import { PressableScale } from '../../components/PressableScale';
import { Divider } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { formatDistance, formatPKR } from '../../utils/format';
import { formatRelative, greeting } from '../../utils/dates';
import type { TabScreenProps } from '../../app/navigation/types';
import { useAgent } from '../auth/auth-store';
import { useAccountViews, useFollowUps } from '../accounts/use-accounts';
import { useLocationStore } from '../accounts/location-store';
import { useOutboxStore, selectPendingCount } from '../sync/outbox-store';
import { useDraftStore } from '../visits/draft-store';
import { FollowUpRow } from '../followups/FollowUpRow';
import { VisitRow } from '../activity/VisitRow';
import { HeroCard } from './HeroCard';
import { useTodayStats } from './use-today-stats';

interface KpiProps {
  icon: LucideIcon;
  color: string;
  value: string;
  label: string;
}

function KpiTile({ icon, color, value, label }: KpiProps) {
  return (
    <Card style={styles.kpi}>
      <IconTile icon={icon} color={color} size={32} />
      <AppText variant="title3" tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="footnote" color="secondaryLabel">
        {label}
      </AppText>
    </Card>
  );
}

export function TodayScreen({ navigation }: TabScreenProps<'Today'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const agent = useAgent();
  const stats = useTodayStats();
  const followUps = useFollowUps();
  const { views, query } = useAccountViews();
  const pendingUploads = useOutboxStore(selectPendingCount);
  const drafts = useDraftStore(s => s.drafts);
  const { scrollY, onScroll } = useCollapsingTitle();

  const due = followUps.filter(f => f.daysUntilDue <= 0);
  const draftViews = Object.values(drafts)
    .map(d => ({
      draft: d,
      view: views.find(v => v.account.id === d.accountId),
    }))
    .filter(d => d.view != null);
  const firstName = agent?.name.split(' ')[0] ?? '';

  const refresh = useCallback(() => {
    useLocationStore.getState().refresh({ force: true });
    query.refetch();
  }, [query]);

  const openAccount = (accountId: string) =>
    navigation.navigate('AccountDetail', { accountId });
  const openProfile = () => navigation.navigate('Profile');

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <CompactHeader
        title="Today"
        scrollY={scrollY}
        right={
          agent ? (
            <Avatar name={agent.name} size={32} onPress={openProfile} />
          ) : null
        }
      />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={refresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
            progressViewOffset={insets.top + 40}
          />
        }
      >
        <LargeTitle
          eyebrow={format(new Date(), 'EEEE, d MMMM')}
          title={greeting()}
          subtitle={agent ? `${firstName} · ${agent.zone}` : undefined}
          right={
            agent ? (
              <Avatar name={agent.name} size={40} onPress={openProfile} />
            ) : null
          }
        />
        <View style={styles.content}>
          <View style={styles.pills}>
            <ConnectionPill pending={pendingUploads} onPress={openProfile} />
          </View>
          <OfflineBanner />

          <Animated.View entering={FadeInDown.duration(500)}>
            <HeroCard
              visits={stats.visitsToday}
              target={agent?.dailyTarget ?? 12}
              promised={stats.promisedAmount}
              collected={stats.collectedAmount}
            />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(80).duration(500)}
            style={styles.grid}
          >
            <KpiTile
              icon={CalendarCheck}
              color={colors.tint}
              value={String(followUps.filter(f => f.kind === 'promise').length)}
              label="Open promises"
            />
            <KpiTile
              icon={Layers}
              color={colors.purple}
              value={String(stats.installments)}
              label="Plans today"
            />
            <KpiTile
              icon={DoorClosed}
              color={colors.yellow}
              value={String(stats.unreachable)}
              label="Not reachable"
            />
            <KpiTile
              icon={Banknote}
              color={colors.green}
              value={String(stats.pendingCount)}
              label="Pending accounts"
            />
          </Animated.View>

          {draftViews.map(({ draft, view }) => (
            <Card
              key={draft.accountId}
              onPress={() =>
                navigation.navigate('VisitFlow', { accountId: draft.accountId })
              }
              style={styles.draft}
            >
              <IconTile icon={PenLine} color={colors.orange} size={38} />
              <View style={styles.flex}>
                <AppText variant="headline">Resume visit</AppText>
                <AppText
                  variant="footnote"
                  color="secondaryLabel"
                  numberOfLines={1}
                >
                  {view?.account.customerName} · started{' '}
                  {formatRelative(draft.startedAt)}
                </AppText>
              </View>
              <ArrowRight size={20} color={colors.tertiaryLabel} />
            </Card>
          ))}

          {stats.nextNearest ? (
            <Animated.View entering={FadeInDown.delay(140).duration(500)}>
              <SectionHeader title="Up next" />
              <Card style={styles.next}>
                <View style={styles.nextRow}>
                  <IconTile icon={Route} color={colors.teal} size={44} />
                  <View style={styles.flex}>
                    <AppText variant="headline" numberOfLines={1}>
                      {stats.nextNearest.account.customerName}
                    </AppText>
                    <AppText
                      variant="footnote"
                      color="secondaryLabel"
                      numberOfLines={1}
                    >
                      {stats.nextNearest.account.address}
                    </AppText>
                    <AppText variant="footnote" weight="semibold" color="red">
                      {formatPKR(stats.nextNearest.account.outstanding.total)}{' '}
                      due
                      {stats.nextNearest.distance != null
                        ? ` · ${formatDistance(
                            stats.nextNearest.distance,
                          )} away`
                        : ''}
                    </AppText>
                  </View>
                </View>
                <Button
                  testID="start-next-visit"
                  title="Start visit"
                  icon={ArrowRight}
                  iconPosition="right"
                  size="md"
                  onPress={() => openAccount(stats.nextNearest!.account.id)}
                />
              </Card>
            </Animated.View>
          ) : null}

          <View>
            <SectionHeader
              title={`Due today${due.length ? ` · ${due.length}` : ''}`}
              action={
                <PressableScale
                  haptic="selection"
                  onPress={() => navigation.navigate('FollowUps')}
                >
                  <AppText variant="subhead" weight="semibold" color="tint">
                    See all
                  </AppText>
                </PressableScale>
              }
            />
            <Card padded={false}>
              {due.length === 0 ? (
                <AppText
                  variant="subhead"
                  color="secondaryLabel"
                  style={styles.emptyRow}
                >
                  No promises or revisits due today.
                </AppText>
              ) : (
                due.slice(0, 4).map((f, i) => (
                  <View key={f.id}>
                    {i > 0 ? <Divider inset={SPACING.lg + 50} /> : null}
                    <FollowUpRow
                      followUp={f}
                      onPress={() => openAccount(f.account.id)}
                    />
                  </View>
                ))
              )}
            </Card>
          </View>

          {stats.recent.length > 0 ? (
            <View>
              <SectionHeader title="Recent visits" />
              <Card padded={false}>
                {stats.recent.map((r, i) => (
                  <View key={r.visit.id}>
                    {i > 0 ? <Divider inset={SPACING.lg + 50} /> : null}
                    <VisitRow
                      record={r}
                      onPress={() =>
                        navigation.navigate('VisitDetail', {
                          visitId: r.visit.id,
                        })
                      }
                    />
                  </View>
                ))}
              </Card>
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingBottom: SPACING.xxl },
  flex: { flex: 1, gap: 2 },
  content: { paddingHorizontal: SPACING.lg, gap: SPACING.xl },
  pills: { flexDirection: 'row', gap: SPACING.sm, marginTop: -SPACING.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  kpi: { width: '47.8%', gap: 6, padding: SPACING.md + 2 },
  draft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  next: { gap: SPACING.lg },
  nextRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  emptyRow: { padding: SPACING.lg },
});
