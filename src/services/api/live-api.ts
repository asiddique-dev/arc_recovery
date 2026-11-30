import { z } from 'zod';
import { ENV } from '../../config/env';
import type { Account, Agent, Session, Visit } from '../../domain/types';
import { request } from './http-client';
import { ApiError } from './errors';
import type { RecoveryApi, SubmitVisitResult } from './types';

/*
 * Wire contract (snake_case, Laravel-style `{ data }` envelope accepted).
 * See README → "Backend API contract".
 */

const AgentSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string(),
  email: z.string(),
  employee_code: z.string(),
  zone: z.string(),
  phone: z.string().nullable().default(''),
  daily_target: z.number().int().positive().default(12),
});

const LoginSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  agent: AgentSchema,
});

/** Visits round-trip in the same JSON shape the app submits (camelCase payload). */
const VisitSchema = z
  .object({
    id: z.string(),
    accountId: z.string(),
    createdAt: z.string(),
    details: z.object({ outcome: z.string() }).passthrough(),
  })
  .passthrough();

const AccountSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  account_number: z.string(),
  customer_name: z.string(),
  guardian_name: z.string().nullable().default(''),
  phone: z.string().nullable(),
  address: z.string(),
  area: z.string(),
  category: z.enum(['Domestic', 'Commercial', 'Industrial']),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  current_bill: z.number(),
  arrears: z.number(),
  surcharge: z.number(),
  total_outstanding: z.number(),
  months_overdue: z.number().int(),
  due_date: z.string(),
  last_payment: z.object({ date: z.string(), amount: z.number() }).nullable(),
  bill_history: z
    .array(
      z.object({ month: z.string(), amount: z.number(), paid: z.boolean() }),
    )
    .default([]),
  visits: z.array(VisitSchema).default([]),
});

const SubmitSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  received_at: z.string(),
});

function toAgent(raw: z.infer<typeof AgentSchema>): Agent {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    employeeCode: raw.employee_code,
    zone: raw.zone,
    phone: raw.phone ?? '',
    dailyTarget: raw.daily_target,
  };
}

function toAccount(raw: z.infer<typeof AccountSchema>): Account {
  return {
    id: raw.id,
    accountNumber: raw.account_number,
    customerName: raw.customer_name,
    guardianName: raw.guardian_name ?? '',
    phone: raw.phone,
    address: raw.address,
    area: raw.area,
    category: raw.category,
    location:
      raw.latitude != null && raw.longitude != null
        ? { latitude: raw.latitude, longitude: raw.longitude }
        : null,
    outstanding: {
      currentBill: raw.current_bill,
      arrears: raw.arrears,
      surcharge: raw.surcharge,
      total: raw.total_outstanding,
    },
    monthsOverdue: raw.months_overdue,
    dueDate: raw.due_date,
    lastPayment: raw.last_payment,
    billHistory: raw.bill_history,
    visits: raw.visits as unknown as Visit[],
  };
}

function visitFormData(visit: Visit): FormData {
  const form = new FormData();
  form.append('payload', JSON.stringify(visit));
  visit.photos.forEach(photo => {
    if (photo.uri) {
      // React Native's FormData accepts file descriptors in this shape.
      form.append('photos[]', {
        uri: photo.uri,
        type: 'image/jpeg',
        name: `${photo.id}.jpg`,
      } as unknown as Blob);
    }
  });
  return form;
}

export class LiveRecoveryApi implements RecoveryApi {
  async login(email: string, password: string): Promise<Session> {
    try {
      const raw = await request('POST', '/auth/login', {
        body: { email, password, device: 'android' },
        schema: LoginSchema,
        anonymous: true,
      });
      return {
        token: raw.access_token,
        expiresAt: Date.now() + raw.expires_in * 1000,
        agent: toAgent(raw.agent),
      };
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.kind === 'unauthorized' || err.kind === 'validation')
      ) {
        throw new ApiError('invalid_credentials', { status: err.status });
      }
      throw err;
    }
  }

  async logout(): Promise<void> {
    await request('POST', '/auth/logout');
  }

  async getAgent(): Promise<Agent> {
    return toAgent(await request('GET', '/agent/me', { schema: AgentSchema }));
  }

  async getAssignments(): Promise<Account[]> {
    const rows = await request('GET', '/assignments', {
      schema: z.array(AccountSchema),
    });
    return rows.map(toAccount);
  }

  async submitVisit(visit: Visit): Promise<SubmitVisitResult> {
    const result = await request('POST', '/visits', {
      formData: visitFormData(visit),
      headers: { 'Idempotency-Key': visit.id },
      timeoutMs: ENV.UPLOAD_TIMEOUT_MS,
      schema: SubmitSchema,
    });
    return { serverId: result.id, receivedAt: result.received_at };
  }
}
