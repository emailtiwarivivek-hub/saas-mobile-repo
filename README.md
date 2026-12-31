# Blade mobile

Blade mobile is the customer portal. Owners and staff use the Blade web app. Customers sign in with an emailed six-digit code and choose a personal or guardian-linked profile.

## Run locally

With project dependencies installed, run `npm start`. Press `w` for the web test target or open the app on a device. In development the app finds the server on the machine Expo runs on, port 3000, so no address needs setting and changing Wi-Fi needs no edit (restart Expo). Only when the server is somewhere else, set it without an `/api` suffix in `.env.local`, then restart Expo. A release build always needs both.

```dotenv
EXPO_PUBLIC_API_URL=https://blade.example.com
EXPO_PUBLIC_WEB_URL=https://blade.example.com
```

On the Android emulator with `--localhost` or offline, set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000` in `.env.local`. Tracking links use the web origin, which defaults to the API origin.

## Error reports

Set `EXPO_PUBLIC_POSTHOG_KEY` (the project key, `phc_...`) in `.env.local` and restart Expo to send JavaScript errors to PostHog. For a project in the US also set `EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com`. Leave the key out to turn reporting off. In PostHog's error tracking settings turn on **Enable exception autocapture**, or it ignores errors nobody caught. Only errors are sent, with a random id for each install, never what people do in the app. The web test target reports fewer errors than a phone and forgets unsent ones when it closes. Crashes in native code are not reported.

For readable release traces, set `HOG_PERSONAL_API_KEY` (a service account key that may write error tracking), `HOG_PROJECT_ID` and `HOG_HOST=https://eu.posthog.com` in the build environment, and install the `hog` command there. The build then uploads the source maps. Without the upload key it skips them.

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
