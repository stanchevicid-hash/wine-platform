# Austrian Wine Experience: digital festival platform

Student project for *Agility Management Fundamentals* at IMC Krems. A mobile-first web app for an Austrian wine festival in Shanghai (27–28 Apr 2027) and New York City (27–28 May 2027): tickets, QR entry with age check, booth QR codes, one cart across booths, cashless payment and one-time pickup QR codes, plus winery and organiser tools.

**Live:** https://stanchevicid-hash.github.io/wine-platform/

> Demo mode: no real payments are made. Card payments accept only the test card `4242 4242 4242 4242` (any future expiry, any 3-digit CVC). No card data is stored or sent anywhere.

## How it works
- Static HTML, CSS and vanilla ES modules. No build step, no backend, no trackers.
- All data lives in the browser's `localStorage` (prefix `awe2:`), so it is **per device**. A ticket bought on a phone and scanned on a laptop is verified by its signature, not by a server.
- Tickets and pickups carry a signed payload `AWE1|T/P|base64|sig16` (HMAC-SHA-256 via WebCrypto). Every QR also shows a short manual code such as `T-SHA-P-AB7MM-6ER3`.
- The signing key is in the client because this is a demo. A real system would sign on a server.
- Works offline after the first visit (service worker); can be installed as a PWA.
- English and 中文 throughout; prices in EUR (Sprint 1), CNY / USD from Sprint 2 at fixed demo rates.

## Roles (no passwords)
Switch in **Menu → Role**: Visitor, Entrance staff, Winery, Organiser. Opening a staff, winery or organiser page switches the role automatically.

## Live demo path (one laptop + one phone)
1. Phone: Shanghai → early-bird 2-day pass → pay → e-ticket with QR.
2. Laptop: Entrance staff → scan the ticket → age check → green. Scan again → red "Already used".
3. Phone: scan a booth poster (laptop shows them at `#/admin/posters`) → add wines from two booths → cart grouped by booth → WeChat Pay (demo) → pickup QR per booth.
4. Laptop: Winery → Scan pickup → Hand over → Collected. Scan again → "Already collected".
5. Laptop: Winery → Sales (live) and Payouts → Organiser → Reports → CSV.

If a camera does not work, use **Scan from photo** or type the manual code under the QR. Everything also works on a single device with the role switcher. **Demo panel** (`#/demo`) has the sprint switcher, a fake "today", the order-ready timer, a one-click scenario and **Reset demo data**.

## Sprints
Each tag is the same codebase with that sprint as the default view; the sprint switcher in the demo panel shows any increment.

| Tag | Increment |
|---|---|
| `sprint-1` | City and date choice, EN/中文, early-bird and 10+ group prices, online and on-site ticket purchase, QR e-tickets, card / Apple Pay (demo), B2B registration, entrance scanner, age check |
| `sprint-2` | CNY / USD prices, offline tickets, wallet pass and calendar file, booth QR → wine list, wine detail, one cart across booths, Google Pay (demo), winery wine management, account, festival map, B2B approval and free trade ticket |
| `sprint-3` | WeChat Pay / Alipay (demo), pickup QR per booth, one-time redemption (BUG-01 fixed), winery pickup scanner, e-receipt, sold-out handling, Excel/CSV wine import, programme with reminders, tasting notes |
| `sprint-4` | Order-ready status, favourites, live sales, automatic payouts, organiser reports with CSV, exit pickup desk for bottles, masterclass booking, organiser updates |

Shown honestly as not built: PB-19 and PB-32 appear on a "Coming after launch" card in the account page; PB-11 is not implemented.

## Run locally
```
python -m http.server 8123
```
Then open http://localhost:8123.

## Screenshots
`docs/screenshots/`: `s1-flow.png` … `s4-flow.png`, `kanban-w2/w3/w4.png`, `home-desktop.png`, `home-phone.png`, `demo-qr.png` (QR to the live site).

## Third-party code (vendored in `js/vendor/`)
- qrcode-generator 2.0.4, Kazuhiko Arase, MIT licence
- html5-qrcode 2.3.8, Minhaz, Apache License 2.0 (loaded only on scanner screens)
- SheetJS Community Edition 0.18.5, Apache License 2.0 (loaded only for Excel import)
- Noto Sans SC via Google Fonts, SIL Open Font License

Licence texts are in `js/vendor/`. All wineries, wines, people and venues in the seed data are fictional. WeChat Pay, Alipay, Apple Pay and Google Pay appear only as text labels; no real logos are used.

## AI note
Built with AI support (Claude, Anthropic), as declared in the presentation. The code was written and tested with AI assistance from the project's product backlog, sprint plan and design brief.
