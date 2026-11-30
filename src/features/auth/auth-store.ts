import { create } from 'zustand';
import { z } from 'zod';
import type { Session } from '../../domain/types';
import { api, configureHttpClient } from '../../services/api';
import {
  clearSecret,
  readSecret,
  saveSecret,
} from '../../services/secure-storage';
import { logger } from '../../services/logger';
import { queryClient } from '../../app/query-client';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthState {
  status: AuthStatus;
  session: Session | null;
  /** Set when the user was signed out by expiry (shown on the login screen). */
  notice: string | null;
  bootstrap: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: (options?: { notice?: string }) => Promise<void>;
  checkExpiry: () => void;
}

const StoredSessionSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.number(),
  agent: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    employeeCode: z.string(),
    zone: z.string(),
    phone: z.string(),
    dailyTarget: z.number(),
  }),
});

const EXPIRED_NOTICE = 'Your session expired. Please sign in again.';

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  session: null,
  notice: null,

  bootstrap: async () => {
    const raw = await readSecret();
    if (!raw) {
      set({ status: 'signedOut' });
      return;
    }
    try {
      const parsed = StoredSessionSchema.safeParse(JSON.parse(raw));
      if (!parsed.success || parsed.data.expiresAt <= Date.now()) {
        await clearSecret();
        set({
          status: 'signedOut',
          notice: parsed.success ? EXPIRED_NOTICE : null,
        });
        return;
      }
      set({ status: 'signedIn', session: parsed.data });
    } catch (err) {
      logger.error('Stored session unreadable', { err });
      await clearSecret();
      set({ status: 'signedOut' });
    }
  },

  signIn: async (email, password) => {
    const session = await api.login(email.trim(), password);
    await saveSecret(JSON.stringify(session));
    set({ status: 'signedIn', session, notice: null });
    logger.info('Signed in', { agentId: session.agent.id });
  },

  signOut: async options => {
    const wasSignedIn = get().status === 'signedIn';
    if (wasSignedIn && !options?.notice) {
      // Best effort: the local session is cleared regardless of server reachability.
      api.logout().catch(err => logger.warn('Server logout failed', { err }));
    }
    await clearSecret();
    queryClient.clear();
    set({
      status: 'signedOut',
      session: null,
      notice: options?.notice ?? null,
    });
  },

  checkExpiry: () => {
    const { session } = get();
    if (session && session.expiresAt <= Date.now()) {
      get().signOut({ notice: EXPIRED_NOTICE });
    }
  },
}));

configureHttpClient({
  getToken: () => useAuthStore.getState().session?.token ?? null,
  onUnauthorized: () => {
    useAuthStore.getState().signOut({ notice: EXPIRED_NOTICE });
  },
});

export function useAgent() {
  return useAuthStore(state => state.session?.agent ?? null);
}
