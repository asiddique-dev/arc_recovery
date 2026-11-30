import { create } from 'zustand';
import { tryGetFix, type GpsFix } from '../../services/location';

const STALE_AFTER_MS = 2 * 60_000;

interface LocationState {
  lastFix: GpsFix | null;
  fetchedAt: number;
  isRefreshing: boolean;
  refresh: (options?: { force?: boolean }) => Promise<void>;
  setFix: (fix: GpsFix) => void;
}

/** Last known position of the agent, used for distance sorting and "next nearest". */
export const useLocationStore = create<LocationState>((set, get) => ({
  lastFix: null,
  fetchedAt: 0,
  isRefreshing: false,

  refresh: async options => {
    const { isRefreshing, fetchedAt } = get();
    if (
      isRefreshing ||
      (!options?.force && Date.now() - fetchedAt < STALE_AFTER_MS)
    ) {
      return;
    }
    set({ isRefreshing: true });
    const fix = await tryGetFix();
    set(state => ({
      lastFix: fix ?? state.lastFix,
      fetchedAt: Date.now(),
      isRefreshing: false,
    }));
  },

  setFix: fix => set({ lastFix: fix, fetchedAt: Date.now() }),
}));

export function useLastFix(): GpsFix | null {
  return useLocationStore(state => state.lastFix);
}
