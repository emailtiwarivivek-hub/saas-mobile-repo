# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
We copy no brand: no names, logos, colours or artwork from any other app. The in-business screens match the
approved design gallery: white/pale-blue ambience, solid Blade blue, navy ink, flat bordered cards, ledger
rows with dotted price leaders, and one signature layout per industry (below).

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
- **Header:** greeting header on the pale page (no navy band, no rounded sheet): Home greets by first name
  ("Good morning, …") with the business name muted beneath; other tabs show the tab name and business. Avatar
  initials in a Blade blue rounded square (taps to Profile), then pass and notifications as outlined paper
  buttons with navy icons. Status bar is dark in light mode, light in dark mode.
- **Page and cards:** `look` in `src/verticals.ts`. Light: page pale `#f7f9fc`, cards white with a 1 px `#d9e2f0`
  edge (`c.edge`), icon tiles pale blue (`c.tile`/`c.chip`). Dark: page `#1b1b1b`, cards `#282828` with 1 px
  hairlines. No shadows, 4 px spacing grid.
  Radius is a deliberate scale, not one big squircle: cards 14 px (deck focal card 18 px), buttons and inputs 12 px, chips 8 px;
  pills are only for status badges, dots and the tab bar. Primary buttons are Blade blue (`#1d4ed8`) in light mode and white in dark mode;
  headings and body ink are navy (`#0b1e4b`) in light mode. Muted and subtle text (`#46597e` / `#5b6e94` light, `#b0b0b0` / `#a3a3a3`
  on dark cards) pass WCAG AA at small sizes — do not lighten them.
- **Tab bar:** gallery bottom navigation — full-width paper bar with a top 1 px border, every tab shows icon and
  label, the open tab is Blade blue (white in dark mode), the rest muted. No black pill.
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
- **Colour:** white and pale-blue surfaces carry the chrome, Blade blue (`#1d4ed8`) is the one primary action colour in light mode,
  and colour beyond that comes only from status pills and graphs — where it encodes meaning. Deck/live-status cards are
  white or pale-blue tints, never a rainbow stack; the focal band is navy with white ink. No purple gradients, no cream
  backgrounds, no new dark sections. Text on a status fill is always `#1b1b1b`.
  Green (`c.success`) only confirms something succeeded; red (`c.danger`) only marks a problem (cancelled, overdue, absent).
  The deck focal card carries the one signature move: a diagonal Blade cut on its top-right corner (`deck.tsx`); everything
  else stays flat and quiet.

## Patterns
- **Home per business:** each industry leads with its gallery signature (below), then shortcut tiles
  (`RequestActions`), the customer number as a barcode (`CounterPass`), figure tiles, graphs and lists. The
  `Deck` is the live-status card: white/pale-blue, 1 px border, Blade cut corner, status pill, timeline stops,
  the business's 3D object small and plain at the bottom right, swiped or tapped through when there are several.
  Section headings sit outside/above their card.
  The objects (`src/art.tsx`) are our own models in natural, bright colours (kraft parcel, gold bell, orange medicine bottle), rendered by `scripts/render-art.py`
  in Blender, so they sit on any card colour. No brand marks; the medicine's cross is green because the red one is protected.
- **Statuses:** one colour each, from `statusFill` in `src/verticals.ts`, as a filled pill with dark text: yellow waiting (placed,
  booked, open), violet under way (preparing, in transit), mint nearly there (ready, out for delivery), green done (delivered,
  resolved), coral went wrong (cancelled, failed, overdue). On a deck card the pill is only outlined, as the card is coloured.
  Progress bars are green. Always with the word, never colour alone.
- **Barcode:** Code 39, always dark bars on white, because scanners can't read it inverted. Staff scan it into the web app's
  search; "Check pass" takes only the QR pass.
- **Figure tiles:** figure big and tabular, label small and muted, icon in a pale-blue square; tapping opens
  detail. Category tiles and shortcut tiles use the same pale-blue square icon tile — no pastel rotation, no discs.
- **Café / restaurant Home:** live orders lead (live-status deck above the shortcut tiles when orders are open);
  "Order again" is ledger rows in one bordered card — name, dotted price leader, tabular price, blue ADD/Choose;
  "Shop by category" tiles with pale-blue square icons and item counts. Table booking uses 8 px time chips,
  selected Blade blue.
- **Hotel Home:** the stay key-style card first — room number big and tabular, checkout countdown pill, dashed
  perforation, check-in/check-out/bill ledger rows; it opens stay charges. No digital-key claim without a real
  key API. Upcoming stays stay in the deck; then figures, folio spend and the venue guide.
- **Order tab:** search box on top, then the outlet's offers (its banners) as a sideways strip of small cards; a
  coupon offer has a dashed code pill and "Apply", which fills the cart's coupon and turns into a green "Applied"; a left sidebar of outlets (or categories with one outlet), round picture, label and an
  blue rail on the chosen one; a white pane with category chips, the shelf name and a two-column grid of white product
  cards (picture, name, one meta line, price with dotted leader to an outlined ADD; "BUY AGAIN" on dishes ordered before, else "BESTSELLER" on popular ones; a star rating with its review count
  replaces the meta line when the dish has one).
  ADD turns into − qty + in place (Blade blue); customisable items open the item sheet first. A Blade blue cart
  bar slides up from the bottom once anything is in the cart.
- **Cart sheet:** "Your order from …" with the item count, lines with a picture on a filled tile, price and stepper; fields;
  terms with a `Checkbox`; bill details with icons; a pay bar fixed at the bottom (total · TOTAL, "Place order ›").
- **History:** live and delivered orders first, cancelled ones after. One card per order: business and outlet · number on a grey band with the status and a round icon on
  the right, the first two items as "qty ×" chips plus "& N more", one button (filled "Track order" while live,
  tinted "View details" once cancelled); a delivered order has two side by side, tinted "Reorder" and outlined
  "Rate order" (or its stars once rated), then "Ordered … · Bill total ₹x".
- **Reorder and rating:** Reorder puts a delivered order's dishes back in the cart at its outlet (with the same options) and
  opens Order; dishes that are sold out or need a choice the old order lacks are left out, with a toast saying how many.
  Rate order opens a sheet: five large stars, an optional note and "Send rating", confirmed inline.
- **Gym Home and Classes:** membership/next-class deck, then a Mon–Sun week strip from real check-ins (today
  filled Blade blue, visited days pale blue with tabular counts; no invented streak). Classes are bordered ledger
  rows: tabular time, duration, trainer/site, spots left (blue at 3 or fewer), Book/Cancel/Full preserved.
  Day pickers are square day cells, selected Blade blue, today ringed.
- **School Home, Timetable, Fees:** next lessons deck, week-at-a-glance strip, timetable as a full-width time
  ledger (tabular time column, subject, teacher/room, next lesson with blue left rule and "Next" pill). Fees are
  a ticket card: big tabular total, perforated dashed divider, due ledger rows with pay/share, overdue pill.
- **Hospital Home:** next-dose deck leads, dose timeline with blue next marker and tabular times, then a
  prescriptions-and-refills ledger from real prescription end dates ("Ends in N days" pill at 7 days or fewer).
  No prescription-upload hero unless a real upload/request function exists.
- **Timelines:** the dose schedule (hospital) is a line of nodes with muted past steps and an accent for the next dose.
- **Courier:** Home leads with tracking search (white bordered field, square Blade blue button), then the first
  active parcel as a route card — origin to destination, blue/green route line, tabular booked/expected dates —
  with remaining active parcels in the deck. Parcel detail repeats the route card above the tracking timeline.
- **Profile:** left-aligned header with blue initials square, name and business, the figure tiles, then
  "Your information" rows (pale-blue square icon tile, label, chevron): Order history, Switch profile,
  Appearance, and Log out on its own.

## Motion
- Every pressable scales down slightly while held (`Pressable` in `src/ui.tsx`).
- Submits show a spinner in the button (`Action loading`).
- Success: an order shows `SuccessMoment` (circle pops, tick draws, then the live ticket); bookings and sign-in
  show a toast (`showToast` in `src/toast.tsx`). Inside a sheet, confirm inline instead, because a sheet covers the toast.
- Failure: a wrong code shakes the code boxes (`useShake`); cart errors bump into view.
- Short ease-out, 120–320 ms; everything is skipped when the phone asks for reduced motion (see AGENTS.md).

## Per business

Every business shares the type, chrome and parts; the Home signature layout, object and icon change per business.
Deck/live-status cards are white/pale-blue for every business; status colours are shared and encode meaning.

| Business | Home signature | Graph | Object |
|---|---|---|---|
| Café / restaurant | live order status, ledger menu rows | Blade blue | coffee cup |
| Hotel (guests and residents; staff and other customers see the café row) | stay key-style card first | muted teal | reception bell |
| Gym | week strip, class ledger | Blade blue | dumbbell |
| School | time ledger, fees ticket | Blade blue | books and a graduation cap |
| Hospital | next-dose timeline, refills ledger | muted teal | medicine bottle |
| Courier | route card, tracking timeline | Blade blue | parcel |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Figures` and `Section` in
  `customer-home/view.tsx`, the deck, drawings and barcode in `customer-home/home/`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
