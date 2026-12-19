# Changes made by Claude Duet

This file lists the changes Claude made to the Blade customer app, what they fix and where the code is.
Newest work first.

## 19 Dec 2026: the app used as a real customer in every business type

The app was used as a customer of a café, restaurant, gym, school, hospital, courier and hotel, in the browser version
at phone size. The look did not change.

**Ordering and paying** (`src/ribs/customer-menu`, `src/ribs/customer-orders`)
- Offers had a code but nowhere to enter it. The banner now has a button that adds the code, and the cart has an
  "Offer code (optional)" field. Until the order is placed the amounts say "before offer", because only the server
  knows the discount.
- A rejected code or any other error shows right above "Place order", so a long cart can't hide it.
- "To pay" shows only on open cash orders, and is the amount left after the meal allowance and points. Everything else
  says "Total".
- The cart no longer compares the order with the wallet: orders from the app go to the counter or the account, never
  the wallet, so "Wallet covers it" was wrong.
- Items that can't be ordered now say "Unavailable" instead of "Sold out". The order steps are called Placed,
  Preparing, Ready and Delivered everywhere.

**Hidden amounts** (the eye button)
- They now also stay hidden in History, inside an opened order and on the "Getting order status" card. Menu and cart
  prices stay visible on purpose: they aren't the customer's balance. A PDF the customer shares shows the amounts.

**Dates, counts and wording** (`src/ribs/customer-home/home`)
- One 24-hour clock and one date style; no American dates.
- Gym visits are the last 4 weeks exactly, and the membership shows when it started and ends or ended.
- "Orders this month" leaves out cancelled orders and shows "+" when the ten-order limit hides more.
- Medicines say "before food" or "after food" and "1 dose" in plain words.
- The sign-in page catches a mistyped or overlong email, because the server never says that a code wasn't sent.
- A failed action shows a warning icon instead of a tick.

**Hotel** (needs the server change in `new_saas_project`, branch `fix/hotel-guest-bill`)
- The stay shows the planned check-out date and nights left. The bill includes the room nights, and the charges sheet
  says how much of it they are.

**Not tested:** a real phone or store build, no internet, and very large phone text.

**Design not used:** a green banking-style Home was built and not chosen. It is on the local branch `green-home`.
