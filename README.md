# Austrian Wine Experience: digital festival platform

Course project for Agility Management Fundamentals (IMC Krems). Static site, no backend, grows sprint by sprint.

Live: https://anastasiastanchevici-eng.github.io/wine-platform/

## Sprint 1 (tag `sprint-1`)
- PB-01 choose city and date
- PB-08 EN / 中文 switch
- PB-04 early-bird and group prices (10+ saves 15%)
- PB-02 buy online or at the entrance (poster QR opens the same checkout) and get QR e-tickets
- PB-12 card / Apple Pay in demo mode (no real money; test card 4242 4242 4242 4242)
- PB-05 B2B registration, status "pending approval"
- PB-29 entrance scanner (camera or typed code): valid green, used/invalid red
- PB-30 age check at entry: 21+ New York, 18+ Shanghai

Not in Sprint 1 on purpose: PB-03 offline tickets, PB-16 e-receipt, CNY prices.

## Run locally
`python -m http.server 8123`, then open http://localhost:8123.

Tickets are signed codes (HMAC), so another phone can verify them without a server. "Used" is stored on the scanning device.
Built with AI assistance, declared in the presentation.
