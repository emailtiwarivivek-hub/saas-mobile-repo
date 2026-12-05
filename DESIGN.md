# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
We copy no brand: no names, logos, colours or artwork from any other app.

## Foundations
- **Font:** Plus Jakarta Sans (Google Fonts, `@expo-google-fonts/plus-jakarta-sans`), loaded in `App.tsx`. Import `Text`,
  `TextInput` and `AnimatedText` from `src/text.tsx`, never from react-native: it turns `fontWeight` into the matching font file.
  Never set `fontFamily`. Quick-commerce weights (after Blinkit): headings 800, labels 13 px 600, body 400; ink `#1f1f1f`, muted `#666`.
- **Page and cards:** a white page (`#0e0f11` dark) with flat white cards (`#1a1b1e` dark): 12 px radius, a
  `#e8e8e8` hairline and no shadow; 10 px buttons. The ADD button is the only control outlined in the business colour.
- **Figures** use tabular numbers. Money tiles use short money (₹15K) so a tile never wraps.
- **Light and dark:** Profile → Appearance offers Phone, Light and Dark. The choice is saved on the device
  (`setThemeMode` in `src/theme.ts`); Phone follows the system setting. Check both modes for every change.
- **Colour:** neutrals carry the chrome. Each business has one accent for its focal band, ADD buttons,
  steppers, the cart bar and selection. Green (`c.success`) only confirms something succeeded.

## Patterns
- **One Home for every business:** the same order top to bottom. First the colour band (`Scene`: a solid block of the business's band colour with its icon drawn bold)
  with a white card floating over it holding the one thing that matters now (live order, membership, next dose, next
  lesson, parcel). Then the figure tiles, then sections as cards. `Banner` draws the band and card for all of them.
- **Figure tiles:** figure big, label small and muted, each with an icon on its own soft colour from `pastels`
  (`src/verticals.ts`); tapping opens detail. Category tiles on Home and in the Order sidebar use the same six colours.
Screens follow Blinkit's mobile layouts, in each business's own colour.
- **Home (food and hotel):** the newest live order, "N more in progress", a "Let's order" card, "Order again" product
  cards, then "Shop by category": four tiles a row (outlets when there are several, else categories) that open the menu there.
- **Order tab:** search box on top; a left sidebar of outlets (or categories with one outlet), round picture, label and an
  accent bar on the chosen one; a grey pane with category chips, the shelf name and a two-column grid of white product
  cards (picture, name, one meta line, price and an outlined ADD; "BUY AGAIN" on dishes ordered before).
  ADD turns into − qty + in place; customisable items open the item sheet first. A cart bar in the business
  colour slides up from the bottom once anything is in the cart.
- **Cart sheet:** "Your order from …" with the item count, lines with a bordered picture, price and stepper; fields;
  terms with a `Checkbox`; bill details with icons; a pay bar fixed at the bottom (total · TOTAL, "Place order ›").
- **History:** one card per order: business and outlet · number on a grey band with the status and a round icon on
  the right, the first two items as "qty ×" chips plus "& N more", one button (filled "Track order" while live,
  tinted "View details" after), then "Ordered … · Bill total ₹x".
- **Profile:** name and business with initials, the figure tiles, then "Your information" rows (icon on a grey tile,
  label, chevron): Order history, Switch profile, Appearance, and Log out on its own.

## Motion
- Every pressable scales down slightly while held (`Pressable` in `src/ui.tsx`).
- Submits show a spinner in the button (`Action loading`).
- Success: an order shows `SuccessMoment` (circle pops, tick draws, then the live ticket); bookings and sign-in
  show a toast (`showToast` in `src/toast.tsx`). Inside a sheet, confirm inline instead, because a sheet covers the toast.
- Failure: a wrong code shakes the code boxes (`useShake`); cart errors bump into view.
- The icon in the colour band rises in once when a screen opens (`Scene`).
- Short ease-out, 120–320 ms; everything is skipped when the phone asks for reduced motion (see AGENTS.md).

## Per business

Every business shares the type, layout and parts; only the accent, its tint, the band colour and the icon change. The courier's parcel card is already a colour block, so it has no band above it.

| Business | Accent | Band | Character |
|---|---|---|---|
| Café / restaurant | burnt orange `#c2410c` | deep rust | grid menu, order-again strip, live ticket |
| Hotel | forest green `#166534` | deep green | current stay and room service |
| Gym | orange `#ea580c` | deep orange | membership card with days-left ring, class booking |
| School | blue `#1d4ed8` | navy | next lesson band, pastel subject tints |
| Hospital | teal `#0f766e` | deep teal | next dose band, dose schedule |
| Courier | indigo `#4f46e5` | deep indigo | parcel arriving soonest with its route |

### Where each business lives

- **One business only:** its Home in `src/ribs/customer-home/home/<business>.tsx` (`food` covers café, restaurant
  and hotel; `logistics` is the courier) and its entry in `src/verticals.ts`. Editing these can't change another business.
- **Shared by every business:** the parts in `src/ui.tsx`, `src/theme.ts`, `src/text.tsx`, `Banner` and `Scene` in
  `customer-home/view.tsx`, helpers in `customer-home/home/shared.tsx`, and the Order, Cart, History, Profile and sign-in
  screens. After changing one, check every business.
- **Different for one business:** add a setting to its entry in `verticals.ts` (like `prompt`, `refreshMs`,
  `liveClock`) and read it in the shared part. Shared code never checks which business it is; only the Home router picks
  the business's file.
