import NetInfo from '@react-native-community/netinfo';
import { DEMO_CREDENTIALS } from '../../../config/env';
import type { Account, Agent, Session, Visit } from '../../../domain/types';
import { uuidV4 } from '../../../utils/ids';
import { readJSON, writeJSON } from '../../storage';
import { logger } from '../../logger';
import { ApiError } from '../errors';
import type { RecoveryApi, SubmitVisitResult } from '../types';
import {
  createSeedDatabase,
  DEMO_AGENT,
  DEMO_DB_VERSION,
  type DemoDatabase,
} from './seed-data';

const DB_KEY = 'demo.db';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MIN_LATENCY_MS = 450;
const MAX_LATENCY_MS = 950;

function latency(): Promise<void> {
  const ms = MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS);
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** The demo backend honours real connectivity so the offline queue can be demonstrated. */
async function assertOnline(): Promise<void> {
  const state = await NetInfo.fetch();
  if (state.isConnected === false) {
    throw new ApiError('network');
  }
}

/** The visit pin becomes the registered location when none exists or the old one was wrong. */
function applyPinnedLocation(db: DemoDatabase, visit: Visit): DemoDatabase {
  const accounts = db.accounts.map(account => {
    const shouldUpdate =
      account.id === visit.accountId &&
      (account.location == null || visit.details.outcome === 'wrong_location');
    return shouldUpdate
      ? {
          ...account,
          location: {
            latitude: visit.location.latitude,
            longitude: visit.location.longitude,
          },
        }
      : account;
  });
  return { ...db, accounts };
}

/** Applies the server-side effect of a visit (pin capture, collected payments reduce dues). */
function applyVisitEffects(original: DemoDatabase, visit: Visit): DemoDatabase {
  const db = applyPinnedLocation(original, visit);
  if (visit.details.outcome !== 'payment_collected') {
    return db;
  }
  const paid = visit.details.amount;
  const accounts = db.accounts.map(account => {
    if (account.id !== visit.accountId) {
      return account;
    }
    // Payments settle surcharge, then arrears, then the current bill.
    let remaining = paid;
    const surcharge = Math.max(0, account.outstanding.surcharge - remaining);
    remaining = Math.max(0, remaining - account.outstanding.surcharge);
    const arrears = Math.max(0, account.outstanding.arrears - remaining);
    remaining = Math.max(0, remaining - account.outstanding.arrears);
    const currentBill = Math.max(
      0,
      account.outstanding.currentBill - remaining,
    );
    return {
      ...account,
      outstanding: {
        currentBill,
        arrears,
        surcharge,
        total: currentBill + arrears + surcharge,
      },
      lastPayment: { date: visit.createdAt.slice(0, 10), amount: paid },
    };
  });
  return { ...db, accounts };
}

export class DemoRecoveryApi implements RecoveryApi {
  private loadDb(): DemoDatabase {
    const stored = readJSON<DemoDatabase>(DB_KEY);
    if (stored && stored.version === DEMO_DB_VERSION) {
      return stored;
    }
    const fresh = createSeedDatabase();
    writeJSON(DB_KEY, fresh);
    return fresh;
  }

  private saveDb(db: DemoDatabase): void {
    writeJSON(DB_KEY, db);
  }

  async login(email: string, password: string): Promise<Session> {
    await latency();
    const isValid =
      email.trim().toLowerCase() === DEMO_CREDENTIALS.email &&
      password === DEMO_CREDENTIALS.password;
    if (!isValid) {
      throw new ApiError('invalid_credentials', { status: 401 });
    }
    this.loadDb();
    return {
      token: `demo.${uuidV4()}`,
      expiresAt: Date.now() + SESSION_TTL_MS,
      agent: DEMO_AGENT,
    };
  }

  async logout(): Promise<void> {
    await latency();
  }

  async getAgent(): Promise<Agent> {
    await latency();
    return DEMO_AGENT;
  }

  async getAssignments(): Promise<Account[]> {
    await latency();
    const db = this.loadDb();
    const byAccount = new Map<string, Visit[]>();
    db.visits.forEach(visit => {
      byAccount.set(visit.accountId, [
        ...(byAccount.get(visit.accountId) ?? []),
        visit,
      ]);
    });
    return db.accounts.map(account => ({
      ...account,
      visits: (byAccount.get(account.id) ?? []).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    }));
  }

  async submitVisit(visit: Visit): Promise<SubmitVisitResult> {
    await assertOnline();
    await latency();
    const db = this.loadDb();
    const existing = db.visits.find(v => v.id === visit.id);
    if (existing) {
      logger.info('Duplicate visit upload ignored (idempotent)', {
        visitId: visit.id,
      });
      return {
        serverId: `srv-${visit.id.slice(0, 8)}`,
        receivedAt: existing.createdAt,
      };
    }
    if (!db.accounts.some(a => a.id === visit.accountId)) {
      throw new ApiError('validation', {
        status: 422,
        message: 'This account is no longer assigned to you.',
      });
    }
    // Server keeps metadata only; photo binaries would be uploaded to storage.
    const stored: Visit = {
      ...visit,
      photos: visit.photos.map(p => ({ ...p })),
    };
    this.saveDb(
      applyVisitEffects({ ...db, visits: [...db.visits, stored] }, stored),
    );
    return {
      serverId: `srv-${visit.id.slice(0, 8)}`,
      receivedAt: new Date().toISOString(),
    };
  }

  async resetDemoData(): Promise<void> {
    await latency();
    this.saveDb(createSeedDatabase());
  }
}
