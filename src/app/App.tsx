import React, { useEffect, useMemo } from 'react';
import { StatusBar } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type Theme as NavTheme,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import BootSplash from 'react-native-bootsplash';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ToastHost } from '../components/Toast';
import { useAuthStore } from '../features/auth/auth-store';
import { startSyncEngine } from '../features/sync/sync-service';
import { useLocationStore } from '../features/accounts/location-store';
import { logger } from '../services/logger';
import { queryClient } from './query-client';
import { RootNavigator } from './navigation/RootNavigator';

function useBootstrap() {
  const status = useAuthStore(s => s.status);

  useEffect(() => {
    useAuthStore
      .getState()
      .bootstrap()
      .catch(err => logger.error('Bootstrap failed', { err }))
      .finally(() => {
        BootSplash.hide({ fade: true }).catch(err =>
          logger.warn('Splash hide failed', { err }),
        );
      });
  }, []);

  useEffect(() => {
    if (status !== 'signedIn') {
      return;
    }
    useLocationStore.getState().refresh();
    return startSyncEngine();
  }, [status]);

  return status;
}

function AppShell() {
  const { colors, isDark } = useTheme();
  const status = useBootstrap();

  const navTheme = useMemo<NavTheme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.tint,
        background: colors.background,
        card: colors.surface,
        text: colors.label,
        border: colors.separator,
      },
    };
  }, [isDark, colors]);

  if (status === 'loading') {
    return null; // Native splash is still covering the screen.
  }

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <NavigationContainer theme={navTheme}>
        <RootNavigator />
      </NavigationContainer>
      <ToastHost />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <AppShell />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
