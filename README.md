# Hobby Wheel

Spin a wheel of your own hobbies instead of opening social media. React Native + Expo (SDK 58): one codebase for iOS, Android and web.

## Run it

```bash
npm install
npx expo start      # scan the QR code with the Expo Go app, or press w for web
npm test
```

## What it does

- Add up to 16 hobbies (or tap a suggestion); duplicates are caught regardless of case or spacing.
- Spin: the wheel never lands on the same hobby twice in a row.
- "I'm doing it!" counts how many times you chose a hobby over scrolling.
- Everything is saved on the device.

## Code map

- `src/lib/hobbies.ts` – pure logic: list editing, random pick, wheel geometry (unit-tested so the pointer always lands on the chosen hobby).
- `src/lib/storage.ts` – local save/load with defensive parsing.
- `src/ui/Wheel.tsx` – SVG wheel + pointer.
- `src/app/index.tsx` – the single screen.
