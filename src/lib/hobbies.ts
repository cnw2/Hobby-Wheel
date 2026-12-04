/** Pure hobby-list and wheel logic. No React, no storage. */

export const MAX_HOBBIES = 16;
export const MAX_NAME = 32;

export const SUGGESTIONS = [
  'Go for a walk',
  'Read a chapter',
  'Sketch something',
  'Call a friend',
  'Stretch for 10 min',
  'Cook something new',
  'Play an instrument',
  'Journal',
  'Tidy one corner',
  'Do a puzzle',
] as const;

export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export type AddResult = { ok: true; hobbies: string[] } | { ok: false; reason: string };

export function addHobby(hobbies: readonly string[], name: string): AddResult {
  const clean = cleanName(name);
  if (!clean) return { ok: false, reason: 'Type a hobby first' };
  if (clean.length > MAX_NAME) return { ok: false, reason: `Keep it under ${MAX_NAME} characters` };
  if (hobbies.some((h) => h.toLowerCase() === clean.toLowerCase())) return { ok: false, reason: 'Already on your wheel' };
  if (hobbies.length >= MAX_HOBBIES) return { ok: false, reason: `The wheel holds up to ${MAX_HOBBIES}` };
  return { ok: true, hobbies: [...hobbies, clean] };
}

export function removeHobby(hobbies: readonly string[], index: number): string[] {
  return hobbies.filter((_, i) => i !== index);
}

/** Random index, avoiding `avoid` (the last result) when there's a choice. */
export function pickIndex(count: number, avoid: number | null, random: () => number = Math.random): number {
  if (count <= 0) throw new Error('Nothing to pick');
  if (count === 1 || avoid === null || avoid < 0 || avoid >= count) return Math.floor(random() * count) % count;
  const r = Math.floor(random() * (count - 1)) % (count - 1);
  return r >= avoid ? r + 1 : r;
}

/*
 * Wheel geometry. Segment i covers [i*s, (i+1)*s) degrees clockwise from 12 o'clock,
 * where s = 360 / count. Rotating the wheel clockwise by R degrees puts wheel angle
 * (-R mod 360) under the pointer at the top.
 */

const mod = (a: number, n: number) => ((a % n) + n) % n;

export function segmentAngle(count: number): number {
  return 360 / count;
}

/** Which segment sits under the top pointer at rotation R. */
export function indexAtPointer(rotation: number, count: number): number {
  return Math.floor(mod(-rotation, 360) / segmentAngle(count)) % count;
}

/**
 * Rotation to spin to so segment `index` ends under the pointer.
 * Always moves forward at least `fullTurns` whole turns; `jitter` (−1..1) shifts
 * the landing spot within the segment so it doesn't always stop dead-center.
 */
export function targetRotation(current: number, index: number, count: number, fullTurns = 5, jitter = 0): number {
  const s = segmentAngle(count);
  const offset = (0.5 + Math.max(-1, Math.min(1, jitter)) * 0.35) * s;
  const desired = mod(-(index * s + offset), 360);
  const delta = mod(desired - mod(current, 360), 360);
  return current + fullTurns * 360 + delta;
}

/** Segment colors that never put the same color next to itself, including the wrap-around. */
export function segmentColors(count: number, palette: readonly string[]): string[] {
  const out = Array.from({ length: count }, (_, i) => palette[i % palette.length]);
  const last = count - 1;
  if (count > 2 && out[last] === out[0]) {
    // Pick any palette color that differs from both neighbours of the last slice.
    out[last] = palette.find((c) => c !== out[0] && c !== out[last - 1]) ?? out[last];
  }
  return out;
}
