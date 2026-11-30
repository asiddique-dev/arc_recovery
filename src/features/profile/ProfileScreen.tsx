import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  CloudUpload,
  Database,
  Info,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { ListGroup, ListRow } from '../../components/ListGroup';
import { Avatar } from '../../components/Misc';
import { ConfirmSheet } from '../../components/Sheet';
import { NavBar } from '../../components/Headers';
import { toast } from '../../components/Toast';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { ENV, isDemoMode } from '../../config/env';
import { api } from '../../services/api';
import { clearEvidence } from '../../services/files';
import { logger } from '../../services/logger';
import { formatRelative } from '../../utils/dates';
import { queryClient, queryKeys } from '../../app/query-client';
import type { RootScreenProps } from '../../app/navigation/types';
import { useAgent, useAuthStore } from '../auth/auth-store';
import { selectPendingCount, useOutboxStore } from '../sync/outbox-store';
import { syncNow } from '../sync/sync-service';
import { useDraftStore } from '../visits/draft-store';

export function ProfileScreen(_props: RootScreenProps<'Profile'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const agent = useAgent();
  const signOut = useAuthStore(s => s.signOut);
  const pending = useOutboxStore(selectPendingCount);
  const lastSyncAt = useOutboxStore(s => s.lastSyncAt);
  const [isLogoutOpen, setLogoutOpen] = useState(false);
  const [isResetOpen, setResetOpen] = useState(false);
  const [isSyncing, setSyncing] = useState(false);
  const [isResetting, setResetting] = useState(false);

  if (!agent) {
    return null;
  }

  const sync = async () => {
    setSyncing(true);
    await syncNow({ force: true });
    setSyncing(false);
    const remaining = selectPendingCount(useOutboxStore.getState());
    if (remaining === 0) {
      toast.success('All visits uploaded');
    } else {
      toast.offline(
        'Some visits are still waiting',
        'They will upload automatically when the connection is back.',
      );
    }
  };

  const resetDemo = async () => {
    setResetting(true);
    try {
      await api.resetDemoData?.();
      useOutboxStore.getState().clearAll();
      useDraftStore.getState().clearAll();
      await clearEvidence();
      await queryClient.invalidateQueries({ queryKey: queryKeys.assignments });
      toast.success(
        'Demo data restored',
        'All accounts are back to their original state.',
      );
    } catch (err) {
      logger.error('Demo reset failed', { err });
      toast.error('Reset failed', 'Please try again.');
    } finally {
      setResetting(false);
      setResetOpen(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <NavBar title="Profile" backLabel="Close" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SPACING.xxl },
        ]}
      >
        <View style={styles.identity}>
          <Avatar name={agent.name} size={84} />
          <AppText variant="title2">{agent.name}</AppText>
          <AppText variant="subhead" color="secondaryLabel">
            {agent.email}
          </AppText>
        </View>

        <ListGroup header="Field agent">
          <ListRow
            icon={BadgeCheck}
            iconColor={colors.tint}
            title="Employee code"
            value={agent.employeeCode}
          />
          <ListRow
            icon={MapPin}
            iconColor={colors.red}
            title="Zone"
            value={agent.zone}
          />
          <ListRow
            icon={Phone}
            iconColor={colors.green}
            title="Phone"
            value={agent.phone}
          />
          <ListRow
            icon={Target}
            iconColor={colors.orange}
            title="Daily target"
            value={`${agent.dailyTarget} visits`}
          />
        </ListGroup>

        <ListGroup
          header="Sync"
          footer="Visits are saved on this phone first and uploaded automatically whenever you’re online."
        >
          <ListRow
            icon={CloudUpload}
            iconColor={pending > 0 ? colors.orange : colors.green}
            title={
              pending > 0
                ? `${pending} waiting to upload`
                : 'Everything uploaded'
            }
            subtitle={
              lastSyncAt
                ? `Last upload ${formatRelative(lastSyncAt)}`
                : 'No uploads yet'
            }
          />
          <ListRow
            testID="sync-now"
            icon={RefreshCw}
            iconColor={colors.tint}
            title={isSyncing ? 'Syncing…' : 'Sync now'}
            onPress={isSyncing ? undefined : sync}
          />
        </ListGroup>

        <ListGroup header="About">
          <ListRow
            icon={Info}
            iconColor={colors.gray}
            title="Version"
            value={ENV.APP_VERSION}
          />
          <ListRow
            icon={isDemoMode ? Sparkles : Database}
            iconColor={isDemoMode ? colors.purple : colors.teal}
            title="Data source"
            value={isDemoMode ? 'Demo (offline mock)' : 'Live server'}
          />
          {isDemoMode ? (
            <ListRow
              icon={RefreshCw}
              iconColor={colors.indigo}
              title="Reset demo data"
              onPress={() => setResetOpen(true)}
            />
          ) : null}
        </ListGroup>

        <ListGroup>
          <ListRow
            testID="logout"
            icon={LogOut}
            iconColor={colors.red}
            title="Sign out"
            destructive
            onPress={() => setLogoutOpen(true)}
            showChevron={false}
          />
        </ListGroup>
      </ScrollView>

      <ConfirmSheet
        visible={isLogoutOpen}
        title="Sign out?"
        message={
          pending > 0
            ? `${pending} visit${
                pending === 1 ? ' hasn’t' : 's haven’t'
              } uploaded yet. They stay on this phone and upload after you sign in again.`
            : 'You’ll need your email and password to sign in again.'
        }
        confirmLabel="Sign out"
        destructive
        onConfirm={() => {
          setLogoutOpen(false);
          signOut();
        }}
        onCancel={() => setLogoutOpen(false)}
      />
      <ConfirmSheet
        visible={isResetOpen}
        title="Reset demo data?"
        message="Clears all recorded visits, drafts and photos on this phone and restores the original demo accounts."
        confirmLabel="Reset demo"
        destructive
        loading={isResetting}
        onConfirm={resetDemo}
        onCancel={() => setResetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: SPACING.lg, gap: SPACING.xxl },
  identity: { alignItems: 'center', gap: SPACING.xs, marginTop: SPACING.sm },
});
