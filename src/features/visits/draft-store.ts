import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ContactRelation,
  NonPaymentReason,
  OutcomeCode,
  SignatureData,
  VisitLocation,
  VisitPhoto,
} from '../../domain/types';
import { zustandStorage } from '../../services/storage';
import { deleteFile } from '../../services/files';

export const WIZARD_STEPS = [
  'Location',
  'Photos',
  'Outcome',
  'Details',
  'Review',
] as const;
export type WizardStep = 0 | 1 | 2 | 3 | 4;

/**
 * Outcome-specific inputs kept flat and loosely typed while the agent edits;
 * `buildVisit` validates and converts them into a typed OutcomeDetails.
 */
export interface DraftFields {
  promisedDate?: string;
  amount?: string;
  isFullAmount?: boolean;
  channel?: string;
  downPayment?: string;
  count?: number;
  firstDueDate?: string;
  consent?: boolean;
  mode?: string;
  reference?: string;
  paidDate?: string;
  recommendedAction?: string;
  disputeType?: string;
  description?: string;
  subReason?: string;
  noticeLeft?: boolean;
  revisitDate?: string;
  issue?: string;
  correctedAddress?: string;
  occupantName?: string;
  occupantPhone?: string;
  forwardingContact?: string;
}

export interface DraftContact {
  relation: ContactRelation | null;
  name: string;
  phone: string;
}

export interface VisitDraft {
  id: string;
  accountId: string;
  step: WizardStep;
  startedAt: string;
  updatedAt: string;
  location: VisitLocation | null;
  photos: VisitPhoto[];
  outcome: OutcomeCode | null;
  contact: DraftContact;
  reason: NonPaymentReason | null;
  remarks: string;
  fields: DraftFields;
  signature: SignatureData | null;
}

interface DraftState {
  drafts: Record<string, VisitDraft>;
  start: (accountId: string, id: string) => VisitDraft;
  patch: (
    accountId: string,
    patch: Partial<Omit<VisitDraft, 'id' | 'accountId'>>,
  ) => void;
  patchFields: (accountId: string, fields: Partial<DraftFields>) => void;
  /** Removes the draft; deletes its photos unless they now belong to a submitted visit. */
  discard: (accountId: string, options?: { keepPhotos?: boolean }) => void;
  clearAll: () => void;
}

function emptyDraft(accountId: string, id: string): VisitDraft {
  const now = new Date().toISOString();
  return {
    id,
    accountId,
    step: 0,
    startedAt: now,
    updatedAt: now,
    location: null,
    photos: [],
    outcome: null,
    contact: { relation: null, name: '', phone: '' },
    reason: null,
    remarks: '',
    fields: {},
    signature: null,
  };
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set, get) => ({
      drafts: {},

      start: (accountId, id) => {
        const existing = get().drafts[accountId];
        if (existing) {
          return existing;
        }
        const draft = emptyDraft(accountId, id);
        set(state => ({ drafts: { ...state.drafts, [accountId]: draft } }));
        return draft;
      },

      patch: (accountId, patch) =>
        set(state => {
          const draft = state.drafts[accountId];
          if (!draft) {
            return state;
          }
          return {
            drafts: {
              ...state.drafts,
              [accountId]: {
                ...draft,
                ...patch,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),

      patchFields: (accountId, fields) =>
        set(state => {
          const draft = state.drafts[accountId];
          if (!draft) {
            return state;
          }
          return {
            drafts: {
              ...state.drafts,
              [accountId]: {
                ...draft,
                fields: { ...draft.fields, ...fields },
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),

      discard: (accountId, options) => {
        const draft = get().drafts[accountId];
        if (draft && !options?.keepPhotos) {
          draft.photos.forEach(photo => photo.uri && deleteFile(photo.uri));
        }
        set(state => ({
          drafts: Object.fromEntries(
            Object.entries(state.drafts).filter(([id]) => id !== accountId),
          ),
        }));
      },

      clearAll: () => set({ drafts: {} }),
    }),
    { name: 'visit-drafts', storage: zustandStorage, version: 1 },
  ),
);

export function useDraft(accountId: string): VisitDraft | null {
  return useDraftStore(state => state.drafts[accountId] ?? null);
}
