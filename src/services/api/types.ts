import type { Account, Agent, Session, Visit } from '../../domain/types';

export interface SubmitVisitResult {
  serverId: string;
  receivedAt: string;
}

/**
 * The only contract the UI depends on. `DemoRecoveryApi` and
 * `LiveRecoveryApi` both implement it, so switching is a config change.
 */
export interface RecoveryApi {
  login(email: string, password: string): Promise<Session>;
  logout(): Promise<void>;
  getAgent(): Promise<Agent>;
  /** Accounts assigned to the signed-in agent, each with its visit history. */
  getAssignments(): Promise<Account[]>;
  /** Idempotent on `visit.id`. */
  submitVisit(visit: Visit): Promise<SubmitVisitResult>;
  /** Demo only: restore seed data. */
  resetDemoData?(): Promise<void>;
}
