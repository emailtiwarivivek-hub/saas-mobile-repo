This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- This app is mainly for customers. Owners and staff get a small area in `src/ribs/staff/` to see what needs attention, decide approvals and read alerts; the rest of their work belongs in the Blade web app. Keep the two apart: customer screens never show staff data. The server decides what each role may see; `src/lib/staff.ts` only picks the tabs.
- Root attaches LoggedOut (Welcome → SignIn → CustomerCode, or StaffSignIn), CustomerLoggedIn (ProfilePicker or CustomerHome) or Staff, by the saved session's `kind`. CustomerHome attaches Home, the tabs configured for the profile in src/verticals.ts, and Profile. Order and Orders present their own sheets.
- Web is only a test target. The routers handle Android back with `BackHandler`.
- Do not add Expo Router or another navigation library unless the owner decides to adopt it.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## UI checklist

The look of every business (type, shapes, colour use, focal band) is defined in DESIGN.md and its tokens live in `src/verticals.ts` and `src/theme.ts`. Read DESIGN.md before changing any screen (its "Where each business lives" says which files are shared); use `Card band` for a focal block and theme tokens (`c.heading`, `c.primary`, `c.buttonRadius`, `c.success`) instead of hard-coded colours or sizes. Never set `fontFamily` or import `Text`/`TextInput` from react-native: use `src/text.tsx`, which maps `fontWeight` to Poppins — the only typeface in the app (headings 17 px+ render at least bold). Give every submit a loading state (`Action loading`) and a success moment (`SuccessMoment`, `showToast` or an inline tick inside sheets).

1. Give each screen one focal point. Lead Home with the open order or the business-specific summary. Keep pull-to-refresh on customer lists. Order cards show the number, amount and live progress.
2. Use a 4/8 spacing scale, usually 8, 16, 24 and 32. Keep labels close to inputs and separate groups. Use three columns for five or six tools and four for four or eight. Keep long labels readable.
3. Use Poppins and a small type scale: extra-bold tight headings, bold card titles, small grey metadata, tabular figures. Supporting text uses the muted/subtle tokens, which pass WCAG AA — never lighten them.
4. Reference palette: charcoal primary and hero/header (white primary in dark, the look the app starts in), coral selection/active, flat coral/periwinkle/amber/charcoal shortcut cards with blob corners, white cards on white background with pale-grey hairline (never grey/tinted fills, no shadows), stronger pale-grey tiles, near-black ink. Dark mode is Spotify-like black (near-black page, charcoal cards, white ink, black header/tab bar). A lone shortcut tile spans full width. No gradients. Check light and dark modes.
5. Use real API figures and names. Show loading, empty and error states explicitly.
6. Use the radius scale (sheets 28, cards 17, buttons 14, chips 12; pills only for status badges and the nav dot), smaller nested corners, no shadows — white surfaces separate by pale-grey hairline and spacing. Align icons with text and use consistent sizes and strokes. Give icon buttons labels and at least 44 px touch targets.
7. Use built-in Animated or LayoutAnimation. Sheets slide up and accept a downward drag where dismissible. Grow OrderDetail from its card, cross-fade tabs. Ease out over about 220 ms opening and 160 ms closing. Skip transitions when the OS requests reduced motion.

8. Use `VerticalMark` in customer headers and `EmptyState` with the vertical illustration, one sentence and an available action. Use `Pressable` from `src/ui.tsx` for interactive cards and controls. Keep order history compact under “Earlier” and preserve the full live ticket.
9. Wrap first-loaded screen content in `EntranceGroup`. Wrap visible sections and keyed list rows in `Entrance` for an 8 px rise with a 40 ms stagger capped at six positions. Keep the group mounted across refreshes. Inside a refreshable `ListPage`, pass a stable data revision to `RefreshRow` for a single highlight after a manual refresh.
10. Use `useTransition` for changing progress and `useBump` for one-shot feedback. Drive transforms and opacity natively and use the JS driver for widths, SVG strokes and formatted figures. Use `CountUp` for first-show amounts and percentages and `Skeleton` for loading. Keep transitions within 120–320 ms, with 500 ms for number counts. Only skeletons repeat. Respect `useReducedMotion()` and show the final value immediately when enabled.
