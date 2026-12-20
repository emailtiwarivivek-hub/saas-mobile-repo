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

## Design rules (unslop)

Full detail in `DESIGN.md`. The non-negotiables:

- **Two typefaces, one pairing:** Space Grotesk for display (titles, headings, figures — 17 px and up), Plus Jakarta Sans for body/UI text. No third typeface. Never set `fontFamily` or import `Text`/`TextInput` from react-native; use `src/text.tsx`, which maps `fontWeight` (and size, for display) to font files. Figures use tabular numerals.
- **Tokens, not hard-coded values:** colours, radii and type come from `src/theme.ts` and `src/verticals.ts` (`c.heading`, `c.primary`, `c.buttonRadius`, `c.success`, …). Screens read tokens; they never hard-code colours or sizes that a token already owns.
- **Colour discipline:** white/pale surfaces, navy ink (`#0b1e4b`), Blade blue (`#1d4ed8`) as the one primary action colour in light mode (white CTAs in dark mode). Colour beyond that only where it encodes meaning: status pills and graphs. In-business screens match the approved design gallery: greeting header, white/pale-blue live-status cards, ledger rows with dotted leaders, labelled bottom navigation, and one signature Home layout per industry (see DESIGN.md). No purple gradients, no cream backgrounds, no new dark sections, no gradient-as-default on components.
- **Radius scale:** cards 14, buttons/inputs 12, chips 8. Pills only for status badges, dots and the tab bar. No radius/pill soup.
- **Contrast:** muted/subtle tokens pass WCAG AA at small sizes in both modes. Never lighten them or hard-code a paler grey for text.
- **Flat and quiet:** 1 px borders, no shadows. The one signature move is the diagonal Blade cut on live-status cards (`src/ribs/customer-home/home/deck.tsx`); everything else stays quieter. No bounce/elastic easing, no decorative blur, no identical-card-grid filler, no sequenceless 01/02/03 markers.
- **Check light and dark** for every change (Profile → Appearance: Phone / Light / Dark).
- Every submit gets a loading state (`Action loading`) and a success moment (`SuccessMoment`, `showToast`, or an inline tick inside sheets). Use `Pressable` from `src/ui.tsx`, `VerticalMark` in customer headers, `EmptyState` with the vertical illustration. Touch targets at least 44 px. Respect reduced motion.

## Do not remove functionality

Visual/design-system changes must not remove or break existing functionality, screens, navigation, data logic, API calls or features. Prefer token and shared-component changes over editing dozens of screen files. If a design change seems to require removing behaviour, stop and ask the owner instead.
