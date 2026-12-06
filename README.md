# Self-storage rental — front-end demo

Plain HTML/CSS/ES modules, no build step and no dependencies. Serve the folder with any static server
(e.g. `python3 -m http.server`) and open `index.html`.

| File | Purpose |
|---|---|
| `js/data.js` | Facility layout, unit generation, categories, demo pricing, statuses (data only, no UI, no text) |
| `js/store.js` | localStorage persistence of bookings, mock payment, mock email, access-code generator |
| `js/floorplan.js` | Interactive SVG floor plan: hover tooltip, click/tap select, drag-pan, wheel/pinch zoom |
| `js/components.js` | Reusable UI: filters, unit details, unit illustration, 5-step booking flow |
| `js/app.js` | Hash routing (`#home`, `#map`, `#bookings`) and page composition |
| `js/format.js` | ISK, size and date helpers (Icelandic formats done by hand) |
| `js/i18n.js` | Translation core: `t(key, vars)`, plurals, language persistence (Icelandic default) |
| `js/locales/is.js`, `js/locales/en.js` | All interface text, including validation messages and the mock email |
| `js/auth.js` | Register / log in / log out. Accounts are stored in the browser (salted PBKDF2 password hashes, no plain passwords); bookings are linked to the logged-in account |
| `js/theme.js` | Light / dark mode, remembered per device |
| `js/visuals.js` | Hero visual. Set `PHOTOS.hero` to a licensed photo path to replace the drawing |
| `css/styles.css` | All styles (mobile-first breakpoints at 640 / 760 / 900 px) |

To change the facility, edit `ROWS`/`CORRIDORS` in `js/data.js`; areas are width × depth in metres.
Bookings live in `localStorage` under `storage-demo:v1`; "Reset demo data" on My bookings clears them.

To add a language, copy `js/locales/en.js`, translate it and register it in `LANGS`/`DICTS` in `js/i18n.js`.
