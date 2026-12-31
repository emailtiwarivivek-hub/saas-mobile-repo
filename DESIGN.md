# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
The visual system follows the owner's reference (Figma Community "Schedule Management Platform" by Ilia
Utkin): friendly playful flat design, lots of white space, soft geometry, no gradients,
no heavy shadows, no hard borders. We copy no brand assets: no names, logos or artwork from any other app.

## Foundations
The **Icons**, **Colour**, **Home hero** and **Page and cards** rules below win over any older mention in this file, blobs included.

- **Font:** Poppins everywhere — the reference's rounded geometric sans. Extra-bold (700/800) tight headings,
  bold card titles, small grey metadata; tabular numerals for times, prices and IDs. Import `Text`, `TextInput`
  and `AnimatedText` from `src/text.tsx`, never from react-native: it turns `fontWeight` into the matching font
  file (headings at 17 px+ render at least bold). Never set `fontFamily` elsewhere.
- **Get started:** three swipeable pages on the blue backdrop. One white
  rounded card (24 px radius) carries the page — the seven 3D objects plainly labelled (café to courier), then
  live rows (order ready, class booked, parcel out), then the pass QR code with wallet and fees rows. Below, a
  white sheet with large rounded top corners (28 px): progress segments (current fills blue), bold title, one
  operational sentence, and a 58 px blue button (16 px radius, white text for contrast). Skip is a quiet
  text button and goes straight to sign in. Promise only what the app does. Reduced motion respected.
- **Sign in, code:** the same card above the white sheet on blue, standing still on its first face; it hides when
  the keyboard leaves too little room. Bold title and sentence, label close above the field, white input with a pale-blue hairline and
  a blue focus border, errors in `c.danger` with words (never colour alone), then a 56 px blue button
  (`Action large`, white text). Code boxes are 60 px, tabular Poppins digits; the active box takes the blue
  focus border, an error turns every border danger. Status bar is light on the blue backdrop in both modes.
- **Header (every tab):** blue illustrated panel with organic blob shapes, and the content
  sheet overlapping it with 28 px rounded top corners; status bar light in both modes. Home: utility
  row (avatar initials in a blue rounded square, taps to Profile; pass/notifications as solid blue
  rounded-square buttons) above a full-width greeting — "Good evening," then the first name on its own line
  (wraps, never ellipsizes) — with the business name in pale-blue beneath and the business's 3D object small
  at the lower right, wholly inside the blue, clear of the buttons and the sheet edge. Other tabs: compact
  single row (avatar, bold white tab name, pale-blue business beneath, buttons), blobs only, same sheet
  overlap — the sheet covers only empty blue, never the title or first content. The profile picker uses the
  same blue header with the white sheet below it; vertical marks stroke their icon in a contrasting ink on
  the tint fill, never tint-on-tint.
- **Page and cards:** colours are in `src/theme.ts` only. Off-white page, white cards with no visible edge and no shadow; dark mode is a
  near-black page with dark cards. Radius: sheets 28 px, cards 17 px, inputs 14 px, chips 12 px; buttons, the period switch and header
  buttons are fully round.
- **Home hero (owner, 31 Dec 2026, after a Dribbble expense tracker):** `Hero` in `customer-home/view.tsx`. The header colour carries the
  business name, one big centred number with faded decimals, one line of context and a strip of up to three facts; the page's rounded edge
  closes it. Real data only. Each fact opens what it counts. It replaces the figure cards on Home and scrolls away under the header row.
- **Charts:** amounts over time are a thin blue line with a pale fill and three hairlines; counts per category stay bars.
- **Tab bar:** a rounded white bar on the page colour, words only; the open tab is a solid blue pill (`c.cta`) with white text.
- **Pressable slots:** the shared `Pressable` (`src/ui.tsx`) wraps the native pressable in an animated view
  for the press scale. Slot-layout styles in `style` — `flex`/`flexGrow`/`flexShrink`/`flexBasis`, `alignSelf`,
  width/height (including percentages), min/max size, margins, absolute positioning — are forwarded to that
  wrapper automatically, so a pressable takes its slot in a row/column like a plain view. Use
  `containerStyle` only to style the slot differently from the pressable surface (it wins over forwarded
  styles); never wrap a `Pressable` in a sizing `View` just to give it a flex slot.
- **Icons:** Words only (owner, 31 Dec 2026): no 3D objects, business marks or decorative icons on tiles, cards, rows, dishes, status pills or tabs. Icons stay only on controls: search, back, close, bell, pass, eye, chevrons, plus/minus, tick boxes, hearts and stars.
- **Figures and privacy:** tabular numbers (`HeroFigure` renders integers in `ink`, decimals/units in `subtle`, and masks as `••••` when hidden).
  Money tiles use short money (₹15K) so a tile never wraps. A persisted hide-balances preference (`useBalanceHidden` / `setBalanceHidden` in
  `src/theme.ts`) lives alongside the appearance setting.
- **Light and dark:** The app starts light (owner, 31 Dec 2026). Profile → Appearance offers Phone, Light and Dark. The choice is saved on the device
  (`setThemeMode` in `src/theme.ts`); Phone follows the system setting. Check both modes for every change.
- **Shared primitives:** `src/ui.tsx` exports `HeroFigure`, `PeriodPill`, `FilterChip`, `DateGroupCard`, `LedgerRow`, `InfoRow`,
  `SettingRow` and `ToggleSwitch`. `customer-home/view.tsx` exports compact 2-up `Figures` cards (label top-left, tinted round icon top-right,
  22 px bold tabular figure bottom-left, optional caption). `customer-home/home/chart.tsx` exports `SoftBarChart`, `TrendAreaChart` and
  `DonutRing` (plus `SpendChart`/`VisitsChart`), and `shared.tsx` exports `groupByDay` using the business clock.
- **Colour:** indigo, blue, white and near-black (owner, 31 Dec 2026). The header (`c.header`) is indigo; buttons (`c.cta`), links (`c.primary`) and
  whatever is selected (`c.accent`) are blue; `c.soft` is the pale highlighted tile. Every surface is one flat colour (owner: no shine or gloss): no gradients,
  streaks, glows or translucent blobs, chart fills included. Status colours still encode meaning (below). Green (`c.success`) only confirms; red (`c.danger`) only marks a problem.

## Patterns
- **Home per business:** each industry leads with its gallery signature (below), then shortcut tiles
  (`RequestActions`), figure tiles, graphs and lists. The
  `Deck` is the live-status card: wide flat blue with an organic blob intruding from the right, status pill, timeline stops,
  the business's 3D object small and plain at the bottom right, swiped or tapped through when there are several.
  Section headings are bold ~20 px with a small grey subtitle, outside/above their card.
  The objects (`src/art.tsx`) are our own models in natural, bright colours (kraft parcel, gold bell, orange medicine bottle), rendered by `scripts/render-art.py`
  in Blender, so they sit on any card colour. No brand marks; the medicine's cross is green because the red one is protected.
- **Statuses:** one colour each, from `statusFill` in `src/verticals.ts`, as a filled pill with dark text: yellow waiting (placed,
  booked, open), light blue under way (preparing, in transit), mint nearly there (ready, out for delivery), green done (delivered,
  resolved), soft red went wrong (cancelled, failed, overdue). On a deck card the pill is only outlined, as the card is coloured.
  Progress bars are green. Always with the word, never colour alone.
- **Barcode:** couriers only (`CounterPass`); everyone else opens the pass from the header. Code 39, always dark bars on white, because scanners can't read it inverted. Staff scan it into the web app's
  search; "Check pass" takes only the QR pass.
- **Figure tiles:** figure big and tabular, label small and muted, icon in a pale-blue square; tapping opens
  detail. Shortcut/category tiles are flat colour cards (blue and pale-blue rotation), compact
  (~88 px): 28 px icon top-left, bold label bottom-left with an optional real-data detail line under it
  (outlet open/closed, wallet balance — masked when balances are hidden), blob corner. A lone tile
  (or the odd last tile of the 2-up grid) spans the full width as a wide horizontal tile — icon
  left, label/detail beside it — never leaving an empty half. Tiles carry a real-data detail line
  where Home already has one (next class/lesson, fees due, outlet, wallet); no fake data.
- **Graphs** (`home/chart.tsx`): sparse daily/monthly amounts (spending, visits, deliveries) are rounded
  bars, never a line — a line turns zero days into cliff spikes. Blue bars with the selected/today bar blue
  (other graph colours carry the bars, selection full strength), zero days as a small tick,
  no gridlines, headroom above the tallest bar, every day/month label centred under its bar. Trend lines
  are only for continuous series (weight, attendance %): zero-anchored, dotted points, no guide lines, a halo on the
  selected point, all labels shown. Header is composed, not floating: title + pale-blue period pill on one
  row, big tabular figure + delta left, selected readout chip right.
- **Café / restaurant Home:** live orders lead (live-status deck above the shortcut tiles when orders are open).
  They differ honestly: a café leads order-ahead ("Order food", Order again and Shop by category early), a
  restaurant leads with table booking ("Order from menu", Table bookings right after live orders/shortcuts).
  "Order again" is ledger rows in one bordered card — name, dotted price leader, tabular price, blue ADD/Choose;
  "Shop by category" tiles with pale-blue square icons and item counts. Table booking uses 8 px time chips,
  selected blue.
- **Hotel Home:** the stay key-style card first — room number big and tabular, checkout countdown pill, dashed
  perforation, check-in/check-out/bill ledger rows; it opens stay charges. No digital-key claim without a real
  key API. Upcoming stays stay in the deck; then figures, folio spend and the venue guide.
- **Order tab:** search box on top, then the outlet's offers (its banners) as a sideways strip of small cards; a
  coupon offer has a dashed code pill and "Apply", which fills the cart's coupon and turns into a green "Applied"; a left sidebar of outlets (or categories with one outlet), round picture, label and a
  blue rail on the chosen one; a white pane with category chips, the shelf name and a two-column grid of white product
  cards (picture, name, one meta line, price with dotted leader to an outlined ADD; "BUY AGAIN" on dishes ordered before, else "BESTSELLER" on popular ones; a star rating with its review count
  replaces the meta line when the dish has one).
  ADD turns into − qty + in place (blue); customisable items open the item sheet first. A blue cart
  bar slides up from the bottom once anything is in the cart.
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
  filled blue, visited days pale-blue with tabular counts; no invented streak). Classes are flat ledger
  rows: tabular time, duration, trainer/site, spots left, Book/Cancel/Full preserved. A booked class row is
  filled strong blue with white text throughout, like the reference's active lesson;
  upcoming rows stay white with a pale-blue hairline. Day pickers are rounded day cells, selected blue, today ringed.
- **School Home, Timetable, Fees:** next lessons deck, week-at-a-glance strip, timetable as a full-width time
  ledger (tabular time column, subject, teacher/room, next lesson filled blue with "Next" pill). Fees are
  a ticket card: big tabular total, perforated dashed divider, due ledger rows with pay/share, overdue pill.
- **Hospital Home:** next-dose deck leads, dose timeline with blue next marker and tabular times, then a
  prescriptions-and-refills ledger from real prescription end dates ("Ends in N days" pill at 7 days or fewer).
  No prescription-upload hero unless a real upload/request function exists.
- **Timelines:** the dose schedule (hospital) is a line of nodes with muted past steps and an accent for the next dose.
- **Courier:** Home leads with tracking search (white field with pale-blue hairline, square blue button), then the first
  active parcel as a route card — origin to destination, green route line with a blue ring at the parcel, tabular booked/expected dates —
  with remaining active parcels in the deck. Parcel detail repeats the route card above the tracking timeline.
- **Profile:** header with blue initials square, name and business, the figure tiles, then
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
Live-status cards are blue for every business; flat card colours rotate blue and pale-blue; status colours are shared and encode meaning.

| Business | Home signature | Graph | Object |
|---|---|---|---|
| Café / restaurant | live order status, ledger menu rows | blue | coffee cup |
| Hotel (guests and residents; staff and other customers see the café row) | stay key-style card first | blue | reception bell |
| Gym | week strip, class ledger | blue | dumbbell |
| School | time ledger, fees ticket | blue | books and a graduation cap |
| Hospital | next-dose timeline, refills ledger | blue | medicine bottle |
| Courier | route card, tracking timeline | blue | parcel |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Figures` and `Section` in
  `customer-home/view.tsx`, the deck, drawings and barcode in `customer-home/home/`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
