# Blade mobile — instructions for AI coding agents

Read `AGENTS.md` (how it is built) and `DESIGN.md` (how it looks) before changing anything. This file is the short version; those two win on detail.

## What this is

The Blade app (Expo / React Native) for **customers**, with a small signed-in area for **owners and staff** (`src/ribs/staff/`): what needs attention, approvals, stock, open orders and alerts, limited to their role by the server. Everything else staff do stays in the Blade web app. One app serves seven verticals: cafés, restaurants, hotels, gyms, schools, hospital pharmacies and couriers. Customers sign in with an emailed six-digit code and pick a personal or guardian-linked profile.

## Architecture (RIBs)

- Screens are RIBs under `src/ribs/` (router / interactor / view style; see `src/ribs/core.ts`). Root attaches `LoggedOut` (Welcome → SignIn → CustomerCode, or StaffSignIn), `CustomerLoggedIn` (ProfilePicker or CustomerHome) or `Staff`, by the saved session's `kind`. CustomerHome attaches Home, the tabs configured for the profile in `src/verticals.ts`, and Profile. Order and Orders present their own sheets.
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

## Design rules (reference system)

Full detail in `DESIGN.md`. The visual system follows the owner's reference (Figma "Schedule Management
Platform"): friendly playful flat design, white space, soft geometry, organic blobs, no gradients or shadows; grey hairlines only.

- **One typeface:** Poppins everywhere, extra-bold tight headings, tabular figures. Never set `fontFamily` or
  import `Text`/`TextInput` from react-native; use `src/text.tsx`.
- **Tokens, not hard-coded values:** colours, radii and type come from `src/theme.ts` and `src/verticals.ts`.
- **Colour:** charcoal (`#212121`, white text) primary, charcoal (`#212121`) hero/header, coral (`#ff6b3d`,
  near-black text) selection/active, flat coral/periwinkle/amber/charcoal shortcut cards, white cards
  on a white background in light mode (never grey or tinted; grey is muted text only), stronger pale-grey
  tiles/chips, near-black ink. Dark mode is Spotify-like black: dark-grey page (`#181818`), the look the app starts in,
  black/charcoal cards (`#282828`), white ink, muted grey secondary, white primary buttons and coral accents, black
  header and tab bar. A lone/odd-last shortcut tile spans full width as a wide horizontal tile.
  No gradients.
- **Radius:** sheets 28, cards 17, buttons 14, chips 12, icon buttons 14; pills only for status badges/nav dot.
- **Flat:** no shadows anywhere; white cards separate from the white background by a 1px pale-grey hairline and spacing; organic blob corners on colour cards.
- **Contrast:** muted/subtle pass AA; dark text on coral/amber fills, white on charcoal/navy.
- **Home:** charcoal illustrated header (black in dark mode; greeting, 3D object, blobs) with sheet overlapping; charcoal live-status
  card; bold section headings with grey subtitles; per-industry signature layouts (see DESIGN.md).
- **Schedule screens:** big date numeral, week strip with coral selected day, time column + card rows,
  active filled charcoal, upcoming white with grey hairline. Bottom nav: active coral + dot, small labels kept.
- **Check light and dark** for every change. Every submit gets a loading state and a success moment.
  Use `Pressable` from `src/ui.tsx`, `VerticalMark` in customer headers, `EmptyState` with the vertical
  illustration. Touch targets at least 44 px. Respect reduced motion. `Pressable` forwards slot-layout
  styles (`flex`, `alignSelf`, percentage width/height, margins, absolute positioning) from `style` to its
  animated wrapper, so it takes a flex slot like a plain view; `containerStyle` overrides the slot when it
  must differ from the surface.

## Do not remove functionality

Visual/design-system changes must not remove or break existing functionality, screens, navigation, data logic, API calls or features. Prefer token and shared-component changes over editing dozens of screen files. If a design change seems to require removing behaviour, stop and ask the owner instead.
