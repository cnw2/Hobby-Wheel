import { addHobby, indexAtPointer, MAX_HOBBIES, pickIndex, removeHobby, segmentColors, targetRotation } from './hobbies';

describe('hobby list', () => {
  it('adds cleaned names', () => {
    expect(addHobby([], '  go   for a walk ')).toEqual({ ok: true, hobbies: ['go for a walk'] });
  });
  it('rejects empty, duplicate (any case) and overflow', () => {
    expect(addHobby([], '   ').ok).toBe(false);
    expect(addHobby(['Read'], 'READ').ok).toBe(false);
    expect(addHobby(Array.from({ length: MAX_HOBBIES }, (_, i) => `h${i}`), 'one more').ok).toBe(false);
    expect(addHobby([], 'x'.repeat(40)).ok).toBe(false);
  });
  it('removes by index without mutating', () => {
    const list = ['a', 'b', 'c'];
    expect(removeHobby(list, 1)).toEqual(['a', 'c']);
    expect(list).toHaveLength(3);
  });
});

describe('pickIndex', () => {
  it('never repeats the previous pick when there is a choice', () => {
    for (let count = 2; count <= 8; count++)
      for (let avoid = 0; avoid < count; avoid++)
        for (const r of [0, 0.3, 0.6, 0.9999])
          expect(pickIndex(count, avoid, () => r)).not.toBe(avoid);
  });
  it('can still pick from a single hobby', () => {
    expect(pickIndex(1, 0)).toBe(0);
  });
});

describe('wheel geometry', () => {
  it('lands the chosen segment under the pointer, from any starting rotation', () => {
    for (let count = 2; count <= MAX_HOBBIES; count++)
      for (const start of [0, 17, 359, 1234.5, -90])
        for (let i = 0; i < count; i++)
          for (const jitter of [-1, 0, 1]) {
            const end = targetRotation(start, i, count, 5, jitter);
            expect(indexAtPointer(end, count)).toBe(i);
            expect(end - start).toBeGreaterThanOrEqual(5 * 360);
            expect(end - start).toBeLessThan(6 * 360);
          }
  });
});

describe('segment colors', () => {
  const palette = ['A', 'B', 'C', 'D'];
  it('never places the same color next to itself, including wrap-around', () => {
    for (let count = 2; count <= MAX_HOBBIES; count++) {
      const c = segmentColors(count, palette);
      for (let i = 0; i < count; i++) expect(c[i]).not.toBe(c[(i + 1) % count]);
    }
  });
});
