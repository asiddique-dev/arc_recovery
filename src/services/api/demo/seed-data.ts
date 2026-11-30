import { addDays, format, subMonths } from 'date-fns';
import type {
  Account,
  AccountCategory,
  Agent,
  BillMonth,
  OutcomeDetails,
  Visit,
} from '../../../domain/types';
import { addDaysKey, todayKey, toDateKey } from '../../../utils/dates';
import { buildInstallmentSchedule } from '../../../domain/installments';

export const DEMO_AGENT: Agent = {
  id: 'agt-1024',
  name: 'Ahmed Raza',
  email: 'demo@arc.com',
  employeeCode: 'ARC-FR-1024',
  zone: 'Okara City · Zone B',
  phone: '0300-1234567',
  dailyTarget: 12,
};

/** Fictional localities with approximate centres around Okara city. */
const AREAS = [
  { name: 'Satellite Town', lat: 30.8135, lng: 73.4392 },
  { name: 'Model Town', lat: 30.8042, lng: 73.4521 },
  { name: 'Faisal Colony', lat: 30.8198, lng: 73.4475 },
  { name: 'Tariq Colony', lat: 30.7988, lng: 73.4407 },
  { name: 'Jinnah Town', lat: 30.8091, lng: 73.4614 },
  { name: 'Shadman Colony', lat: 30.8167, lng: 73.4568 },
  { name: 'Officers Colony', lat: 30.8022, lng: 73.4332 },
  { name: 'Ghaziabad', lat: 30.8233, lng: 73.4361 },
] as const;

const FIRST_NAMES = [
  'Muhammad Aslam',
  'Ghulam Rasool',
  'Abdul Majeed',
  'Shahid Mehmood',
  'Rana Tariq',
  'Nasreen Bibi',
  'Imran Haider',
  'Zahid Iqbal',
  'Bashir Ahmed',
  'Kausar Parveen',
  'Mian Javed',
  'Sajid Ali',
  'Naveed Akhtar',
  'Rukhsana Kausar',
  'Chaudhry Arif',
  'Asif Nawaz',
  'Tahir Mahmood',
  'Shazia Noreen',
  'Malik Sarwar',
  'Khalid Pervez',
  'Rehana Begum',
  'Waseem Abbas',
  'Mushtaq Hussain',
  'Farzana Yasmin',
  'Nadeem Anjum',
  'Sohail Akram',
  'Amjad Farooq',
  'Tanveer Ahmad',
  'Saima Riaz',
  'Iftikhar Hussain',
];

const GUARDIANS = [
  'Allah Ditta',
  'Muhammad Din',
  'Ghulam Nabi',
  'Noor Muhammad',
  'Abdul Ghani',
  'Fazal Karim',
  'Sher Muhammad',
  'Barkat Ali',
];

/** Deterministic PRNG (mulberry32) so every install shows the same demo world. */
/* eslint-disable no-bitwise */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* eslint-enable no-bitwise */

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)];
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function buildBillHistory(
  rand: () => number,
  monthlyBill: number,
  monthsOverdue: number,
): BillMonth[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const monthsAgo = 5 - i;
    return {
      month: format(subMonths(now, monthsAgo), 'yyyy-MM'),
      amount: roundTo(monthlyBill * (0.85 + rand() * 0.3), 10),
      paid: monthsAgo >= monthsOverdue,
    };
  });
}

function buildAccount(
  index: number,
  rand: () => number,
): Omit<Account, 'visits'> {
  const area = AREAS[index % AREAS.length];
  const category: AccountCategory =
    index % 9 === 4
      ? 'Commercial'
      : index % 17 === 11
      ? 'Industrial'
      : 'Domestic';
  const multiplier =
    category === 'Domestic' ? 1 : category === 'Commercial' ? 3.2 : 6;
  const monthlyBill = roundTo((900 + rand() * 1400) * multiplier, 10);
  const monthsOverdue = 2 + Math.floor(rand() * 11);
  const currentBill = monthlyBill;
  const arrears = roundTo(
    monthlyBill * (monthsOverdue - 1) * (0.9 + rand() * 0.2),
    10,
  );
  const surcharge = roundTo((currentBill + arrears) * 0.1, 10);
  const houseNo = 10 + Math.floor(rand() * 480);
  const street = 1 + Math.floor(rand() * 14);
  // ~1 in 6 accounts has no registered GPS location (legacy records).
  const hasLocation = index % 6 !== 5;
  const lastPaymentMonthsAgo = monthsOverdue + 1;

  return {
    id: `acc-${1001 + index}`,
    accountNumber: `24${String(31 + (index % 8)).padStart(2, '0')}${String(
      100453 + index * 379,
    ).padStart(6, '0')}`,
    customerName: FIRST_NAMES[index % FIRST_NAMES.length],
    guardianName: pick(rand, GUARDIANS),
    phone:
      index % 4 === 3
        ? null
        : `03${String(Math.floor(rand() * 5) * 10 + 1).padStart(
            2,
            '0',
          )}${String(Math.floor(1_000_000 + rand() * 8_999_999))}`,
    address: `House ${houseNo}, Street ${street}, ${area.name}, Okara`,
    area: area.name,
    category,
    location: hasLocation
      ? {
          latitude: Number((area.lat + (rand() - 0.5) * 0.008).toFixed(6)),
          longitude: Number((area.lng + (rand() - 0.5) * 0.008).toFixed(6)),
        }
      : null,
    outstanding: {
      currentBill,
      arrears,
      surcharge,
      total: currentBill + arrears + surcharge,
    },
    monthsOverdue,
    dueDate: toDateKey(addDays(new Date(), -3 - Math.floor(rand() * 10))),
    lastPayment: {
      date: toDateKey(subMonths(new Date(), lastPaymentMonthsAgo)),
      amount: roundTo(monthlyBill * (0.9 + rand() * 0.2), 10),
    },
    billHistory: buildBillHistory(rand, monthlyBill, monthsOverdue),
  };
}

function historicVisit(
  account: Omit<Account, 'visits'>,
  daysAgo: number,
  details: OutcomeDetails,
): Visit {
  const createdAt = addDays(new Date(), -daysAgo);
  createdAt.setHours(11, 20, 0, 0);
  const loc = account.location ?? { latitude: 30.8081, longitude: 73.4458 };
  const metOutcome = ['promise_to_pay', 'installment_plan', 'refused'].includes(
    details.outcome,
  );
  return {
    id: `seed-${account.id}-${daysAgo}`,
    accountId: account.id,
    accountNumber: account.accountNumber,
    customerName: account.customerName,
    agentId: DEMO_AGENT.id,
    createdAt: createdAt.toISOString(),
    location: {
      latitude: loc.latitude,
      longitude: loc.longitude,
      accuracy: 9,
      isMocked: false,
      capturedAt: createdAt.toISOString(),
      distanceFromRegistered: account.location ? 6 : null,
    },
    photos: [],
    details,
    contact: metOutcome
      ? {
          relation: 'owner',
          name: account.customerName,
          phone: account.phone ?? '',
        }
      : null,
    reason: metOutcome ? 'financial_hardship' : null,
    remarks: '',
    signature: null,
    flags: details.outcome === 'installment_plan' ? ['pending_approval'] : [],
  };
}

/** A handful of accounts carry history so Follow-ups and badges have content on first launch. */
function seedHistory(accounts: Omit<Account, 'visits'>[]): Visit[] {
  const today = todayKey();
  const total = (i: number) => accounts[i].outstanding.total;
  return [
    historicVisit(accounts[2], 40, {
      outcome: 'promise_to_pay',
      promisedDate: addDaysKey(today, -32),
      amount: total(2),
      isFullAmount: true,
      channel: 'bank',
    }),
    historicVisit(accounts[6], 3, {
      outcome: 'nobody_home',
      subReason: 'house_locked',
      noticeLeft: true,
      revisitDate: today,
    }),
    historicVisit(accounts[10], 5, {
      outcome: 'promise_to_pay',
      promisedDate: addDaysKey(today, 1),
      amount: Math.round(total(10) / 2),
      isFullAmount: false,
      channel: 'mobile_wallet',
    }),
    historicVisit(accounts[14], 9, {
      outcome: 'installment_plan',
      totalAmount: total(14),
      downPayment: 0,
      count: 4,
      firstDueDate: addDaysKey(today, 5),
      schedule: buildInstallmentSchedule({
        totalAmount: total(14),
        downPayment: 0,
        count: 4,
        firstDueDate: addDaysKey(today, 5),
      }),
      consent: true,
    }),
    historicVisit(accounts[19], 8, {
      outcome: 'promise_to_pay',
      promisedDate: addDaysKey(today, -2),
      amount: total(19),
      isFullAmount: true,
      channel: 'online',
    }),
    historicVisit(accounts[23], 12, {
      outcome: 'refused',
      recommendedAction: 'warning_notice',
    }),
  ];
}

export interface DemoDatabase {
  version: number;
  seededOn: string;
  accounts: Omit<Account, 'visits'>[];
  visits: Visit[];
}

export const DEMO_DB_VERSION = 1;
const ACCOUNT_COUNT = 30;

export function createSeedDatabase(): DemoDatabase {
  const rand = mulberry32(20261130);
  const accounts = Array.from({ length: ACCOUNT_COUNT }, (_, i) =>
    buildAccount(i, rand),
  );
  return {
    version: DEMO_DB_VERSION,
    seededOn: todayKey(),
    accounts,
    visits: seedHistory(accounts),
  };
}
