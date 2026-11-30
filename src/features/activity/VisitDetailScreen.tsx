import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, RefreshCw } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { NavBar } from '../../components/Headers';
import { EmptyState } from '../../components/Feedback';
import { useTheme } from '../../theme/ThemeProvider';
import { withAlpha } from '../../theme/colors';
import { SPACING } from '../../theme/tokens';
import { formatDateTime } from '../../utils/dates';
import type { RootScreenProps } from '../../app/navigation/types';
import { useVisitRecords } from '../accounts/use-accounts';
import { useOutboxStore } from '../sync/outbox-store';
import { syncNow } from '../sync/sync-service';
import { syncVisual } from '../visits/outcome-meta';
import { VisitSummary } from '../visits/VisitSummary';

export function VisitDetailScreen({
  navigation,
  route,
}: RootScreenProps<'VisitDetail'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const record = useVisitRecords().find(
    r => r.visit.id === route.params.visitId,
  );
  const entry = useOutboxStore(s => s.entries[route.params.visitId]);

  if (!record) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <NavBar title="Visit" />
        <EmptyState
          icon={ClipboardList}
          title="Visit not found"
          message="This visit is no longer available on this device."
        />
      </View>
    );
  }

  const sync = syncVisual(record.syncStatus, colors);
  const retry = () => {
    useOutboxStore.getState().retryNow(record.visit.id);
    syncNow({ force: true });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <NavBar title="Visit details" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SPACING.xxl },
        ]}
      >
        <Card
          style={[styles.sync, { backgroundColor: withAlpha(sync.color, 0.1) }]}
          elevated={false}
        >
          <View style={[styles.dot, { backgroundColor: sync.color }]} />
          <View style={styles.flex}>
            <AppText variant="headline" tint={sync.color}>
              {sync.label}
            </AppText>
            <AppText variant="footnote" color="secondaryLabel">
              {record.syncStatus === 'synced'
                ? entry?.syncedAt
                  ? `Uploaded ${formatDateTime(entry.syncedAt)}`
                  : 'On the server'
                : record.syncError ?? 'Waiting for a connection to upload.'}
            </AppText>
          </View>
          {record.syncStatus === 'failed' || record.syncStatus === 'pending' ? (
            <Button
              title="Retry"
              icon={RefreshCw}
              size="sm"
              variant="tinted"
              fullWidth={false}
              onPress={retry}
            />
          ) : null}
        </Card>
        <VisitSummary visit={record.visit} />
        {record.account ? (
          <Button
            title="Open account"
            variant="tinted"
            onPress={() =>
              navigation.navigate('AccountDetail', {
                accountId: record.visit.accountId,
              })
            }
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1, gap: 2 },
  content: { padding: SPACING.lg, gap: SPACING.xl },
  sync: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
