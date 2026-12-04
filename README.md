<p align="center">
  <img src="docs/icon.png" width="96" height="96" alt="Money Tracker icon">
</p>

<h1 align="center">Money Tracker</h1>

<p align="center">
  An offline-first personal finance app for iPhone, built as a Progressive Web App.<br>
  It installs from Safari to the Home Screen: no App Store, no sign-up, no server.
</p>

<p align="center">
  <a href="https://olegcntu.github.io/money-tracker/"><strong>Open the app →</strong></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots-dark.png">
    <img src="docs/screenshots-light.png" width="840" alt="Accounts, categories and transactions screens">
  </picture>
  <br>
  <sub>Screenshots use fictional demo data. The interface is in Russian.</sub>
</p>

## Features

- **Accounts and savings** in EUR, UAH and USD, with totals converted to EUR. You choose which accounts count toward the totals.
- **Transfers** between any accounts, savings included, from an account's menu or the ⇄ button. A transfer between currencies records the exact amount received.
- **Exchange rates** refresh automatically once a week from the National Bank of Ukraine, with a public fallback source, and can be edited by hand.
- **Categories** for expenses and income around a donut chart. Tap a segment to highlight its category; edit mode adds, edits and reorders categories by drag and drop.
- **Transactions** grouped by day, with month navigation and search across all months.
- **Debts** in both directions ("owed to me" and "I owe") with partial repayments.
- **Import from 2wallet** CSV exports. Re-importing the same file does not create duplicates, and the app asks for the current balance of each new account, since the export has no opening balances.
- **Backup and restore** as a single JSON file (Share → Save to Files), with a reminder when the last backup is more than a month old.
- **Light and dark themes** that follow the system setting. Works fully offline after the first visit.

## Privacy

All data stays on the device, in the browser's IndexedDB. Apart from loading its own files, the app makes one kind of network request: public exchange rates, at most once a week. No personal data leaves the device, and there is no analytics or tracking.

## Install on iPhone

1. Open https://olegcntu.github.io/money-tracker/ in Safari.
2. Tap Share → **Add to Home Screen**.
3. Launch the app from the new icon. From then on it works without an internet connection.

New versions are picked up automatically on the next launch. Data is kept.

## Run locally

There are no dependencies and no build step. Serve the folder with any static file server:

```sh
python -m http.server 8000
```

Then open http://localhost:8000. Offline mode needs HTTPS or `localhost`, because browsers only run service workers there.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | App shell markup |
| `styles.css` | Styles, light and dark themes |
| `app.js` | Application logic: data model, rendering, forms, exchange rates, import, backup |
| `sw.js` | Service worker that caches the app for offline use |
| `manifest.webmanifest` | Web app manifest for installing to the Home Screen |
| `icon-*.png` | App icons |
| `docs/` | Images for this README |

## How it works

- **Storage.** The whole state is one JSON document in IndexedDB, with a localStorage fallback. The app requests persistent storage so the browser does not evict it.
- **Money.** Amounts are integers in minor units (cents) to avoid floating-point errors. Every expense or income in UAH or USD also stores its EUR value at the time it was recorded, so past statistics do not shift when rates change.
- **Offline.** The service worker precaches the app shell and serves it from the cache, refreshing files in the background (stale-while-revalidate), so an update takes effect on the next launch.
- **Backups.** A backup is the same JSON document wrapped with a format version. Restoring validates the file and asks for confirmation before replacing the data.

## Deployment

The app is served by GitHub Pages straight from the `main` branch. On every release, bump `CACHE` in `sw.js`: this makes clients download a fresh, consistent set of files.
