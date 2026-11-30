import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  Building,
  MapPin,
  MapPinOff,
  Navigation,
  Phone,
  PhoneOff,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Chip';
import { ListGroup, ListRow, SectionHeader } from '../../components/ListGroup';
import {
  CompactHeader,
  NavBar,
  useCollapsingTitle,
} from '../../components/Headers';
import { EmptyState } from '../../components/Feedback';
import { Divider } from '../../components/Misc';
import { PressableScale } from '../../components/PressableScale';
import { toast } from '../../components/Toast';
import { useTheme } from '../../theme/ThemeProvider';
import { RADII, SPACING } from '../../theme/tokens';
import { callNumber, openDirections } from '../../services/external';
import { formatPhone } from '../../utils/phone';
import { formatPKR } from '../../utils/format';
import type { RootScreenProps } from '../../app/navigation/types';
import { LeafletMap } from '../map/LeafletMap';
import { FollowUpRow } from '../followups/FollowUpRow';
import { VisitRow } from '../activity/VisitRow';
import { useDraft } from '../visits/draft-store';
import { useOutboxStore } from '../sync/outbox-store';
import { statusVisual } from './AccountCard';
import { BillHistory, OutstandingCard } from './AccountSections';
import { useAccountView } from './use-accounts';

const MAP_HEIGHT = 250;

function QuickAction({
  icon: Icon,
  label,
  onPress,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      haptic="light"
      onPress={onPress}
      disabled={disabled}
      style={[styles.quick, { backgroundColor: colors.surface }]}
    >
      <Icon size={22} color={colors.tint} strokeWidth={2.2} />
      <AppText variant="caption" weight="semibold" color="tint">
        {label}
      </AppText>
    </PressableScale>
  );
}

export function AccountDetailScreen({
  navigation,
  route,
}: RootScreenProps<'AccountDetail'>) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const view = useAccountView(route.params.accountId);
  const draft = useDraft(route.params.accountId);
  const outbox = useOutboxStore(s => s.entries);
  const { scrollY, onScroll } = useCollapsingTitle();

  if (!view) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <NavBar title="Account" />
        <EmptyState
          icon={MapPinOff}
          title="Account not found"
          message="It may have been reassigned. Pull to refresh the accounts list."
        />
      </View>
    );
  }

  const { account, visits, followUp, status } = view;
  const statusMeta = statusVisual(status, colors);

  const navigate = async () => {
    const opened = await openDirections(account.location, account.address);
    if (!opened) {
      toast.error(
        'No maps app found',
        'Install Google Maps to get directions.',
      );
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ height: MAP_HEIGHT + insets.top }}>
          {account.location ? (
            <LeafletMap
              style={StyleSheet.absoluteFill}
              initialCenter={account.location}
              initialZoom={16.5}
              interactive={false}
              registered={account.location}
            />
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.noMap,
                { backgroundColor: colors.fill },
              ]}
            >
              <MapPinOff size={34} color={colors.tertiaryLabel} />
              <AppText variant="subhead" color="secondaryLabel">
                No location on record — pin it during the visit
              </AppText>
            </View>
          )}
        </View>

        <Animated.View
          entering={FadeInDown.duration(450)}
          style={styles.content}
        >
          <Card style={[styles.identity, shadows.raised]}>
            <View style={styles.tags}>
              <Tag
                label={statusMeta.label}
                color={statusMeta.color}
                size="md"
              />
              <Tag label={account.category} color={colors.gray} size="md" />
              {view.isBrokenPromise ? (
                <Tag label="Broken promise" color={colors.red} size="md" />
              ) : null}
            </View>
            <AppText variant="title1">{account.customerName}</AppText>
            <AppText variant="subhead" color="secondaryLabel" selectable>
              Account #{account.accountNumber}
            </AppText>
            <AppText variant="subhead" color="secondaryLabel">
              {account.address}
            </AppText>
          </Card>

          <View style={styles.quickRow}>
            <QuickAction
              icon={account.phone ? Phone : PhoneOff}
              label={account.phone ? 'Call' : 'No phone'}
              disabled={!account.phone}
              onPress={() => account.phone && callNumber(account.phone)}
            />
            <QuickAction
              icon={Navigation}
              label="Directions"
              onPress={navigate}
            />
            <QuickAction
              icon={MapPin}
              label={account.location ? 'Pinned' : 'Not pinned'}
              onPress={() =>
                toast.info(
                  account.location
                    ? 'Registered location on file'
                    : 'No location yet',
                  account.location
                    ? `${account.location.latitude.toFixed(
                        5,
                      )}, ${account.location.longitude.toFixed(5)}`
                    : 'Your visit pin will be saved for this account.',
                )
              }
            />
          </View>

          <OutstandingCard account={account} />

          {followUp ? (
            <View>
              <SectionHeader title="Active commitment" />
              <Card padded={false}>
                <FollowUpRow
                  followUp={followUp}
                  onPress={() =>
                    navigation.navigate('VisitDetail', {
                      visitId: followUp.visit.id,
                    })
                  }
                />
              </Card>
            </View>
          ) : null}

          <BillHistory account={account} />

          <ListGroup header="Customer">
            <ListRow
              icon={User}
              iconColor={colors.indigo}
              title={account.customerName}
              subtitle={`S/O ${account.guardianName}`}
            />
            <ListRow
              icon={Phone}
              iconColor={colors.green}
              title={
                account.phone
                  ? formatPhone(account.phone)
                  : 'No phone on record'
              }
              subtitle="Mobile"
              onPress={
                account.phone ? () => callNumber(account.phone!) : undefined
              }
            />
            <ListRow
              icon={Building}
              iconColor={colors.gray}
              title={account.area}
              subtitle={`${account.category} connection`}
            />
          </ListGroup>

          <View>
            <SectionHeader title={`Visit history · ${visits.length}`} />
            <Card padded={false}>
              {visits.length === 0 ? (
                <AppText
                  variant="subhead"
                  color="secondaryLabel"
                  style={styles.empty}
                >
                  No visits recorded yet. This will be the first.
                </AppText>
              ) : (
                visits.map((visit, i) => (
                  <View key={visit.id}>
                    {i > 0 ? <Divider inset={SPACING.lg + 50} /> : null}
                    <VisitRow
                      record={{
                        visit,
                        account,
                        syncStatus: outbox[visit.id]?.status ?? 'synced',
                        syncError: outbox[visit.id]?.lastError ?? null,
                      }}
                      onPress={() =>
                        navigation.navigate('VisitDetail', {
                          visitId: visit.id,
                        })
                      }
                    />
                  </View>
                ))
              )}
            </Card>
          </View>
        </Animated.View>
      </Animated.ScrollView>

      <CompactHeader
        title={account.customerName}
        scrollY={scrollY}
        offset={MAP_HEIGHT - 60}
      />
      <NavBar transparent />

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + SPACING.md,
            backgroundColor: colors.chrome,
            borderTopColor: colors.separator,
          },
        ]}
      >
        <View style={styles.footerText}>
          <AppText variant="caption" color="secondaryLabel">
            Outstanding
          </AppText>
          <AppText variant="headline" tabular>
            {formatPKR(account.outstanding.total)}
          </AppText>
        </View>
        <Button
          testID="start-visit"
          title={draft ? 'Resume visit' : 'Start visit'}
          icon={ArrowRight}
          iconPosition="right"
          fullWidth={false}
          style={styles.footerButton}
          onPress={() =>
            navigation.navigate('VisitFlow', { accountId: account.id })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  noMap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingTop: 40,
  },
  content: { paddingHorizontal: SPACING.lg, gap: SPACING.xl, marginTop: -40 },
  identity: { gap: 4 },
  tags: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.sm,
    flexWrap: 'wrap',
  },
  quickRow: { flexDirection: 'row', gap: SPACING.md },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: SPACING.md,
    borderRadius: RADII.lg,
  },
  empty: { padding: SPACING.lg },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: { flex: 1 },
  footerButton: { paddingHorizontal: SPACING.xxl },
});
