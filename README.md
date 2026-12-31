# Blade mobile

Blade mobile is the customer portal. Owners and staff use the Blade web app. Customers sign in with an emailed six-digit code and choose a personal or guardian-linked profile.

## Run locally

With project dependencies installed, run `npm start`. Press `w` for the web test target or open the app on a device. In development the app finds the server on the machine Expo runs on, port 3000, so no address needs setting and changing Wi-Fi needs no edit (restart Expo). Only when the server is somewhere else, set it without an `/api` suffix in `.env.local`, then restart Expo. A release build always needs both, and both must be `https://`: any other address is ignored, so sign-in tokens never travel unencrypted.

```dotenv
EXPO_PUBLIC_API_URL=https://blade.example.com
EXPO_PUBLIC_WEB_URL=https://blade.example.com
```

On the Android emulator with `--localhost` or offline, set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000` in `.env.local`. Tracking links use the web origin, which defaults to the API origin.

## Crash reporting

Set `EXPO_PUBLIC_SENTRY_DSN` in `.env.local` and restart Expo to enable Sentry. Leave it unset or empty to turn reporting off. Expo Go and web can report JavaScript errors. Crashes in native code require a real app build.

For readable release traces, set `SENTRY_ORG`, `SENTRY_PROJECT` and the secret `SENTRY_AUTH_TOKEN` in the build environment so Sentry can upload source maps and debug symbols. Without the token the build skips the upload.

## Navigation

```text
Root
├─ LoggedOut → Welcome → SignIn → CustomerCode
└─ CustomerLoggedIn
   ├─ ProfilePicker
   └─ CustomerHome
      ├─ Home
      ├─ Order → Item / Cart sheets, Orders → Order detail (food and room service)
      ├─ Classes (gym members)
      ├─ Timetable, Fees (students and guardians)
      └─ Profile
```

Hotel stays, patient prescriptions and shipment tracking appear on their respective Home screens. Each profile uses its business currency and timezone. The profile tab supports switching between linked profiles and signing out.

`src/verticals.ts` maps verticals and person kinds to their Home layout, visual treatment and tabs. RIB routers attach screens directly and handle Android back. Shared controls, tokens and transitions live in `src/ui.tsx`, `src/theme.ts` and `src/motion.tsx`.

## Portal data

The app reads profiles from `/api/portal/me` and shares one home query across a profile’s tabs and order detail. Open orders refresh every ten seconds in the foreground. Shipment tracking refreshes every thirty seconds on Home. Checkout retries reuse the request ID for the same cart payload. Class bookings identify the selected occurrence by class and date.

Native sessions use SecureStore. The web test target uses localStorage. Legacy staff sessions are cleared on startup. Changing tokens clears the query cache.

## Checks

```sh
npx expo lint
npx tsc --noEmit
```
