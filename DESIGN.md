# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
We copy no brand: no names, logos, colours or artwork from any other app.

## Foundations
- **Font:** Plus Jakarta Sans (Google Fonts, `@expo-google-fonts/plus-jakarta-sans`), loaded in `App.tsx`. Import `Text`,
  `TextInput` and `AnimatedText` from `src/text.tsx`, never from react-native: it turns `fontWeight` into the matching font file.
  Never set `fontFamily`. Soft weights: headings 600 (22 px page titles, 17–18 px card titles), labels 13 px 500, body 400;
  ink `#16181d` (`#ededed` dark), muted `#6b7280` (`#a6a6a6` dark), subtle `#9ca3af` (`#8c8c8c` dark) for decimals, units and axis labels.
- **Page and cards:** a white page `#ffffff` (neutral charcoal `#161616` dark) with cards `#ffffff` (`#1c1c1c` dark),
  tile fills `#f2f3f7` (`#272727` dark) and 1 px line borders/dividers `#eceef2` (`#303030` dark): 22 px continuous radius (`borderCurve: 'continuous'`),
  no shadows in either mode, on a 4 px spacing grid. Primary pill CTAs (`Action primary`)
  use charcoal `cta`/`ctaInk` (`#16181d`/`#ffffff` light, `#ededed`/`#161616` dark; on-band buttons keep on-band ink). Segmented controls
  use bordered pill segments with an accent sliding pill. The bottom tab bar is a floating black pill (`#080808`, with a 1 px `line` border
  and `#303030` tab circles in dark mode) with an accent circle behind the active icon. The focal card (`Card band`) is a gradient from the business's deep band colour into its accent,
  with two soft light circles (`Glow`), white text and a full-width white pill button.
- **Figures and privacy:** tabular numbers (`HeroFigure` renders integers in `ink`, decimals/units in `subtle`, and masks as `••••` when hidden).
  Money tiles use short money (₹15K) so a tile never wraps. A persisted hide-balances preference (`useBalanceHidden` / `setBalanceHidden` in
  `src/theme.ts`) lives alongside the appearance setting.
- **Light and dark:** Profile → Appearance offers Phone, Light and Dark. The choice is saved on the device
  (`setThemeMode` in `src/theme.ts`); Phone follows the system setting. Check both modes for every change.
- **Shared primitives:** `src/ui.tsx` exports `HeroFigure`, `PeriodPill`, `FilterChip`, `DateGroupCard`, `LedgerRow`, `InfoRow`,
  `SettingRow` and `ToggleSwitch`. `customer-home/view.tsx` exports compact 2-up `Figures` cards (label top-left, tinted round icon top-right,
  22 px bold tabular figure bottom-left, optional caption). `customer-home/home/chart.tsx` exports `SoftBarChart`, `TrendAreaChart` and
  `DonutRing` (plus `SpendChart`/`VisitsChart`), and `shared.tsx` exports `groupByDay` using the business clock.
- **Colour:** neutrals carry the chrome. Each business has one accent for its focal band, ADD buttons,
  steppers, the cart bar and selection. Green (`c.success`) only confirms something succeeded;
  red (`c.danger`) only marks a problem (cancelled, overdue, absent).

## Patterns
- **One Home for every business:** the same order top to bottom. A small muted greeting over the business name, then the
  headline (its last words in the accent). Then one gradient card holding the thing that matters now (membership,
  next dose, next lesson, parcel; food shows its live order as a white card and the gradient "Let's order" card).
  Then the figure tiles, then sections as cards. `Banner` and `Hero` draw the gradient cards for all of them.
- **Figure tiles:** figure big, label small and muted, each with an icon on its own soft colour from `pastels`
  (`src/verticals.ts`); tapping opens detail. Category tiles on Home and in the Order sidebar use the same six colours.
- **Home (food and hotel):** the newest live order, "N more in progress", a "Let's order" card, "Order again" product
  cards, then "Shop by category": white cards two a row, each with its icon on a soft colour, its name and item count
  (outlets when there are several, else categories); tapping opens the menu there.
- **Order tab:** search box on top, then the outlet's offers (its banners) as a sideways strip of small cards; a
  coupon offer has a dashed code pill and "Apply", which fills the cart's coupon and turns into a green "Applied"; a left sidebar of outlets (or categories with one outlet), round picture, label and an
  accent bar on the chosen one; a grey pane with category chips, the shelf name and a two-column grid of white product
  cards (picture, name, one meta line, price and an outlined ADD; "BUY AGAIN" on dishes ordered before, else "BESTSELLER" on popular ones; a star rating with its review count
  replaces the meta line when the dish has one).
  ADD turns into − qty + in place; customisable items open the item sheet first. A cart bar in the business
  colour slides up from the bottom once anything is in the cart.
- **Cart sheet:** "Your order from …" with the item count, lines with a bordered picture, price and stepper; fields;
  terms with a `Checkbox`; bill details with icons; a pay bar fixed at the bottom (total · TOTAL, "Place order ›").
- **History:** live and delivered orders first, cancelled ones after. One card per order: business and outlet · number on a grey band with the status and a round icon on
  the right, the first two items as "qty ×" chips plus "& N more", one button (filled "Track order" while live,
  tinted "View details" once cancelled); a delivered order has two side by side, tinted "Reorder" and outlined
  "Rate order" (or its stars once rated), then "Ordered … · Bill total ₹x".
- **Reorder and rating:** Reorder puts a delivered order's dishes back in the cart at its outlet (with the same options) and
  opens Order; dishes that are sold out or need a choice the old order lacks are left out, with a toast saying how many.
  Rate order opens a sheet: five large stars, an optional note and "Send rating", confirmed inline.
- **Day pickers:** Classes (gym) and Timetable (school) show one day at a time under a row of day pills; the chosen day is
  filled with the primary colour. Gym classes show spots left (accent at 3 or fewer) and a disabled "Full" pill.
- **Timelines:** the dose schedule (hospital) is a line of nodes with muted past steps and an accent for the next dose.
- **Courier:** has its own look, set in `verticals.ts` (`font`, `flat`, `palette`, `largeTitle`): Poppins, mostly at 400 and
  500; borderless cards (`#282828` on `#1b1b1b`, `#f3f4f8` on white); a large page title with outlined round buttons; solid
  icons (`src/solid-icons.tsx`). Home leads with tracking search, two shortcut tiles and a swipeable deck of active parcels in
  yellow, violet and coral with our own box art, then the customer number as a Code 39 barcode: always dark bars on white,
  because scanners can't read it inverted. Staff scan it into the web app's search; "Check pass" takes only the QR pass.
  Parcel cards show hub to destination as a dot, a green line and a ring, with the booked and due dates below.
- **Profile:** name and business with initials, the figure tiles, then "Your information" rows (icon on a grey tile,
  label, chevron): Order history, Switch profile, Appearance, and Log out on its own.

## Motion
- Every pressable scales down slightly while held (`Pressable` in `src/ui.tsx`).
- Submits show a spinner in the button (`Action loading`).
- Success: an order shows `SuccessMoment` (circle pops, tick draws, then the live ticket); bookings and sign-in
  show a toast (`showToast` in `src/toast.tsx`). Inside a sheet, confirm inline instead, because a sheet covers the toast.
- Failure: a wrong code shakes the code boxes (`useShake`); cart errors bump into view.
- Short ease-out, 120–320 ms; everything is skipped when the phone asks for reduced motion (see AGENTS.md).

## Per business

Every business shares the type, layout and parts; only the accent, its tint, the gradient's band colour and the icon change.
The courier is the exception (see Courier above).

| Business | Accent | Band | Character |
|---|---|---|---|
| Café / restaurant | burnt orange `#c2410c` | deep rust | grid menu, order-again strip, live ticket |
| Hotel | forest green `#166534` | deep green | current stay and room service |
| Gym | orange `#ea580c` | deep orange | membership card with days-left ring, class booking |
| School | blue `#1d4ed8` | navy | next lesson band, pastel subject tints |
| Hospital | teal `#0f766e` | deep teal | next dose band, dose schedule |
| Courier | black, with yellow `#f9cd61`, violet `#7679fe` and coral `#f66554` | near-black | active parcel deck, tracking cards and labelled tabs |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Banner` and `Hero` in
  `customer-home/view.tsx`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `prompt`, `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
