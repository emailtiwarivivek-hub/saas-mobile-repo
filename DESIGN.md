# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
The look follows the Razorbill website (owner, Dec 2026): black words on white, one light typeface, a 3D object
standing in rings of water, and a little colour. We copy no brand assets from any other app.

## Foundations
- **Font:** Familjen Grotesk everywhere, 400 for big text, 500 for titles and buttons, 600 at most. Import `Text`, `TextInput`
  and `AnimatedText` from `src/text.tsx`, never from react-native: it turns `fontWeight` into the matching font file. Never
  set `fontFamily` elsewhere. Page titles are `type.title` (38 px, tight); times, prices and IDs use tabular numerals (`type.mono`).
- **Black and white first:** words, buttons and surfaces use `c.ink`, `c.cta`, `c.page`, `c.line`. `c.tile` is the one soft grey, for
  quiet buttons, unselected pills and fields. Selected is always `c.cta` with `c.ctaInk`. No gradients, no shadows.
- **One colour per business:** `c.accent` (strong enough for small text) and `c.tint` (a soft fill behind it), set in
  `src/verticals.ts` for light and dark: café and restaurant orange, hotel gold, gym blue, school violet, hospital green, courier teal.
  Use it for the water under the object, the open tab, shortcut icons, pictures of dishes, charts and the unread dot. Never for
  buttons, page backgrounds or running text.
- **Water rings:** `Rings` in `src/rings.tsx`. One object stands in them: on welcome, at the top of every Home, and the
  barcode on the pass. One per screen.
- **Header (every tab):** black round initials (opens Profile), quiet business name, pass and notifications as bare line icons.
  Home then greets by name above the object; other tabs show their name as the page title.
- **Page and cards:** 24 px side padding. Shortcuts are plain rows with a hairline between (`ParcelTiles`); grouped content sits in a
  hairline box (`Card`, 20 px corners) with no fill. Buttons are 52 px pills, icon boxes are circles, sheets have 32 px top corners.
- **Welcome, sign in, code:** one welcome screen with one button; sign in and code are a title, a sentence and the field on a plain
  page. Errors use `c.danger` with words, never colour alone. Promise only what the app does.
- **Tab bar:** line icons over small words, hairline on top; the open tab takes `c.accent` and 600 weight.
- **Icons:** thin line icons, 1.5 stroke (`src/solid-icons.tsx` and lucide). The `Solid` names are left from an older set.
- **Pressable slots:** the shared `Pressable` (`src/ui.tsx`) wraps the native pressable in an animated view
  for the press scale. Slot-layout styles in `style` (`flex`/`flexGrow`/`flexShrink`/`flexBasis`, `alignSelf`,
  width/height, min/max size, margins, absolute positioning) are forwarded to that
  wrapper automatically, so a pressable takes its slot in a row/column like a plain view. Use
  `containerStyle` only to style the slot differently from the pressable surface; never wrap a `Pressable` in a sizing
  `View` just to give it a flex slot.
- **Figures and privacy:** `HeroFigure` renders integers in `ink`, decimals and units in `subtle`, and masks as `••••` when hidden.
  Money tiles use short money (₹15K) so a tile never wraps. The hide-balances choice (`useBalanceHidden` / `setBalanceHidden` in
  `src/theme.ts`) is saved on the device.
- **Light and dark:** the app starts light. Profile → Appearance offers Phone, Light and Dark, saved on the device. Check both
  modes for every change, at 390 and 320 px wide.
- **Shared primitives:** `src/ui.tsx` exports `HeroFigure`, `PeriodPill`, `FilterChip`, `DateGroupCard`, `LedgerRow`, `InfoRow`,
  `SettingRow` and `ToggleSwitch`. `customer-home/view.tsx` exports the 2-up `Figures` cards. `customer-home/home/chart.tsx` exports
  `SoftBarChart`, `TrendAreaChart` and `DonutRing` (plus `SpendChart`/`VisitsChart`), and `shared.tsx` exports `groupByDay` using the business clock.

## Patterns
- **Home per business:** greeting and object, then the business's signature (below), shortcut rows (`RequestActions`), figure tiles,
  graphs and lists. The `Deck` is the live-status card: black (soft grey in dark mode), status pill, timeline stops, swiped or tapped
  through when there are several. The objects (`src/art.tsx`) are our own models, rendered by `scripts/render-art.py` in Blender.
  No brand marks; the medicine's cross is green because the red one is protected.
- **Statuses:** `statusFill` in `src/verticals.ts`, a filled pill with dark text: yellow waiting, blue under way, green ready or done,
  red went wrong. Always with the word, never colour alone.
- **Barcode:** only courier, cafés and restaurants (owner, Dec 2026; `barcode` in `verticalConfig`). Code 39, always dark bars on white,
  because scanners can't read it inverted. Staff scan it into the web app's search. Every business keeps the QR pass, which is
  what "Check pass" takes.
- **Figure tiles:** label small and muted, figure big and tabular, small icon; tapping opens detail. Shortcut rows carry a
  real-data detail where Home already has one (next class, fees due, orders this month); no fake data.
- **Graphs** (`home/chart.tsx`): sparse daily/monthly amounts (spending, visits, deliveries) are rounded
  bars, never a line — a line turns zero days into cliff spikes. Bars take the business's accent, the selected one at full strength, zero days as a tick on a visible baseline,
  faint gridlines, headroom above the tallest bar, every day/month label centred under its bar. Trend lines
  are only for continuous series (weight, attendance %): zero-anchored, dotted points, dashed guide on the
  selected point, all labels shown. Header is composed, not floating: title + pale-grey period pill on one
  row, big tabular figure + delta left, selected readout chip right.
- **Café / restaurant Home:** wallet balance (or this month's spending) under the object, then Order food and Show pass, then any live
  orders, then Wallet activity and Past orders. A café continues with Order again and Shop by category, a restaurant with table bookings.
- **Hotel Home:** the stay key-style card first — room number big and tabular, checkout countdown pill, dashed
  perforation, check-in/check-out/bill ledger rows; it opens stay charges. No digital-key claim without a real
  key API. Upcoming stays stay in the deck; then figures, folio spend and the venue guide.
- **Order tab:** "What would you like?", search, the outlet's offers as small cards (a coupon offer fills the cart's code), pills for
  outlets, categories and filters, then plain rows: name, price and one fact, heart, and a round + that opens into − qty +.
  Dishes with choices open the item sheet first. A black cart pill slides up once anything is in the cart.
- **Cart sheet:** "Your order from …" with the item count, lines with a picture on a filled tile, price and stepper; fields;
  terms with a `Checkbox`; bill details with icons; a pay bar fixed at the bottom (total · TOTAL, "Place order ›").
- **History:** live and delivered orders first, cancelled ones after. One card per order: business and outlet · number on the card band with the status and a round icon on
  the right, the first two items as "qty ×" chips plus "& N more", one button (filled "Track order" while live,
  tinted "View details" once cancelled); a delivered order has two side by side, tinted "Reorder" and outlined
  "Rate order" (or its stars once rated), then "Ordered … · Bill total ₹x".
- **Reorder and rating:** Reorder puts a delivered order's dishes back in the cart at its outlet (with the same options) and
  opens Order; dishes that are sold out or need a choice the old order lacks are left out, with a toast saying how many.
  Rate order opens a sheet: five large stars, an optional note and "Send rating", confirmed inline.
- **Gym Home and Classes:** membership/next-class deck, then a Mon–Sun week strip from real check-ins (today
  filled black, visited days pale-grey with tabular counts; no invented streak). Classes are flat ledger
  rows: tabular time, duration, trainer/site, spots left, Book/Cancel/Full preserved. A booked class row is
  filled black with white text throughout;
  upcoming rows stay white with a grey hairline . Day pickers are rounded day cells, selected black, today ringed.
- **School Home, Timetable, Fees:** next lessons deck, week-at-a-glance strip, timetable as a full-width time
  ledger (tabular time column, subject, teacher/room, next lesson filled black with "Next" pill). Fees are
  a ticket card: big tabular total, perforated dashed divider, due ledger rows with pay/share, overdue pill.
- **Hospital Home:** next-dose deck leads, dose timeline with black next marker and tabular times, then a
  prescriptions-and-refills ledger from real prescription end dates ("Ends in N days" pill at 7 days or fewer).
  No prescription-upload hero unless a real upload/request function exists.
- **Timelines:** the dose schedule (hospital) is a line of nodes with muted past steps and an accent for the next dose.
- **Courier:** Home leads with tracking search (white field with grey hairline, round black button), then the first
  active parcel as a route card — origin to destination, green route line with a black ring at the parcel, tabular booked/expected dates —
  with remaining active parcels in the deck. Parcel detail repeats the route card above the tracking timeline.
- **Profile:** round black initials, name and business, the figure tiles, then
  "Your information" rows (round icon, label, chevron): Order history, Switch profile,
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
Status colours are shared and encode meaning; the accent is the business's own.

| Business | Home signature | Colour | Object |
|---|---|---|---|
| Café / restaurant | live order status, wallet and order buttons | orange | coffee cup |
| Hotel (guests and residents; staff and other customers see the café row) | stay key-style card first | gold | reception bell |
| Gym | week strip, class ledger | blue | dumbbell |
| School | time ledger, fees ticket | violet | books and a graduation cap |
| Hospital | next-dose timeline, refills ledger | green | medicine bottle |
| Courier | route card, tracking timeline | teal | parcel |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Figures` and `Section` in
  `customer-home/view.tsx`, the deck, drawings and barcode in `customer-home/home/`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
