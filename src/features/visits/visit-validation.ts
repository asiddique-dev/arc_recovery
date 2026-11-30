import { z } from 'zod';
import { FIELD_RULES } from '../../config/env';
import { getOutcome } from '../../domain/catalog';
import { buildInstallmentSchedule } from '../../domain/installments';
import type {
  Account,
  Agent,
  OutcomeDetails,
  Visit,
  VisitFlag,
  VisitLocation,
} from '../../domain/types';
import { daysFromToday } from '../../utils/dates';
import { parseAmount } from '../../utils/format';
import { isValidPkMobile, normalizePhone } from '../../utils/phone';
import type { VisitDraft, WizardStep } from './draft-store';

export type FieldErrors = Record<string, string>;

const dateKey = z
  .string({ error: 'Choose a date' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date');

const dateWithin = (min: number, max: number, message: string) =>
  dateKey.refine(value => {
    const diff = daysFromToday(value);
    return diff >= min && diff <= max;
  }, message);

const money = (label: string) =>
  z
    .string({ error: `Enter the ${label}` })
    .transform(parseAmount)
    .refine(n => Number.isFinite(n) && n > 0, `Enter a valid ${label}`);

const choice = (message: string) =>
  z.string({ error: message }).min(1, message);
const text = (message: string, min = 3) =>
  z.string({ error: message }).trim().min(min, message);
const phone = z
  .string({ error: 'Enter a mobile number' })
  .refine(isValidPkMobile, 'Use format 03XX-XXXXXXX')
  .transform(normalizePhone);

function detailsSchema(outcome: VisitDraft['outcome'], account: Account) {
  const total = account.outstanding.total;
  switch (outcome) {
    case 'promise_to_pay':
      return z.object({
        promisedDate: dateWithin(
          0,
          FIELD_RULES.MAX_PROMISE_DAYS,
          `Pick a date from today to ${FIELD_RULES.MAX_PROMISE_DAYS} days ahead`,
        ),
        isFullAmount: z.boolean().default(true),
        amount: z.string().optional(),
        channel: choice('Choose how they will pay'),
      });
    case 'installment_plan':
      return z.object({
        downPayment: z.string().optional(),
        count: z
          .number()
          .int()
          .min(FIELD_RULES.MIN_INSTALLMENTS)
          .max(FIELD_RULES.MAX_INSTALLMENTS)
          .default(3),
        firstDueDate: dateWithin(
          1,
          45,
          'First installment must be within 45 days',
        ),
        consent: z.literal(true, { error: 'Customer consent is required' }),
      });
    case 'payment_collected':
      return z.object({
        amount: money('amount collected').refine(
          n => n <= total,
          'Amount exceeds the outstanding balance',
        ),
        mode: choice('Choose a payment mode'),
        reference: text('Enter the receipt / reference number', 2),
      });
    case 'already_paid':
      return z.object({
        paidDate: dateWithin(-180, 0, 'Paid date must be in the last 6 months'),
        amount: money('amount paid'),
        channel: choice('Choose where it was paid'),
        reference: text('Enter the receipt / transaction ID', 2),
      });
    case 'refused':
      return z.object({
        recommendedAction: choice('Choose a recommended action'),
      });
    case 'dispute':
      return z.object({
        disputeType: choice('Choose the dispute type'),
        description: text('Describe the complaint (min 10 characters)', 10),
      });
    case 'nobody_home':
      return z.object({
        subReason: choice('Choose what happened'),
        noticeLeft: z.boolean().default(false),
        revisitDate: dateWithin(
          0,
          FIELD_RULES.MAX_REVISIT_DAYS,
          `Pick a date from today to ${FIELD_RULES.MAX_REVISIT_DAYS} days ahead`,
        ),
      });
    case 'house_not_found':
      return z.object({ subReason: choice('Choose what you found') });
    case 'wrong_location':
      return z.object({
        issue: choice('Choose the issue'),
        correctedAddress: text(
          'Enter the correct address (min 8 characters)',
          8,
        ),
      });
    case 'shifted_sold':
      return z.object({
        subReason: choice('Choose what changed'),
        occupantName: z.string().trim().default(''),
        occupantPhone: z.string().trim().default(''),
        forwardingContact: z.string().trim().default(''),
      });
    default:
      return z.object({});
  }
}

function issuesToErrors(error: z.ZodError, prefix = ''): FieldErrors {
  const errors: FieldErrors = {};
  error.issues.forEach(issue => {
    const key = `${prefix}${String(issue.path[0] ?? 'form')}`;
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  });
  return errors;
}

function toDetails(
  draft: VisitDraft,
  account: Account,
  data: Record<string, unknown>,
): OutcomeDetails {
  const total = account.outstanding.total;
  const f = data as Record<string, never>;
  switch (draft.outcome) {
    case 'promise_to_pay': {
      const partial = parseAmount(String(draft.fields.amount ?? ''));
      const isFullAmount = f.isFullAmount !== false;
      return {
        outcome: 'promise_to_pay',
        promisedDate: f.promisedDate,
        amount: isFullAmount ? total : partial,
        isFullAmount,
        channel: f.channel,
      };
    }
    case 'installment_plan': {
      const down = parseAmount(String(draft.fields.downPayment ?? '')) || 0;
      const schedule = buildInstallmentSchedule({
        totalAmount: total,
        downPayment: down,
        count: f.count,
        firstDueDate: f.firstDueDate,
      });
      return {
        outcome: 'installment_plan',
        totalAmount: total,
        downPayment: down,
        count: f.count,
        firstDueDate: f.firstDueDate,
        schedule,
        consent: true,
      };
    }
    case 'payment_collected':
      return {
        outcome: 'payment_collected',
        amount: f.amount,
        mode: f.mode,
        reference: f.reference,
        remainingBalance: Math.max(0, total - Number(f.amount)),
      };
    case 'already_paid':
      return {
        outcome: 'already_paid',
        paidDate: f.paidDate,
        amount: f.amount,
        channel: f.channel,
        reference: f.reference,
      };
    case 'refused':
      return { outcome: 'refused', recommendedAction: f.recommendedAction };
    case 'dispute':
      return {
        outcome: 'dispute',
        disputeType: f.disputeType,
        description: f.description,
      };
    case 'nobody_home':
      return {
        outcome: 'nobody_home',
        subReason: f.subReason,
        noticeLeft: f.noticeLeft,
        revisitDate: f.revisitDate,
      };
    case 'house_not_found':
      return { outcome: 'house_not_found', subReason: f.subReason };
    case 'wrong_location':
      return {
        outcome: 'wrong_location',
        issue: f.issue,
        correctedAddress: f.correctedAddress,
      };
    case 'shifted_sold':
      return {
        outcome: 'shifted_sold',
        subReason: f.subReason,
        occupantName: f.occupantName,
        occupantPhone: f.occupantPhone,
        forwardingContact: f.forwardingContact,
      };
    default:
      return { outcome: 'other' };
  }
}

function extraRuleErrors(draft: VisitDraft, account: Account): FieldErrors {
  const errors: FieldErrors = {};
  const total = account.outstanding.total;
  if (
    draft.outcome === 'promise_to_pay' &&
    draft.fields.isFullAmount === false
  ) {
    const amount = parseAmount(String(draft.fields.amount ?? ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.amount = 'Enter the promised amount';
    } else if (amount > total) {
      errors.amount = 'Amount exceeds the outstanding balance';
    }
  }
  if (draft.outcome === 'installment_plan') {
    const down = parseAmount(String(draft.fields.downPayment ?? ''));
    if (Number.isFinite(down) && down >= total) {
      errors.downPayment = 'Down payment must be less than the total due';
    }
  }
  if (
    draft.outcome === 'shifted_sold' &&
    draft.fields.occupantPhone &&
    !isValidPkMobile(draft.fields.occupantPhone)
  ) {
    errors.occupantPhone = 'Use format 03XX-XXXXXXX';
  }
  return errors;
}

function validateContactAndReason(draft: VisitDraft): FieldErrors {
  if (!draft.outcome) {
    return {};
  }
  const def = getOutcome(draft.outcome);
  const errors: FieldErrors = {};
  if (def.requiresContact) {
    if (!draft.contact.relation) {
      errors['contact.relation'] = 'Who did you meet?';
    }
    if (draft.contact.name.trim().length < 3) {
      errors['contact.name'] = 'Enter their name';
    }
    const hasPhone = draft.contact.phone.trim().length > 0;
    if (def.requiresPhone && !hasPhone) {
      errors['contact.phone'] = 'Mobile number is required for follow-up';
    } else if (hasPhone && !phone.safeParse(draft.contact.phone).success) {
      errors['contact.phone'] = 'Use format 03XX-XXXXXXX';
    }
  }
  if (def.asksReason && !draft.reason) {
    errors.reason = 'Why hasn’t the bill been paid?';
  }
  if (def.requiresRemarks && draft.remarks.trim().length < 10) {
    errors.remarks = 'Describe what happened (min 10 characters)';
  }
  return errors;
}

export function validateDetails(
  draft: VisitDraft,
  account: Account,
): { errors: FieldErrors; details: OutcomeDetails | null } {
  const parsed = detailsSchema(draft.outcome, account).safeParse(draft.fields);
  const errors = {
    ...validateContactAndReason(draft),
    ...(parsed.success ? {} : issuesToErrors(parsed.error)),
    ...extraRuleErrors(draft, account),
  };
  if (Object.keys(errors).length > 0 || !parsed.success) {
    return { errors, details: null };
  }
  return { errors, details: toDetails(draft, account, parsed.data) };
}

export function validateStep(
  step: WizardStep,
  draft: VisitDraft,
  account: Account,
): FieldErrors {
  switch (step) {
    case 0:
      return draft.location
        ? {}
        : { location: 'Confirm the pinned location to continue' };
    case 1:
      return draft.photos.some(p => p.kind === 'doorstep')
        ? {}
        : { photos: 'A doorstep photo is required' };
    case 2:
      return draft.outcome
        ? {}
        : { outcome: 'Choose what happened at this visit' };
    case 3:
      return validateDetails(draft, account).errors;
    case 4: {
      const needsSignature = draft.outcome
        ? getOutcome(draft.outcome).requiresSignature
        : false;
      return needsSignature && !draft.signature
        ? { signature: 'Customer signature is required' }
        : {};
    }
  }
}

function deriveFlags(draft: VisitDraft): VisitFlag[] {
  const flags: VisitFlag[] = [];
  const distance = draft.location?.distanceFromRegistered;
  if (distance != null && distance > FIELD_RULES.LOCATION_MISMATCH_METERS) {
    flags.push('location_mismatch');
  }
  if (draft.location?.isMocked) {
    flags.push('mock_location');
  }
  if (draft.outcome === 'already_paid') {
    flags.push('needs_verification');
  }
  if (draft.outcome === 'installment_plan') {
    flags.push('pending_approval');
  }
  return flags;
}

/** Assembles a Visit from an already-validated draft (also used for the review preview). */
export function assembleVisit(
  draft: VisitDraft,
  account: Account,
  agent: Agent,
  details: OutcomeDetails,
  location: VisitLocation,
): Visit {
  const def = getOutcome(details.outcome);
  return {
    id: draft.id,
    accountId: account.id,
    accountNumber: account.accountNumber,
    customerName: account.customerName,
    agentId: agent.id,
    createdAt: new Date().toISOString(),
    location,
    photos: draft.photos,
    details,
    contact:
      def.requiresContact && draft.contact.relation
        ? {
            relation: draft.contact.relation,
            name: draft.contact.name.trim(),
            phone: normalizePhone(draft.contact.phone),
          }
        : null,
    reason: def.asksReason ? draft.reason : null,
    remarks: draft.remarks.trim(),
    signature: def.requiresSignature ? draft.signature : null,
    flags: deriveFlags(draft),
  };
}

/** Final gate before a visit enters the outbox. Throws with a user-safe message. */
export function buildVisit(
  draft: VisitDraft,
  account: Account,
  agent: Agent,
): Visit {
  const allErrors = ([0, 1, 2, 3, 4] as const).flatMap(step =>
    Object.values(validateStep(step, draft, account)),
  );
  const { details } = validateDetails(draft, account);
  if (allErrors.length > 0 || !details || !draft.location) {
    throw new Error(allErrors[0] ?? 'Some visit details are missing.');
  }
  return assembleVisit(draft, account, agent, details, draft.location);
}
