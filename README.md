# Blade mobile

Blade mobile is the customer portal, with a small area for owners and staff. Customers sign in with an emailed six-digit code and choose a personal or guardian-linked profile. Owners and staff choose "I work here" and sign in with their Blade web app email and password (and authenticator code, if they use one).

## Run locally

With project dependencies installed, run `npm start`. Press `w` for the web test target or open the app on a device. Configure reachable origins without an `/api` suffix in `.env.local`, then reload Expo.

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
EXPO_PUBLIC_WEB_URL=http://192.168.1.20:3000
```

In development on a phone, the app uses the Metro host’s address on port 3000; set `EXPO_PUBLIC_API_URL` in `.env.local` to override. On the Android emulator with `--localhost` or offline, set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000` in `.env.local`. On web, the API origin defaults to localhost. Tracking links use the web origin, which defaults to the API origin.

## Navigation

```text
Root
├─ LoggedOut → Welcome → SignIn → CustomerCode, or StaffSignIn
├─ Staff → Today, Stock, Open orders, Alerts, Account (by business and role)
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

Native sessions use SecureStore. The web test target uses localStorage. The saved session records whether it belongs to a customer or to staff. Changing tokens clears the query cache.

## Owners and staff

The server decides what each role can read. Managers and above see today's figures, what needs attention and approvals; staff see the lists they work from. Alerts are the web app's own notifications, refreshed every thirty seconds while the app is open. Nothing arrives while the app is closed: that needs push notifications on the server.

The server returns the staff session only in a `Set-Cookie` header. Phones can read it and browsers cannot, so staff sign-in does not work on the web test target. To test there, save `{"kind":"staff","token":"…"}` as `blade.session` in localStorage.

## Checks

```sh
npx expo lint
npx tsc --noEmit
```
