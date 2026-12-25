# Blade mobile — instructions for AI coding agents

Read `AGENTS.md` (how it is built) and `DESIGN.md` (how it looks) before changing anything. This file is the short version; those two win on detail.

## What this is

The Blade **customer** portal app (Expo / React Native). Owners and staff use the Blade web app — never add staff or owner features here. One app serves seven verticals: cafés, restaurants, hotels, gyms, schools, hospital pharmacies and couriers. Customers sign in with an emailed six-digit code and pick a personal or guardian-linked profile.

## Architecture (RIBs)

- Screens are RIBs under `src/ribs/` (router / interactor / view style; see `src/ribs/core.ts`). Root attaches `LoggedOut` (Welcome → SignIn → CustomerCode) or `CustomerLoggedIn` (ProfilePicker or CustomerHome). CustomerHome attaches Home, the tabs configured for the profile in `src/verticals.ts`, and Profile. Order and Orders present their own sheets.
- No Expo Router or other navigation library unless the owner decides to adopt one. Web is only a test target; routers handle Android back with `BackHandler`.
- Shared by every business: `src/ui.tsx` (primitives), `src/theme.ts` (shared tokens), `src/verticals.ts` (per-business look/settings), `src/text.tsx` (type), the deck/art/barcode in `src/ribs/customer-home/home/`. Changing shared code means checking every business.
- One business only: its Home in `src/ribs/customer-home/home/<business>.tsx` and its entry in `src/verticals.ts`. To differ for one business, add a setting to its `verticals.ts` entry and read it in shared code — shared code never checks which business it is.
- `ios/` and `android/` are generated (Continuous Native Generation) if present; never create or edit them by hand — configure native behaviour in `app.json` and config plugins.

## Commands

```bash
npx expo install <package>  # ALWAYS instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # dependency/config diagnosis
```

Run lint and typecheck before declaring any task done.

## Expo version caution

Expo ships breaking changes every SDK release; APIs from training data are likely renamed, moved or removed. Before writing code that touches an Expo, EAS or React Native API: read the major version of `expo` in `package.json`, fetch the matching versioned docs (`https://docs.expo.dev/versions/v<major>.0.0/`), and use https://docs.expo.dev/llms.txt as the index. Never answer Expo questions from memory.

## Design rules

Full detail in `DESIGN.md`. The look follows the Razorbill website: black on white, a 3D object standing in rings of water.

- **One typeface:** Familjen Grotesk, light and large, 600 at most, tabular figures. Never set `fontFamily` or
  import `Text`/`TextInput` from react-native; use `src/text.tsx`.
- **Tokens, not hard-coded values:** colours, radii and type come from `src/theme.ts` and `src/verticals.ts`.
- **Colour:** words, buttons and surfaces are black and white. Each business has one colour (`c.accent`, `c.tint`) for the water,
  the open tab, icons and charts. No gradients, no shadows; hairlines and spacing separate things.
- **Shape:** pills for buttons and choices, circles for icons, 20 px cards, 24 px page padding.
- **Barcode:** only courier, cafés and restaurants.
- **Check light and dark** for every change. Every submit gets a loading state and a success moment.
  Use `Pressable` from `src/ui.tsx`, `VerticalMark` in customer headers, `EmptyState` with the vertical
  illustration. Touch targets at least 44 px. Respect reduced motion. `Pressable` forwards slot-layout
  styles (`flex`, `alignSelf`, percentage width/height, margins, absolute positioning) from `style` to its
  animated wrapper, so it takes a flex slot like a plain view; `containerStyle` overrides the slot when it
  must differ from the surface.

## Do not remove functionality

Visual/design-system changes must not remove or break existing functionality, screens, navigation, data logic, API calls or features. Prefer token and shared-component changes over editing dozens of screen files. If a design change seems to require removing behaviour, stop and ask the owner instead.
