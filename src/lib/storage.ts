import AsyncStorage from '@react-native-async-storage/async-storage';

import { MAX_HOBBIES } from './hobbies';

export interface SavedState {
  hobbies: string[];
  /** Index of the last result, so the next spin can avoid repeating it. */
  lastPick: number | null;
  /** How many times the user chose a hobby over scrolling. */
  swaps: number;
}

export const EMPTY_STATE: SavedState = { hobbies: [], lastPick: null, swaps: 0 };

const KEY = 'hobby-wheel/state';
const VERSION = 1;

/** Defensive parse: bad or missing data never crashes the app. */
export function parseState(raw: string | null): SavedState {
  if (!raw) return EMPTY_STATE;
  try {
    const d = (JSON.parse(raw) as { data?: Partial<SavedState> })?.data ?? {};
    const hobbies = Array.isArray(d.hobbies)
      ? d.hobbies.filter((h): h is string => typeof h === 'string' && h.trim().length > 0).slice(0, MAX_HOBBIES)
      : [];
    const lastPick = typeof d.lastPick === 'number' && d.lastPick >= 0 && d.lastPick < hobbies.length ? d.lastPick : null;
    const swaps = typeof d.swaps === 'number' && d.swaps >= 0 ? Math.floor(d.swaps) : 0;
    return { hobbies, lastPick, swaps };
  } catch {
    return EMPTY_STATE;
  }
}

export async function loadState(): Promise<SavedState> {
  try {
    return parseState(await AsyncStorage.getItem(KEY));
  } catch {
    return EMPTY_STATE;
  }
}

export async function saveState(state: SavedState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify({ version: VERSION, data: state }));
}
