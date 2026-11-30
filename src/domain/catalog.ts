import type {
  ContactRelation,
  DisputeType,
  HouseNotFoundReason,
  NobodyHomeReason,
  NonPaymentReason,
  OutcomeCode,
  PaymentChannel,
  PaymentMode,
  PhotoKind,
  RefusalAction,
  ShiftedReason,
  WrongLocationIssue,
} from './types';

export interface Option<T extends string> {
  value: T;
  label: string;
}

export type OutcomeGroup = 'met' | 'not_met' | 'other';

export interface OutcomeDefinition {
  code: OutcomeCode;
  label: string;
  description: string;
  group: OutcomeGroup;
  /** Ask who was met (relation, name, phone). */
  requiresContact: boolean;
  /** Phone is mandatory (needed for follow-up reminders). */
  requiresPhone: boolean;
  /** Ask why the bill isn't being paid. */
  asksReason: boolean;
  /** Customer must sign to acknowledge the commitment. */
  requiresSignature: boolean;
  /** Remarks mandatory. */
  requiresRemarks: boolean;
  /** Counts as "not reachable" in KPIs. */
  isUnreachable: boolean;
}

export const OUTCOMES: readonly OutcomeDefinition[] = [
  {
    code: 'promise_to_pay',
    label: 'Promise to Pay',
    description: 'Customer commits to a payment date',
    group: 'met',
    requiresContact: true,
    requiresPhone: true,
    asksReason: true,
    requiresSignature: true,
    requiresRemarks: false,
    isUnreachable: false,
  },
  {
    code: 'installment_plan',
    label: 'Installment Plan',
    description: 'Split the dues into monthly payments',
    group: 'met',
    requiresContact: true,
    requiresPhone: true,
    asksReason: true,
    requiresSignature: true,
    requiresRemarks: false,
    isUnreachable: false,
  },
  {
    code: 'payment_collected',
    label: 'Payment Collected',
    description: 'Full or partial payment received now',
    group: 'met',
    requiresContact: true,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: true,
    requiresRemarks: false,
    isUnreachable: false,
  },
  {
    code: 'already_paid',
    label: 'Already Paid',
    description: 'Customer shows a paid receipt',
    group: 'met',
    requiresContact: true,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: false,
  },
  {
    code: 'refused',
    label: 'Refused to Pay',
    description: 'Customer will not pay',
    group: 'met',
    requiresContact: true,
    requiresPhone: false,
    asksReason: true,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: false,
  },
  {
    code: 'dispute',
    label: 'Bill Dispute',
    description: 'Complaint about the bill or service',
    group: 'met',
    requiresContact: true,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: false,
  },
  {
    code: 'nobody_home',
    label: 'Nobody Home',
    description: 'House locked or no answer',
    group: 'not_met',
    requiresContact: false,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: true,
  },
  {
    code: 'house_not_found',
    label: 'No House Found',
    description: 'Demolished, vacant or doesn’t exist',
    group: 'not_met',
    requiresContact: false,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: true,
  },
  {
    code: 'wrong_location',
    label: 'Wrong Location',
    description: 'Address or house number is wrong',
    group: 'not_met',
    requiresContact: false,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: true,
  },
  {
    code: 'shifted_sold',
    label: 'Shifted / Sold',
    description: 'Customer moved or property changed hands',
    group: 'not_met',
    requiresContact: false,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: false,
    isUnreachable: true,
  },
  {
    code: 'other',
    label: 'Other',
    description: 'Anything else — describe in remarks',
    group: 'other',
    requiresContact: false,
    requiresPhone: false,
    asksReason: false,
    requiresSignature: false,
    requiresRemarks: true,
    isUnreachable: false,
  },
];

const OUTCOME_INDEX = new Map(OUTCOMES.map(o => [o.code, o]));

export function getOutcome(code: OutcomeCode): OutcomeDefinition {
  const definition = OUTCOME_INDEX.get(code);
  if (!definition) {
    throw new Error(`Unknown outcome: ${code}`);
  }
  return definition;
}

export const CONTACT_RELATIONS: readonly Option<ContactRelation>[] = [
  { value: 'owner', label: 'Owner' },
  { value: 'tenant', label: 'Tenant' },
  { value: 'family', label: 'Family member' },
  { value: 'caretaker', label: 'Caretaker' },
  { value: 'other', label: 'Other' },
];

export const NON_PAYMENT_REASONS: readonly Option<NonPaymentReason>[] = [
  { value: 'financial_hardship', label: 'Financial hardship' },
  { value: 'bill_not_received', label: 'Bill not received' },
  { value: 'amount_disputed', label: 'Amount disputed' },
  { value: 'poor_supply', label: 'Poor water supply' },
  { value: 'will_pay_later', label: 'Will pay later' },
  { value: 'owner_abroad', label: 'Owner abroad / away' },
  { value: 'other', label: 'Other' },
];

export const PAYMENT_CHANNELS: readonly Option<PaymentChannel>[] = [
  { value: 'bank', label: 'Bank branch' },
  { value: 'online', label: 'Online banking' },
  { value: 'mobile_wallet', label: 'Easypaisa / JazzCash' },
  { value: 'office', label: 'ARC office' },
];

export const PAYMENT_MODES: readonly Option<PaymentMode>[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'online', label: 'Online transfer' },
];

export const REFUSAL_ACTIONS: readonly Option<RefusalAction>[] = [
  { value: 'warning_notice', label: 'Warning notice' },
  { value: 'disconnection_notice', label: 'Disconnection notice' },
  { value: 'escalate_supervisor', label: 'Escalate to supervisor' },
  { value: 'legal_notice', label: 'Legal notice' },
];

export const DISPUTE_TYPES: readonly Option<DisputeType>[] = [
  { value: 'wrong_reading', label: 'Wrong meter reading' },
  { value: 'wrong_tariff', label: 'Wrong amount / tariff' },
  { value: 'not_my_connection', label: 'Not my connection' },
  { value: 'no_supply', label: 'No water supply' },
  { value: 'other', label: 'Other' },
];

export const NOBODY_HOME_REASONS: readonly Option<NobodyHomeReason>[] = [
  { value: 'house_locked', label: 'House locked' },
  { value: 'no_answer', label: 'No one answered' },
  { value: 'only_minors', label: 'Only minors present' },
  { value: 'refused_to_open', label: 'Didn’t open the door' },
];

export const HOUSE_NOT_FOUND_REASONS: readonly Option<HouseNotFoundReason>[] = [
  { value: 'demolished', label: 'Demolished' },
  { value: 'vacant_plot', label: 'Vacant plot' },
  { value: 'under_construction', label: 'Under construction' },
  { value: 'no_such_number', label: 'No such house number' },
];

export const WRONG_LOCATION_ISSUES: readonly Option<WrongLocationIssue>[] = [
  { value: 'wrong_address', label: 'Wrong address on bill' },
  { value: 'wrong_house_number', label: 'Wrong house number' },
  { value: 'wrong_area', label: 'Wrong area / block' },
];

export const SHIFTED_REASONS: readonly Option<ShiftedReason>[] = [
  { value: 'shifted', label: 'Customer shifted' },
  { value: 'sold', label: 'Property sold' },
  { value: 'tenant_changed', label: 'Tenant changed' },
  { value: 'owner_deceased', label: 'Owner deceased' },
];

export const PHOTO_KINDS: readonly Option<PhotoKind>[] = [
  { value: 'doorstep', label: 'Doorstep' },
  { value: 'meter', label: 'Meter' },
  { value: 'bill', label: 'Bill' },
  { value: 'receipt', label: 'Receipt' },
  { value: 'other', label: 'Other' },
];

export function labelOf<T extends string>(
  options: readonly Option<T>[],
  value: T | null | undefined,
): string {
  if (value == null) {
    return '—';
  }
  return options.find(o => o.value === value)?.label ?? value;
}
