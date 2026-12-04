# Blade mobile

Staff sign in with email and password and work in their active business. Customers sign in with a six-digit email code and choose their own or a guardian-linked profile. Customer Home currently shows the selected business and person, with profile switching and sign-out. Food businesses have live order tickets. Gyms have a list of today’s check-ins. All seven business types have a searchable home screen and a profile.

## Run

Install project dependencies and run `npm start`. Press `w` for web or open the project on a device. Use a development build with the project’s native modules installed.

Set these variables in a local `.env.local` file and reload Expo after changing them.

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
EXPO_PUBLIC_WEB_URL=http://192.168.1.20:3000
```

Use reachable origins without an `/api` suffix. The API origin defaults to `http://localhost:3000`. The web origin falls back to the API origin. Set it explicitly if the Go API and web app use different hosts. Use `10.0.2.2` for the Android emulator or your computer’s LAN address on a phone. For cross-origin web development the API or proxy must allow the web origin and the Authorization, X-Client and Content-Type headers. Web links use the browser’s own session.

## Layout

```text
index.ts             Registers App with Expo
src/ribs/
  root/
    LoggedOut        Welcome → SignIn (staff or customer) → CustomerCode
    CustomerLoggedIn
      ProfilePicker  Choose among customer or guardian-linked profiles
      CustomerHome   Home and Profile tabs
    StaffLoggedIn    Existing logged-in/ RIB
      business-picker/
      home/          Active tenant, tile search and tab routing
        dashboard/   Home tiles and daily analytics
        orders/      Active, scheduled and recent food orders
        order-detail/ Selected order and status action
        checkins/    Today’s gym visits
        profile/     Account and business actions
```

The tree shows RIB attachment. Feature directories are siblings on disk. Builders supply dependencies, interactors own business logic, routers attach children and subscribe to state, and views render props and emit events. RIB routers render the attached child directly. Home presents OrderDetail above the selected Orders tab. Android back closes the detail or dismissible picker, then returns other tabs to Home. A fresh multi-business session asks for a choice. An existing choice resumes when it matches the server’s active business.

`src/verticals.ts` owns the palette, illustrations, copy, tile destinations and live tab for each API vertical. Kitchen and Orders share the live kitchen board. Hospital admissions use Wards, where staff select a bed. Drivers and cash on delivery open Shipments, where the web app handles assignment and collection.

`src/ui.tsx` contains shared controls. `src/theme.ts` holds light and dark palettes, typography, spacing, radii and shadows. `src/lib` handles the API, business types and session storage. Native uses SecureStore and web uses localStorage. Sessions record the token and its kind. Existing staff sessions retain their active business during migration. Customer verification, profile lookup and logout use /api/portal. A 401 for the current session returns to Welcome. Changing tokens clears the query cache.

## Live data

- Home reads `GET /api/analytics/today`. The endpoint returns hourly order counts and revenue for the tenant’s trading day. Food leads with sales, other businesses with orders. Comparison figures use the same hours one week earlier. Currency comes from the tenant.
- Orders reads `GET /api/orders?view=active|scheduled|recent` for the selected filter every 15 seconds while the board is open and the app is active. Search accepts an order number with or without its leading hash. A permitted status change uses `PATCH /api/orders/{id}/status` and refreshes the tenant’s order queries. OrderDetail reads `GET /api/orders/{id}` and refreshes every five seconds while active.
- Check-ins reads `GET /api/checkins` every 30 seconds while open and active. The server selects today in the tenant’s time zone. Visit times use that same zone.

## Checks

```sh
npx tsc --noEmit
```
