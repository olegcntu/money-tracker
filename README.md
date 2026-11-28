# Money Tracker

A personal money tracker for iPhone, built as an offline-first Progressive Web App. It installs from Safari to the Home Screen — no App Store, no accounts, no servers.

**Live app:** https://olegcntu.github.io/money-tracker/

## Features

- Accounts and savings in EUR, UAH and USD, with totals converted to EUR
- Exchange rates refresh automatically once a week (official NBU rates) and can be edited by hand
- Debts ("owed to me" / "I owe") with partial repayments and closing
- Expense and income categories around a donut chart, with month navigation and an edit mode (add, edit, drag to reorder)
- Transactions grouped by day, search across all months, transfers between currencies
- Import from 2wallet CSV exports without creating duplicates
- Backup and restore as a single JSON file (Share → Save to Files)
- Light and dark themes; works offline after the first visit

## Privacy

All data stays on the device in the browser's IndexedDB. Besides loading its own files, the app only fetches public exchange rates once a week (National Bank of Ukraine, with a public fallback source); no personal data is ever sent. The service worker caches only the app itself. Amounts are stored as integers in minor units (cents) to avoid rounding errors.

## Install on iPhone

1. Open the live app link in Safari.
2. Tap Share → **Add to Home Screen**.
3. Launch the app from the Home Screen icon.

## Tech

Plain HTML, CSS and JavaScript in a single `index.html` — no frameworks, build step or third-party requests. `sw.js` keeps the app available offline (stale-while-revalidate cache); `manifest.webmanifest` and the PNG icons make it installable. The interface is in Russian.
