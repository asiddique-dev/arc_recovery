import type { DateKey } from '../utils/dates';
import type { LatLng } from '../utils/geo';

export interface Agent {
  id: string;
  name: string;
  email: string;
  employeeCode: string;
  zone: string;
  phone: string;
  dailyTarget: number;
}

export interface Session {
  token: string;
  /** Epoch ms. */
  expiresAt: number;
  agent: Agent;
}

export type AccountCategory = 'Domestic' | 'Commercial' | 'Industrial';

export interface OutstandingBreakdown {
  currentBill: number;
  arrears: number;
  surcharge: number;
  total: number;
}

export interface BillMonth {
  /** YYYY-MM */
  month: string;
  amount: number;
  paid: boolean;
}

export interface Account {
  id: string;
  accountNumber: string;
  customerName: string;
  guardianName: string;
  phone: string | null;
  address: string;
  area: string;
  category: AccountCategory;
  location: LatLng | null;
  outstanding: OutstandingBreakdown;
  monthsOverdue: number;
  dueDate: DateKey;
  lastPayment: { date: DateKey; amount: number } | null;
  billHistory: BillMonth[];
  /** Server-side visit history for this account, newest first. */
  visits: Visit[];
}

// ---------------------------------------------------------------- Visits

export type OutcomeCode =
  | 'promise_to_pay'
  | 'installment_plan'
  | 'payment_collected'
  | 'already_paid'
  | 'refused'
  | 'dispute'
  | 'nobody_home'
  | 'house_not_found'
  | 'wrong_location'
  | 'shifted_sold'
  | 'other';

export type ContactRelation =
  | 'owner'
  | 'tenant'
  | 'family'
  | 'caretaker'
  | 'other';

export type NonPaymentReason =
  | 'financial_hardship'
  | 'bill_not_received'
  | 'amount_disputed'
  | 'poor_supply'
  | 'will_pay_later'
  | 'owner_abroad'
  | 'other';

export type PaymentChannel = 'bank' | 'online' | 'mobile_wallet' | 'office';
export type PaymentMode = 'cash' | 'cheque' | 'online';
export type RefusalAction =
  | 'warning_notice'
  | 'disconnection_notice'
  | 'escalate_supervisor'
  | 'legal_notice';
export type DisputeType =
  | 'wrong_reading'
  | 'wrong_tariff'
  | 'not_my_connection'
  | 'no_supply'
  | 'other';
export type NobodyHomeReason =
  | 'house_locked'
  | 'no_answer'
  | 'only_minors'
  | 'refused_to_open';
export type HouseNotFoundReason =
  | 'demolished'
  | 'vacant_plot'
  | 'under_construction'
  | 'no_such_number';
export type WrongLocationIssue =
  | 'wrong_address'
  | 'wrong_house_number'
  | 'wrong_area';
export type ShiftedReason =
  | 'shifted'
  | 'sold'
  | 'tenant_changed'
  | 'owner_deceased';

export interface InstallmentLine {
  index: number;
  dueDate: DateKey;
  amount: number;
}

export type OutcomeDetails =
  | {
      outcome: 'promise_to_pay';
      promisedDate: DateKey;
      amount: number;
      isFullAmount: boolean;
      channel: PaymentChannel;
    }
  | {
      outcome: 'installment_plan';
      totalAmount: number;
      downPayment: number;
      count: number;
      firstDueDate: DateKey;
      schedule: InstallmentLine[];
      consent: boolean;
    }
  | {
      outcome: 'payment_collected';
      amount: number;
      mode: PaymentMode;
      reference: string;
      remainingBalance: number;
    }
  | {
      outcome: 'already_paid';
      paidDate: DateKey;
      amount: number;
      channel: PaymentChannel;
      reference: string;
    }
  | { outcome: 'refused'; recommendedAction: RefusalAction }
  | { outcome: 'dispute'; disputeType: DisputeType; description: string }
  | {
      outcome: 'nobody_home';
      subReason: NobodyHomeReason;
      noticeLeft: boolean;
      revisitDate: DateKey;
    }
  | { outcome: 'house_not_found'; subReason: HouseNotFoundReason }
  | {
      outcome: 'wrong_location';
      issue: WrongLocationIssue;
      correctedAddress: string;
    }
  | {
      outcome: 'shifted_sold';
      subReason: ShiftedReason;
      occupantName: string;
      occupantPhone: string;
      forwardingContact: string;
    }
  | { outcome: 'other' };

export type PhotoKind = 'doorstep' | 'meter' | 'bill' | 'receipt' | 'other';

export interface VisitPhoto {
  id: string;
  /** Local file URI on device; null for server-only history. */
  uri: string | null;
  kind: PhotoKind;
  takenAt: string;
  latitude: number | null;
  longitude: number | null;
}

export interface VisitLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  isMocked: boolean;
  capturedAt: string;
  /** Meters from the account's registered location, when one exists. */
  distanceFromRegistered: number | null;
}

export interface VisitContact {
  relation: ContactRelation;
  name: string;
  phone: string;
}

export interface SignatureData {
  /** SVG path strings in a width×height coordinate space. */
  paths: string[];
  width: number;
  height: number;
  signedAt: string;
}

export type VisitFlag =
  | 'location_mismatch'
  | 'mock_location'
  | 'needs_verification'
  | 'pending_approval';

export interface Visit {
  /** Client-generated UUID; doubles as the upload idempotency key. */
  id: string;
  accountId: string;
  accountNumber: string;
  customerName: string;
  agentId: string;
  createdAt: string;
  location: VisitLocation;
  photos: VisitPhoto[];
  details: OutcomeDetails;
  contact: VisitContact | null;
  reason: NonPaymentReason | null;
  remarks: string;
  signature: SignatureData | null;
  flags: VisitFlag[];
}

export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface OutboxEntry {
  visit: Visit;
  status: SyncStatus;
  attempts: number;
  lastError: string | null;
  /** Epoch ms before which the entry must not be retried (backoff). */
  nextAttemptAt: number;
  syncedAt: string | null;
}
