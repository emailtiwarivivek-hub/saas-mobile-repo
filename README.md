# Blade mobile

Blade gives owners and staff a mobile entry point to their business. This first release includes sign-in, business selection, and a Home shell for Dashboard and Orders.

## Run

Start the Blade API or its web proxy, then run `npm start` in this folder. Press `w` for web or open the project on a device. Set `EXPO_PUBLIC_API_URL` in a local `.env` file to the reachable origin, without `/api`. The default is `http://localhost:3000`. Use `http://10.0.2.2:3000` for the Android emulator or your PC’s LAN address on a phone, for example `http://192.168.1.20:3000`. Reload the app after changing the URL. For cross-origin web development the API/proxy must allow the web origin and the Authorization, X-Client and Content-Type headers.

## Layout

`src/ribs` contains Root → LoggedOut or LoggedIn, then LoggedIn → BusinessPicker or Home. Each builder supplies dependencies, each interactor owns business state, each router attaches its active child, and views render props and emit events. Navigation follows session and business state. A fresh multi-business session asks for a choice. An existing choice resumes when it matches the server’s active business.

`src/lib` handles the API, business types and session storage. Native uses SecureStore and web uses localStorage. `src/theme.ts` defines the system light and dark palettes, spacing and receipt typography.
