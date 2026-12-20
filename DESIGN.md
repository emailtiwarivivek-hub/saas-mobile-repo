# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
We copy no brand: no names, logos, colours or artwork from any other app.

## Foundations
- **Font:** one pairing everywhere — Space Grotesk for display (titles, headings, figures: anything set at 17 px or larger)
  and Plus Jakarta Sans for body and UI text, mostly 400 and 500, with 600 only for the key thing on a card. No third or
  fourth typeface. Import `Text`, `TextInput` and `AnimatedText` from `src/text.tsx`, never from react-native: it turns
  `fontWeight` (and size, for display) into the matching font file. Never set `fontFamily` elsewhere.
- **Get started:** three swipeable pages on the pale blue backdrop (`#e9f0fd` light, page colour dark; `welcome/view.tsx`).
  One counter ticket (`welcome/art.tsx`) carries the page: white/paper card, 1 px edge, 14 px radius, the diagonal Blade cut on its
  top-right corner and a perforated dashed divider. Its face cross-fades with the swipe — the seven 3D objects plainly labelled
  (café to courier), then live ledger rows (order ready, class booked, parcel out), then the pass barcode with wallet and fees rows.
  No orbit, no pastel circles, nothing floats. Below, on a white/paper sheet: three progress segments (current fills Blade blue),
  left-aligned Space Grotesk title, one operational sentence, and a 56 px Blade blue button (12 px radius; white in dark mode).
  Skip is a quiet text button and goes straight to sign in. Promise only what the app does. Everything stands still with reduced motion.
- **Sign in, code:** the same ticket above the sheet, standing still on its first face; it hides when the keyboard leaves too little room.
  Left-aligned title and sentence, label close above the field, 12 px-radius input with a Blade blue focus border, errors in
  `c.danger` with words (never colour alone), then a 56 px button (`Action large`). Code boxes are 60 px, 12 px radius, tabular
  Space Grotesk digits; the active box takes the blue focus border, an error turns every border danger. These screens follow the
  appearance setting like the rest of the app — pale backdrop and white sheet in light mode, charcoal page and paper in dark mode,
  status bar matched to the backdrop.
- **Top bar:** only the page name (28 px, 500, white) and two outlined 56 px round buttons: pass and notifications. It is
  navy (`#0b1e4b`, `topBar` in `src/verticals.ts`) in light mode and the page colour in dark mode.
- **Page and cards:** `look` in `src/verticals.ts`. Dark: page `#1b1b1b`, cards `#282828`, discs `#3f3f3f`. Light: page white,
  cards and discs white with a 1 px `#d9e2f0` edge (`c.edge`), never grey. Dark cards are plain fills. No shadows, 4 px spacing grid.
  Radius is a deliberate scale, not one big squircle: cards 14 px (deck focal card 18 px), buttons and inputs 12 px, chips 8 px;
  pills are only for status badges, dots and the tab bar. Primary buttons are Blade blue (`#1d4ed8`) in light mode and white in dark mode;
  headings and body ink are navy (`#0b1e4b`) in light mode. Muted and subtle text (`#46597e` / `#5b6e94` light, `#b0b0b0` / `#a3a3a3`
  on dark cards) pass WCAG AA at small sizes — do not lighten them.
- **Tab bar:** a full-width black pill; the open tab is a white pill that slides and shows its icon and name in black.
- **Icons:** solid ones (`src/solid-icons.tsx`) for tabs, tiles and deck cards.
- **Figures and privacy:** tabular numbers (`HeroFigure` renders integers in `ink`, decimals/units in `subtle`, and masks as `••••` when hidden).
  Money tiles use short money (₹15K) so a tile never wraps. A persisted hide-balances preference (`useBalanceHidden` / `setBalanceHidden` in
  `src/theme.ts`) lives alongside the appearance setting.
- **Light and dark:** Profile → Appearance offers Phone, Light and Dark. The choice is saved on the device
  (`setThemeMode` in `src/theme.ts`); Phone follows the system setting. Check both modes for every change.
- **Shared primitives:** `src/ui.tsx` exports `HeroFigure`, `PeriodPill`, `FilterChip`, `DateGroupCard`, `LedgerRow`, `InfoRow`,
  `SettingRow` and `ToggleSwitch`. `customer-home/view.tsx` exports compact 2-up `Figures` cards (label top-left, tinted round icon top-right,
  22 px bold tabular figure bottom-left, optional caption). `customer-home/home/chart.tsx` exports `SoftBarChart`, `TrendAreaChart` and
  `DonutRing` (plus `SpendChart`/`VisitsChart`), and `shared.tsx` exports `groupByDay` using the business clock.
- **Colour:** white and pale surfaces carry the chrome, Blade blue (`#1d4ed8`) is the one primary action colour in light mode,
  and colour beyond that comes from the deck cards, the status pills and the graphs (`graph` per business) — where it encodes
  meaning. No purple gradients, no cream backgrounds, no new dark sections. Text on a coloured fill is always `#1b1b1b`.
  Green (`c.success`) only confirms something succeeded; red (`c.danger`) only marks a problem (cancelled, overdue, absent).
  The deck focal card carries the one signature move: a diagonal Blade cut on its top-right corner (`deck.tsx`); everything
  else stays flat and quiet.

## Patterns
- **One Home for every business:** the same order top to bottom. Shortcut tiles (`RequestActions`: the business's
  own, then the requests its desk accepts; none when there are neither; the courier puts parcel search above them), then the
  `Deck`: coloured cards for what matters now (parcels, live orders, the stay, the membership, next lessons, next doses),
  swiped or tapped through, each with the business's 3D object running off its corner (`home/art.tsx`: parcel, coffee cup, bell,
  dumbbell, books, medicine). Then the customer number as a barcode (`CounterPass`), the figure tiles, graphs and lists.
  The objects (`src/art.tsx`) are our own models in natural, bright colours (kraft parcel, gold bell, orange medicine bottle), rendered by `scripts/render-art.py`
  in Blender, so they sit on any card colour. No brand marks; the medicine's cross is green because the red one is protected.
- **Statuses:** one colour each, from `statusFill` in `src/verticals.ts`, as a filled pill with dark text: yellow waiting (placed,
  booked, open), violet under way (preparing, in transit), mint nearly there (ready, out for delivery), green done (delivered,
  resolved), coral went wrong (cancelled, failed, overdue). On a deck card the pill is only outlined, as the card is coloured.
  Progress bars are green. Always with the word, never colour alone.
- **Barcode:** Code 39, always dark bars on white, because scanners can't read it inverted. Staff scan it into the web app's
  search; "Check pass" takes only the QR pass.
- **Figure tiles:** figure big, label small and muted, each with an icon on its own soft colour from `pastels`
  (`src/verticals.ts`); tapping opens detail. Category tiles on Home and in the Order sidebar use plain white discs.
- **Home (food and hotel):** the deck holds live orders, the wallet or the stay; then "Order again" product cards and
  "Shop by category": two a row with a round icon, name and item count (outlets when there are several, else categories).
- **Order tab:** search box on top, then the outlet's offers (its banners) as a sideways strip of small cards; a
  coupon offer has a dashed code pill and "Apply", which fills the cart's coupon and turns into a green "Applied"; a left sidebar of outlets (or categories with one outlet), round picture, label and an
  accent bar on the chosen one; a white pane with category chips, the shelf name and a two-column grid of white product
  cards (picture, name, one meta line, price and an outlined ADD; "BUY AGAIN" on dishes ordered before, else "BESTSELLER" on popular ones; a star rating with its review count
  replaces the meta line when the dish has one).
  ADD turns into − qty + in place; customisable items open the item sheet first. A cart bar in the business
  colour slides up from the bottom once anything is in the cart.
- **Cart sheet:** "Your order from …" with the item count, lines with a picture on a filled tile, price and stepper; fields;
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
- **Courier:** Home leads with tracking search. Parcel cards show hub to destination as a dot, a green line and a ring,
  with the booked and due dates below.
- **Profile:** name and business with initials, the figure tiles, then "Your information" rows (icon on a white tile,
  label, chevron): Order history, Switch profile, Appearance, and Log out on its own.

## Motion
- Every pressable scales down slightly while held (`Pressable` in `src/ui.tsx`).
- Submits show a spinner in the button (`Action loading`).
- Success: an order shows `SuccessMoment` (circle pops, tick draws, then the live ticket); bookings and sign-in
  show a toast (`showToast` in `src/toast.tsx`). Inside a sheet, confirm inline instead, because a sheet covers the toast.
- Failure: a wrong code shakes the code boxes (`useShake`); cart errors bump into view.
- Short ease-out, 120–320 ms; everything is skipped when the phone asks for reduced motion (see AGENTS.md).

## Per business

Every business shares the type, layout and parts; only the deck colours, the graph colour, the object and the icon change.

| Business | Deck colours, in order | Graph | Object |
|---|---|---|---|
| Café / restaurant | yellow, violet, mint | coral | coffee cup |
| Hotel (guests and residents; staff and other customers see the café row) | mint, yellow, violet | teal | reception bell |
| Gym | coral, yellow, violet | coral | dumbbell |
| School | violet, yellow, coral | violet | books and a graduation cap |
| Hospital | teal, violet, yellow | teal | medicine bottle |
| Courier | yellow, violet, coral | violet | parcel |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Figures` and `Section` in
  `customer-home/view.tsx`, the deck, drawings and barcode in `customer-home/home/`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
