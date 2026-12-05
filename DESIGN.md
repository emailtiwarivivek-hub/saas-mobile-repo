# Blade mobile: DESIGN.md

How the customer app looks and feels. Read with AGENTS.md (how it is built). Every value here lives in
`src/verticals.ts` (per business) and `src/theme.ts` (shared); screens read tokens, never hard-code them.

The app borrows the production patterns of quick-commerce apps (fast scanning, one-tap add, a cart that is
always one tap away) and applies them to cafés, restaurants, hotels, gyms, schools, hospitals and couriers.
We copy no brand: no names, logos, colours or artwork from any other app.

## Foundations
- **Font:** the phone's own system font everywhere (San Francisco on iOS, Roboto on Android). Never set
  `fontFamily`. Hierarchy comes from size and weight: figures and section headings 700, labels 500, body 400.
- **Page and cards:** a cool grey page (`#f3f4f6` light, `#0e0f11` dark) with white cards (`#1a1b1e` dark),
  20 px card radius, pill buttons, chips and a white tab bar. Light mode separates surfaces with one soft shadow and
  no borders; dark mode uses a grey hairline instead. Never draw a border in a business colour.
- **Figures** use tabular numbers. Money tiles use short money (₹15K) so a tile never wraps.
- **Light and dark:** Profile → Appearance offers Phone, Light and Dark. The choice is saved on the device
  (`setThemeMode` in `src/theme.ts`); Phone follows the system setting. Check both modes for every change.
- **Colour:** neutrals carry the chrome. Each business has one accent for its focal band, ADD buttons,
  steppers, the cart bar and selection. Green (`c.success`) only confirms something succeeded.

## Patterns
- **Focal band:** one dark block per Home (`Card band`), in the business colour. In dark mode it gets a hairline.
- **Figure tiles** above the band: figure big, label small and muted; tapping opens detail.
- **Order tab (food and hotel):** Home shows the newest live order, "N more in progress", a "Let's order" card and "Order again"; the Order tab is the menu: search field and category rail fixed at the top; outlet name with an open/closed
  dot; a three-column product grid (picture with a "+", price, name, one meta line; "BUY AGAIN" on dishes ordered before).
  ADD turns into − qty + in place; customisable items open the item sheet first. A cart bar in the business
  colour slides up from the bottom once anything is in the cart.
- **Cart sheet:** lines with steppers, instructions and outlet fields in one card, terms with a `Checkbox`,
  bill details, then one primary "Place order · amount" button that shows a spinner while it submits.

## Motion
- Every pressable scales down slightly while held (`Pressable` in `src/ui.tsx`).
- Submits show a spinner in the button (`Action loading`).
- Success: an order shows `SuccessMoment` (circle pops, tick draws, then the live ticket); bookings and sign-in
  show a toast (`showToast` in `src/toast.tsx`). Inside a sheet, confirm inline instead, because a sheet covers the toast.
- Failure: a wrong code shakes the code boxes (`useShake`); cart errors bump into view.
- Short ease-out, 120–320 ms; everything is skipped when the phone asks for reduced motion (see AGENTS.md).

## Per business

| Business | Accent | Band | Character |
|---|---|---|---|
| Café / restaurant | burnt orange `#c2410c` | deep rust | grid menu, order-again strip, live ticket |
| Hotel | forest green `#166534` | deep green | current stay and room service |
| Gym | orange `#ea580c` on black | black | uppercase 900 headings, days-left ring |
| School | blue `#1d4ed8` | navy | next lesson band, pastel subject tints |
| Hospital | teal `#0f766e` | deep teal | next dose band, dose schedule |
| Courier | indigo `#4f46e5`, black actions | black | parcel arriving soonest with its route |
