import { createMMKV } from 'react-native-mmkv';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';
import { logger } from './logger';

/** Single MMKV instance for all non-secret persisted app state. */
export const kv = createMMKV({ id: 'arc-recovery' });

const mmkvStateStorage: StateStorage = {
  getItem: name => kv.getString(name) ?? null,
  setItem: (name, value) => kv.set(name, value),
  removeItem: name => {
    kv.remove(name);
  },
};

export const zustandStorage = createJSONStorage(() => mmkvStateStorage);

export function readJSON<T>(key: string): T | null {
  const raw = kv.getString(key);
  if (raw == null) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    logger.error('Corrupt JSON in storage; discarding', { key, err });
    kv.remove(key);
    return null;
  }
}

export function writeJSON<T>(key: string, value: T): void {
  kv.set(key, JSON.stringify(value));
}

export function removeKey(key: string): void {
  kv.remove(key);
}
