import {
  CONTACT_RELATIONS,
  DISPUTE_TYPES,
  HOUSE_NOT_FOUND_REASONS,
  labelOf,
  NOBODY_HOME_REASONS,
  PAYMENT_CHANNELS,
  PAYMENT_MODES,
  REFUSAL_ACTIONS,
  SHIFTED_REASONS,
  WRONG_LOCATION_ISSUES,
} from '../../domain/catalog';
import type {
  OutcomeDetails,
  VisitContact,
  VisitFlag,
} from '../../domain/types';
import { formatLongDate, formatShortDate } from '../../utils/dates';
import { formatPKR } from '../../utils/format';
import { formatPhone } from '../../utils/phone';

export interface DetailLine {
  label: string;
  value: string;
}

/** Human-readable lines for each outcome's structured details. */
export function describeDetails(details: OutcomeDetails): DetailLine[] {
  switch (details.outcome) {
    case 'promise_to_pay':
      return [
        { label: 'Promised date', value: formatLongDate(details.promisedDate) },
        {
          label: 'Amount',
          value: `${formatPKR(details.amount)}${
            details.isFullAmount ? ' (full)' : ' (partial)'
          }`,
        },
        {
          label: 'Will pay via',
          value: labelOf(PAYMENT_CHANNELS, details.channel),
        },
      ];
    case 'installment_plan':
      return [
        { label: 'Total scheduled', value: formatPKR(details.totalAmount) },
        {
          label: 'Down payment',
          value:
            details.downPayment > 0 ? formatPKR(details.downPayment) : 'None',
        },
        {
          label: 'Installments',
          value: `${details.count} × ~${formatPKR(
            details.schedule[0]?.amount ?? 0,
          )}`,
        },
        { label: 'First due', value: formatShortDate(details.firstDueDate) },
        { label: 'Status', value: 'Requested · pending approval' },
      ];
    case 'payment_collected':
      return [
        { label: 'Collected', value: formatPKR(details.amount) },
        { label: 'Mode', value: labelOf(PAYMENT_MODES, details.mode) },
        { label: 'Reference', value: details.reference },
        { label: 'Balance after', value: formatPKR(details.remainingBalance) },
      ];
    case 'already_paid':
      return [
        { label: 'Paid on', value: formatShortDate(details.paidDate) },
        { label: 'Amount', value: formatPKR(details.amount) },
        { label: 'Paid at', value: labelOf(PAYMENT_CHANNELS, details.channel) },
        { label: 'Reference', value: details.reference },
      ];
    case 'refused':
      return [
        {
          label: 'Recommended action',
          value: labelOf(REFUSAL_ACTIONS, details.recommendedAction),
        },
      ];
    case 'dispute':
      return [
        {
          label: 'Complaint',
          value: labelOf(DISPUTE_TYPES, details.disputeType),
        },
        { label: 'Details', value: details.description },
      ];
    case 'nobody_home':
      return [
        {
          label: 'Finding',
          value: labelOf(NOBODY_HOME_REASONS, details.subReason),
        },
        { label: 'Revisit on', value: formatLongDate(details.revisitDate) },
        { label: 'Notice left', value: details.noticeLeft ? 'Yes' : 'No' },
      ];
    case 'house_not_found':
      return [
        {
          label: 'Finding',
          value: labelOf(HOUSE_NOT_FOUND_REASONS, details.subReason),
        },
      ];
    case 'wrong_location':
      return [
        {
          label: 'Issue',
          value: labelOf(WRONG_LOCATION_ISSUES, details.issue),
        },
        { label: 'Correct address', value: details.correctedAddress },
      ];
    case 'shifted_sold':
      return [
        { label: 'Change', value: labelOf(SHIFTED_REASONS, details.subReason) },
        ...(details.occupantName
          ? [{ label: 'Occupant', value: details.occupantName }]
          : []),
        ...(details.occupantPhone
          ? [
              {
                label: 'Occupant phone',
                value: formatPhone(details.occupantPhone),
              },
            ]
          : []),
        ...(details.forwardingContact
          ? [{ label: 'Forwarding', value: details.forwardingContact }]
          : []),
      ];
    default:
      return [];
  }
}

export function describeContact(contact: VisitContact): string {
  const relation = labelOf(CONTACT_RELATIONS, contact.relation);
  return `${contact.name} · ${relation}${
    contact.phone ? ` · ${formatPhone(contact.phone)}` : ''
  }`;
}

export const FLAG_TEXT: Record<VisitFlag, string> = {
  location_mismatch: 'Pinned far from the registered address',
  mock_location: 'Mock (fake) GPS detected',
  needs_verification: 'Payment needs office verification',
  pending_approval: 'Installment plan awaits approval',
};
