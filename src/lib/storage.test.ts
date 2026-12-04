import { EMPTY_STATE, loadState, parseState, saveState } from './storage';

describe('storage', () => {
  it('round-trips state', async () => {
    const s = { hobbies: ['Read', 'Walk'], lastPick: 1, swaps: 4 };
    await saveState(s);
    expect(await loadState()).toEqual(s);
  });

  it('handles fresh installs and corrupt data', () => {
    expect(parseState(null)).toEqual(EMPTY_STATE);
    expect(parseState('{nope')).toEqual(EMPTY_STATE);
  });

  it('drops bad values', () => {
    const raw = JSON.stringify({ version: 1, data: { hobbies: ['Read', 3, '  ', 'Walk'], lastPick: 9, swaps: -2 } });
    expect(parseState(raw)).toEqual({ hobbies: ['Read', 'Walk'], lastPick: null, swaps: 0 });
  });
});
