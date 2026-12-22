# Blade mobile: DESIGN.md

How the app looks and feels. The owner and staff area (`src/ribs/staff/`) uses the same system, always with the compact header. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
The visual system follows the owner's reference (Figma Community "Schedule Management Platform" by Ilia
Utkin): friendly playful flat design, lots of white space, soft geometry, organic blob accents, no gradients,
no heavy shadows, no hard borders. We copy no brand assets: no names, logos or artwork from any other app.

## Foundations
- **Font:** Poppins everywhere — the reference's rounded geometric sans. Extra-bold (700/800) tight headings,
  bold card titles, small grey metadata; tabular numerals for times, prices and IDs. Import `Text`, `TextInput`
  and `AnimatedText` from `src/text.tsx`, never from react-native: it turns `fontWeight` into the matching font
  file (headings at 17 px+ render at least bold). Never set `fontFamily` elsewhere.
- **Get started:** three swipeable pages on the charcoal backdrop (`#212121`, black `#181818` in dark mode; `welcome/view.tsx`). One white
  rounded card (24 px radius) carries the page — the seven 3D objects plainly labelled (café to courier), then
  live rows (order ready, class booked, parcel out), then the pass barcode with wallet and fees rows. Below, a
  white sheet with large rounded top corners (28 px): progress segments (current fills coral), bold title, one
  operational sentence, and a 58 px coral button (16 px radius, near-black text for contrast). Skip is a quiet
  text button and goes straight to sign in. Promise only what the app does. Reduced motion respected.
- **Sign in, code:** the same card above the white sheet on charcoal, standing still on its first face; it hides when
  the keyboard leaves too little room. Bold title and sentence, label close above the field, white input with a grey hairline and
  a coral focus border, errors in `c.danger` with words (never colour alone), then a 56 px charcoal button
  (`Action large`, white text). Code boxes are 60 px, tabular Poppins digits; the active box takes the coral
  focus border, an error turns every border danger. Status bar is light on the charcoal backdrop in both modes.
- **Header (every tab):** charcoal (`#212121`) illustrated panel with organic blob shapes (black
  `#181818` with toned-down charcoal blobs in dark mode, Spotify-like), and the content
  sheet overlapping it with 28 px rounded top corners; status bar light in both modes. Home: utility
  row (avatar initials in a coral rounded square, taps to Profile; pass/notifications as solid charcoal
  rounded-square buttons) above a full-width greeting — "Good evening," then the first name on its own line
  (wraps, never ellipsizes) — with the business name in pale-grey beneath and the business's 3D object small
  at the lower right, wholly inside the charcoal, clear of the buttons and the sheet edge. Other tabs: compact
  single row (avatar, bold white tab name, pale-grey business beneath, buttons), blobs only, same sheet
  overlap — the sheet covers only empty charcoal, never the title or first content. The profile picker uses the
  same charcoal header with the white sheet below it; vertical marks stroke their icon in a contrasting ink on
  the tint fill, never tint-on-tint.
- **Page and cards:** `look` in `src/verticals.ts`. Cards are never grey and never tinted. Light:
  white background and white cards (`#ffffff` page and `paper`), separated only by a 1px pale-grey
  hairline (`#e4e4e4` line / `c.edge`) and spacing — no shadows anywhere, no grey fills. Stronger
  pale-grey (`#f2f2f2`) tiles/chips/icon squares sit on the white cards, so nested surfaces separate
  by tint step. Inputs, search fields, code boxes, unselected chips/day cells and upcoming/inactive
  rows are white with the same grey hairline; secondary buttons take the stronger grey tile so they
  read on page, card and grey row alike. Tracks, gridlines and skeleton bars are pale grey.
  Dark (Spotify-like black): dark-grey page (`#181818`), black/charcoal cards (`#282828`)
  separated by tone step and a dark hairline (`#404040`), charcoal tiles/chips/inputs (`#363636`),
  white ink, muted grey secondary (`#b3b3b3`/`#a7a7a7`, AA on card and page), white primary buttons with near-black text, coral accents —
  white-on-white is the light-mode spec. No shadows in either mode. Generous radius: sheets 28 px, cards 17 px, buttons 14 px,
  chips 12 px, icon buttons 14 px; pills only for status badges and the nav dot. Primary buttons in light mode are charcoal
  (`#212121`) with white text (`#ffffff`, AA); selection/active is coral (`#ff6b3d`, near-black text).
  Near-black ink (`#111111`); muted `#5a5a5a` / subtle `#636363` pass AA on white and the grey tile — do not lighten them.
- **Tab bar:** reference bottom navigation — white bar (black `#181818` in dark mode) with a hairline top edge,
  tabs evenly spread across the full width (`flex: 1` each), icon centred over its small label, the open tab
  coral with a tiny dot directly beneath the label, the rest light grey. Height is the tab content plus the
  bottom safe-area inset, nothing more.
- **Pressable slots:** the shared `Pressable` (`src/ui.tsx`) wraps the native pressable in an animated view
  for the press scale. Slot-layout styles in `style` — `flex`/`flexGrow`/`flexShrink`/`flexBasis`, `alignSelf`,
  width/height (including percentages), min/max size, margins, absolute positioning — are forwarded to that
  wrapper automatically, so a pressable takes its slot in a row/column like a plain view. Use
  `containerStyle` only to style the slot differently from the pressable surface (it wins over forwarded
  styles); never wrap a `Pressable` in a sizing `View` just to give it a flex slot.
- **Icons:** solid ones (`src/solid-icons.tsx`) for tabs, tiles and deck cards.
- **Figures and privacy:** tabular numbers (`HeroFigure` renders integers in `ink`, decimals/units in `subtle`, and masks as `••••` when hidden).
  Money tiles use short money (₹15K) so a tile never wraps. A persisted hide-balances preference (`useBalanceHidden` / `setBalanceHidden` in
  `src/theme.ts`) lives alongside the appearance setting.
- **Light and dark:** The app starts dark (owner, Dec 2026). Profile → Appearance offers Phone, Light and Dark. The choice is saved on the device
  (`setThemeMode` in `src/theme.ts`); Phone follows the system setting. Check both modes for every change.
- **Shared primitives:** `src/ui.tsx` exports `HeroFigure`, `PeriodPill`, `FilterChip`, `DateGroupCard`, `LedgerRow`, `InfoRow`,
  `SettingRow` and `ToggleSwitch`. `customer-home/view.tsx` exports compact 2-up `Figures` cards (label top-left, tinted round icon top-right,
  22 px bold tabular figure bottom-left, optional caption). `customer-home/home/chart.tsx` exports `SoftBarChart`, `TrendAreaChart` and
  `DonutRing` (plus `SpendChart`/`VisitsChart`), and `shared.tsx` exports `groupByDay` using the business clock.
- **Colour:** charcoal (`#212121`) is primary and the hero/header (primary turns white in dark mode), coral
  (`#ff6b3d`) is selection/active, and flat coral/periwinkle (`#858df5`)/amber (`#ffb36b`)/charcoal cards carry
  categories and shortcuts with organic blob corners. Cards and inactive/upcoming surfaces are
  white on the white background with a pale-grey hairline; grey is never a card/surface fill
  (muted grey text only) and there are no shadows. No gradients anywhere. Text on coral/amber fills is dark (`#111111`) for AA; white
  text only on charcoal/navy/periwinkle at bold sizes. Status colours still encode meaning (below), adapted
  to the palette. Green (`c.success`) only confirms; red (`c.danger`) only marks a problem.

## Patterns
- **Home per business:** each industry leads with its gallery signature (below), then shortcut tiles
  (`RequestActions`), the customer number as a barcode (`CounterPass`), figure tiles, graphs and lists. The
  `Deck` is the live-status card: wide flat charcoal with an organic blob intruding from the right, status pill, timeline stops,
  the business's 3D object small and plain at the bottom right, swiped or tapped through when there are several.
  Section headings are bold ~20 px with a small grey subtitle, outside/above their card.
  The objects (`src/art.tsx`) are our own models in natural, bright colours (kraft parcel, gold bell, orange medicine bottle), rendered by `scripts/render-art.py`
  in Blender, so they sit on any card colour. No brand marks; the medicine's cross is green because the red one is protected.
- **Statuses:** one colour each, from `statusFill` in `src/verticals.ts`, as a filled pill with dark text: yellow waiting (placed,
  booked, open), violet under way (preparing, in transit), mint nearly there (ready, out for delivery), green done (delivered,
  resolved), coral went wrong (cancelled, failed, overdue). On a deck card the pill is only outlined, as the card is coloured.
  Progress bars are green. Always with the word, never colour alone.
- **Barcode:** Code 39, always dark bars on white, because scanners can't read it inverted. Staff scan it into the web app's
  search; "Check pass" takes only the QR pass.
- **Figure tiles:** figure big and tabular, label small and muted, icon in a pale-grey square; tapping opens
  detail. Shortcut/category tiles are flat colour cards (coral/periwinkle/amber/charcoal rotation), compact
  (~88 px): 28 px icon top-left, bold label bottom-left with an optional real-data detail line under it
  (outlet open/closed, wallet balance — masked when balances are hidden), blob corner. A lone tile
  (or the odd last tile of the 2-up grid) spans the full width as a wide horizontal tile — icon
  left, label/detail beside it — never leaving an empty half. Tiles carry a real-data detail line
  where Home already has one (next class/lesson, fees due, outlet, wallet); no fake data.
- **Graphs** (`home/chart.tsx`): sparse daily/monthly amounts (spending, visits, deliveries) are rounded
  bars, never a line — a line turns zero days into cliff spikes. Charcoal bars with the selected/today bar coral
  (other graph colours carry the bars, selection full strength), zero days as a tick on a visible baseline,
  faint gridlines, headroom above the tallest bar, every day/month label centred under its bar. Trend lines
  are only for continuous series (weight, attendance %): zero-anchored, dotted points, dashed guide on the
  selected point, all labels shown. Header is composed, not floating: title + pale-grey period pill on one
  row, big tabular figure + delta left, selected readout chip right.
- **Café / restaurant Home:** live orders lead (live-status deck above the shortcut tiles when orders are open).
  They differ honestly: a café leads order-ahead ("Order food", Order again and Shop by category early), a
  restaurant leads with table booking ("Order from menu", Table bookings right after live orders/shortcuts).
  "Order again" is ledger rows in one bordered card — name, dotted price leader, tabular price, blue ADD/Choose;
  "Shop by category" tiles with pale-blue square icons and item counts. Table booking uses 8 px time chips,
  selected coral.
- **Hotel Home:** the stay key-style card first — room number big and tabular, checkout countdown pill, dashed
  perforation, check-in/check-out/bill ledger rows; it opens stay charges. No digital-key claim without a real
  key API. Upcoming stays stay in the deck; then figures, folio spend and the venue guide.
- **Order tab:** search box on top, then the outlet's offers (its banners) as a sideways strip of small cards; a
  coupon offer has a dashed code pill and "Apply", which fills the cart's coupon and turns into a green "Applied"; a left sidebar of outlets (or categories with one outlet), round picture, label and a
  coral rail on the chosen one; a white pane with category chips, the shelf name and a two-column grid of white product
  cards (picture, name, one meta line, price with dotted leader to an outlined ADD; "BUY AGAIN" on dishes ordered before, else "BESTSELLER" on popular ones; a star rating with its review count
  replaces the meta line when the dish has one).
  ADD turns into − qty + in place (charcoal); customisable items open the item sheet first. A charcoal cart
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
  filled coral, visited days pale-grey with tabular counts; no invented streak). Classes are flat ledger
  rows: tabular time, duration, trainer/site, spots left, Book/Cancel/Full preserved. A booked class row is
  filled strong charcoal (`#212121`) with white text throughout, like the reference's active lesson;
  upcoming rows stay white with a grey hairline (charcoal in dark). Day pickers are rounded day cells, selected coral, today ringed.
- **School Home, Timetable, Fees:** next lessons deck, week-at-a-glance strip, timetable as a full-width time
  ledger (tabular time column, subject, teacher/room, next lesson filled charcoal with "Next" pill). Fees are
  a ticket card: big tabular total, perforated dashed divider, due ledger rows with pay/share, overdue pill.
- **Hospital Home:** next-dose deck leads, dose timeline with charcoal next marker and tabular times, then a
  prescriptions-and-refills ledger from real prescription end dates ("Ends in N days" pill at 7 days or fewer).
  No prescription-upload hero unless a real upload/request function exists.
- **Timelines:** the dose schedule (hospital) is a line of nodes with muted past steps and an accent for the next dose.
- **Courier:** Home leads with tracking search (white field with grey hairline, square charcoal button), then the first
  active parcel as a route card — origin to destination, green route line with a charcoal ring at the parcel, tabular booked/expected dates —
  with remaining active parcels in the deck. Parcel detail repeats the route card above the tracking timeline.
- **Profile:** header with coral initials square, name and business, the figure tiles, then
  "Your information" rows (pale-grey square icon tile, label, chevron): Order history, Switch profile,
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
Live-status cards are charcoal for every business; flat card colours rotate coral/periwinkle/amber/charcoal; status colours are shared and encode meaning.

| Business | Home signature | Graph | Object |
|---|---|---|---|
| Café / restaurant | live order status, ledger menu rows | coral | coffee cup |
| Hotel (guests and residents; staff and other customers see the café row) | stay key-style card first | charcoal | reception bell |
| Gym | week strip, class ledger | coral | dumbbell |
| School | time ledger, fees ticket | navy/periwinkle | books and a graduation cap |
| Hospital | next-dose timeline, refills ledger | charcoal | medicine bottle |
| Courier | route card, tracking timeline | periwinkle | parcel |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Figures` and `Section` in
  `customer-home/view.tsx`, the deck, drawings and barcode in `customer-home/home/`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
