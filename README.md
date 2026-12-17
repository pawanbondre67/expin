# Expin — Personal Expense Tracker

Mobile-first personal finance + **people ledger** (Khatabook-style). Track daily money, who owes whom, and back up to your own Google Drive — no server required for core use.

**Version:** 2.1.11 · shown in **Settings** footer

---

## At a glance

| Pillar | What it does |
|--------|----------------|
| **Home** | Month summary, weekly report, savings goal, budget alerts, recent activity |
| **Money** | Expenses, income, categories, charts, export |
| **People** | Per-person ledger, lend/gift/recovery, split bills, WhatsApp requests |
| **Settings** | Profile, PIN, local + Drive backup, categories |
| **Privacy** | Data on device by default; cloud backup is encrypted and optional |

**Status key:** ✅ Live · 🚧 Partial · 📋 Planned

---

## Feature map

### Home (Dashboard)

| Feature | Status | Notes |
|---------|--------|--------|
| Monthly income / expense / net summary | ✅ | Summary cards |
| Weekly income / spend / net report | ✅ | Current week |
| Savings goal progress bar | ✅ | Set target in Settings |
| Budget over-limit banner | ✅ | Monthly budget in Settings |
| People you’re tracking — quick balances | ✅ | Strip with links to ledgers |
| Recent transactions + quick edit | ✅ | Opens Money edit modal |
| Income vs expense chart (monthly) | 📋 | Calendar / trend views |
| Calendar heatmap by day | 📋 | Original design target |
| Year-over-year comparison | 📋 | |

### Money (Expenses & income)

| Feature | Status | Notes |
|---------|--------|--------|
| Add / edit / delete expense or income | ✅ | Modals + list actions |
| Categories (Food, Travel, Bills, …) | ✅ | Built-in set |
| Custom categories (emoji + name) | ✅ | Add from any category dropdown |
| Rename / manage categories | ✅ | Settings + “Manage categories…” |
| Search, filter by type & category | ✅ | Expense filters bar |
| Category breakdown pie chart | ✅ | Scrollable list + chart below |
| CSV export | ✅ | Money page |
| Automatic bank SMS import | ✅ | Android APK only; clear matches sync to Money while Expin is open |
| AI-assisted bank alert parsing | 🚧 | Optional Cloudflare Workers AI; redacted text only; auto-add at ≥ threshold |
| Review uncertain bank alerts | ✅ | Confirm, edit, or dismiss in Money |
| Cross-source duplicate review | ✅ | Links bank and payment-app alerts by hashed reference or matching details |
| Confirmation before delete | ✅ | Confirm dialog |
| **Recovery** type (person repayments) | ✅ | People-ledger only; excluded from Money totals |
| Recurring expenses (rent, subs, …) | 🚧 | Engine exists; UI hidden on Money page |
| Receipt scan → auto-fill amount | 🚧 | Camera FAB; API key UI optional |
| Budget per category | 📋 | |
| Attach photo to transaction | 📋 | |
| Tags / labels | 📋 | |
| Multi-currency per transaction | 📋 | Single currency in Settings today |

### People (ledger)

| Feature | Status | Notes |
|---------|--------|--------|
| Add person (name, phone, emoji avatar) | ✅ | |
| Import from phone contacts | ✅ | Device picker (HTTPS) or `.vcf` |
| **You gave** / **You got** ledger | ✅ | Per-person detail page |
| **Lend** → tracked as recoverable | ✅ | People ledger only; excluded from Money totals and reports |
| **Gift** → spent, not recoverable | ✅ | People ledger only; excluded from Money totals |
| **Recovery** / **Income** on “You got” | ✅ | Recorded in People, not main Money income/expense |
| Ledger-only (skip Money sync) | ✅ | “Skip” on money type |
| People transaction category | ✅ | Fixed to People; ordinary Money entries keep normal categories |
| Edit person name / delete person | ✅ | Delete confirms and removes their ledger and linked Money entries |
| Edit / clear ledger entries | ✅ | |
| Settle up (clear balance) | ✅ | With confirmation |
| WhatsApp share — ledger + payment ask | ✅ | Polite text + UPI details; no deep links |
| Split group bill (you paid, split share) | ✅ | Your share stays a normal Money expense; others stay in People |
| Net balance (owes you / you owe) | ✅ | Dashboard + person cards |
| Payment reminders / due dates | 📋 | |
| Activity summary by category | 📋 | Was prototyped; not shipped |
| Shared group ledger (multi-user) | 📋 | Out of scope for v1 |

### Settings & profile

| Feature | Status | Notes |
|---------|--------|--------|
| Your name, UPI ID, currency | ✅ | UPI used in WhatsApp share |
| Monthly budget & savings goal | ✅ | |
| 4-digit PIN lock | ✅ | |
| Dark / light theme | ✅ | Mobile header + desktop sidebar |
| Android app download | ✅ | Permanent download card in Settings, backed by the newest published APK |
| Bank SMS import | ✅ | Android APK only; SMS permission required, notifications optional |
| Custom categories card | ✅ | |
| Export / import JSON (local file) | ✅ | Full backup payload |
| Clear all data | ✅ | Warns if Drive backup may still hold old data |
| App version display | ✅ | From `package.json` at build time |
| Anthropic API key (receipt scan) | 🚧 | Optional; may be hidden in UI |
| Notification preferences | 📋 | |
| Language / locale | 📋 | |

### Data, backup & sync

| Method | Status | Where |
|--------|--------|--------|
| On-device storage (localStorage) | ✅ | Zustand persist |
| Export / import JSON | ✅ | Settings → Data; import asks before replacing |
| Google Drive encrypted backup | ✅ | Settings or mobile cloud button |
| Restore from Drive (pick file) | ✅ | Shows counts, keeps the device PIN, saves a safety copy first |

| Capability | Status | Notes |
|------------|--------|--------|
| Single sync file `expin-sync.json` per Google account | ✅ | Folder: **Expin Backups** |
| AES-256-GCM encryption on Drive | ✅ | Key = Google account + `VITE_BACKUP_SECRET` (build fails without it) |
| No user backup password | ✅ | Sign in with Google to decrypt |
| Block empty or stale device from replacing Drive data | ✅ | Compares cloud time + counts, confirms, re-checks before writing |
| Overwrite prompt when another device changed the cloud copy | ✅ | Even for deletions/edits, within a 5-minute clock tolerance |
| Friendly message + re-sign-in on expired Google token | ✅ | Auto retry once, no double consent popup |
| Cloud restore never changes the device PIN | ✅ | Old backups stored a blank hash that disabled the lock |
| Safety copy before Restore | ✅ | Timestamped encrypted `expin-backup-*.json` in Drive |
| Auto-rotation of old snapshots | 📋 | Snapshots are kept; prune them in Drive manually |
| Auto-backup (daily / on change) | 📋 | Manual sync only today |
| Backup before Import / Clear all | 📋 | Local import now confirms; neither creates a Drive snapshot |
| Real-time multi-device sync | 📋 | **Not planned** — backup/restore only |

### App experience (Web & UI)

| Feature | Status | Notes |
|---------|--------|--------|
| Android APK download prompt | ✅ | Browser visits: at most one prompt a week; permanent link in Settings |
| Offline banner when no network | ✅ | |
| Bottom navigation (mobile) | ✅ | Home · Money · People · Settings |
| Sidebar (desktop ≥1024px) | ✅ | No mobile hamburger drawer |
| Cloud sync shortcut in top bar | ✅ | Mobile only |
| Money FABs (+ and camera) above tab bar | ✅ | |
| Bottom sheet modals on mobile | ✅ | |
| Safe-area / notch padding | ✅ | |
| Update toast after new app version | ✅ | |

---

## Ideal vision (roadmap themes)

These are **not all built yet** — they describe where Expin is headed:

1. **Complete daily money** — recurring bills visible again, receipt OCR polished, category budgets  
2. **Smarter people ledger** — reminders, clearer collect vs gift vs lend  
3. **Safer cloud** — optional scheduled backup, automatic snapshot rotation  
4. **Richer insights** — calendar view, trends, exportable reports  
5. **Stay local-first** — no account server for core app; optional encrypted Drive only  

Detailed engineering checklist: **[PLAN.md](./PLAN.md)**

---

## Google Drive setup

1. [Google Cloud Console](https://console.cloud.google.com/) → enable **Google Drive API**  
2. **OAuth Web client** → Authorized JavaScript origins: `https://expin.pawann.space` (hosted), `http://localhost:5173` (local dev), and `https://localhost` (Android APK). Google matches the exact origin — scheme, host and optional port, no path and no trailing slash. The APK shows its own origin in the error message if one is missing.
3. Copy `.env.example` → `.env.local`:

```bash
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com

# Required for production builds (16+ chars; use a 32+ char random string)
VITE_BACKUP_SECRET=your-long-random-string-here
```

Production builds (`npm run build`, including the APK) refuse to run without a `VITE_BACKUP_SECRET` of 16+ characters, because the old fallback was a constant published in this repository. Use the **same** value for the hosted web app and the APK: the encryption key is the Google account id plus this secret, and each backup stores a fingerprint of it so a mismatched build reports a key mismatch instead of decrypting garbage. Changing the value makes existing cloud backups unreadable.

4. **Settings → Sync to Drive** or tap the **cloud** icon in the mobile header  

### Troubleshooting

**`access_denied` / app not verified** — OAuth is in Testing mode. Add each Gmail under **OAuth consent screen → Test users**, and match **Authorized JavaScript origins** exactly.

**`Error 400: origin_mismatch`** — Google only accepts origins registered on the OAuth client. Register all three used by this project: `https://expin.pawann.space` (hosted), `http://localhost:5173` (dev server) and `https://localhost` (Android APK — Capacitor serves the bundle from that origin). In Google Cloud Console → **APIs & Services → Credentials**, open the **Web application** OAuth client whose ID is configured as `VITE_GOOGLE_CLIENT_ID`, add the missing origin under **Authorized JavaScript origins**, save, and retry. Do not add a path, a trailing slash, or the origin to the Android OAuth client. The sign-in error message names the exact origin that was rejected.

**Sign-in expired** — Tap sync again and sign in when Google prompts. Use **Sign out** in Drive settings if stuck.

**`Overwrite Google Drive backup?`** — Google Drive holds a newer or larger copy than this device (for example after syncing from another device, or restoring an older snapshot). Restore from Drive if the cloud copy is the one you want, or confirm to replace it with this device's data. A second change between the check and the upload is rejected with "changed since it was checked" — tap Sync again to review the new copy.

**Could not decrypt / different app build** — the backup was encrypted by a build with a different `VITE_BACKUP_SECRET` (or a different Google account). Use the build/secret that created it. The error names this explicitly; it is not a sign-in problem.

**APK downloads as `expin-android.zip`** — the server sent the file without the Android package MIME type, so the browser sniffed the ZIP container and renamed it. The app now serves `.apk` files as `application/vnd.android.package-archive` with `Content-Disposition: attachment` (see the `expin-apk-download` plugin in `vite.config.js` and `public/_headers` for static hosts). Delete the old `.zip` and download again. Note that an APK only installs on **Android**; iOS always saves it as a plain zip and cannot install it.

**Cleared device then synced** — Drive may now hold an empty backup. Restore only works if an older file still exists in **Expin Backups**; Restore also saves a timestamped safety copy of the current device data before replacing it. Syncing never silently replaces a cloud copy that is newer or has more entries.

---

## Run locally

```bash
cd expense-tracker
npm install
npm run dev
```

Use the LAN URL from Vite on your phone (`--host` enabled).

## Deploy

The hosted copy lives at **https://expin.pawann.space** on **Vercel**. `npm run build`
writes a complete static site to `dist/` — deploy that folder (or let Vercel run
`npm run build` from the repository).

- `vercel.json` adds the SPA fallback, so refreshing `/money`, `/people` or `/settings`
  no longer returns 404, and sets the APK download headers.
- `public/_headers` does the same job on Cloudflare Pages or Netlify, which ignore
  `vercel.json`.
- `npm run build` publishes the newest APK into `dist/downloads/`, so the download
  button works from the hosted site.
- Each build also writes `dist/version.json`. The running app fetches it (never
  cached) and shows a **Reload** prompt when a deploy has replaced the bundle, so an
  open tab never silently keeps an old version.

Register that origin in the OAuth client (see **Google Drive setup**) before expecting
Drive sync to work there.

AI parsing is Android-only, because it reads the phone's SMS inbox: Cloudflare's API
sends no CORS headers, and a hosted page has no messages to read. On the hosted site the
AI card explains that and points to the app, where the account ID, token, model and
threshold are configured. Messages are never pasted into the browser and never analyzed
there — the inbox on the phone is the only input.


## Android SMS import (sideloaded APK)

The APK includes the existing Expin UI, a native receiver for incoming transaction
alerts, and an on-demand reader for today's inbox.

**Live alerts.** Android delivers new SMS broadcasts after `RECEIVE_SMS` is granted.
The parser drops OTP messages and queues anything financial that may be a real money
movement, keeping a fingerprint and a locally redacted copy of the message (newest 40
items, deleted after 24 hours or once analyzed). Messages that are clearly not
transactions are still queued for one AI read, because bank promos and balance alerts
often look financial.

**Tapping Sync today's messages** in **Settings → Bank SMS import** asks for `READ_SMS`
once, reads the inbox for the current day only (never older messages), and queues what
it finds. Nothing is read from the inbox unless you press that button.

**Checking.** Import runs when the app is opened or brought back to the foreground. There
is no background timer: alerts captured while the app was closed wait in native storage
and are processed on the next open.

### AI-first parsing

When AI is enabled in **Settings → AI bank alert parsing**, every queued alert is
redacted on-device (OTP messages dropped, account digits/references/balances/phone
numbers masked) and sent to Cloudflare Workers AI, up to 20 per sync. The model decides:

- **not a transaction** (promo, balance-only, failed or pending payment) → discarded,
  never shown to you;
- **confident transaction** (at or above the threshold, default 0.9) → added to Money;
- **anything less certain** → written back to the review card with the AI's amount, date,
  merchant, category and confidence.

With AI off, or when a request fails, the built-in pattern parser is used instead, so a
clear alert is never lost to a network error. AI never touches the People ledger and
never sees a full SMS body. Only redacted text leaves the device, and it is deleted after
analysis.

The request uses Cloudflare's Workers AI endpoint
(`/accounts/{account_id}/ai/run/{model}`) with a single system message, JSON-schema
output, and the app's native HTTP client. The token is read from
`VITE_CLOUDFLARE_AI_TOKEN` at build time (or entered in Settings) and is never included
in exports. The default model is Llama 3.1 8B, which is available on the Workers Free
plan; DeepSeek and other larger models require a paid Workers plan. AI parsing is
Android-only — browsers cannot call Cloudflare's API directly.

`READ_SMS` is a sensitive permission and Google Play restricts it to apps whose core
function is SMS. Expin is sideloaded, so Play policy does not apply, but the app never
reads the inbox without the explicit Sync today action.

When a bank and payment-app alert appear to describe the same transaction, Expin hashes
the reference locally and compares it before importing. If no reference is available,
matching direction, amount, counterparty and a short time window can flag a possible
duplicate for review. Expin does not merge on amount and time alone. You can link both
alerts to one existing transaction, add them separately, or dismiss the new alert. The
device keeps a bounded local history of parsed transaction details for this matching;
raw SMS text and raw transaction references are not retained.

To build a debug APK, install a Java 17+ JDK and Android SDK, then run:

```bash
npm install
npm run android:apk
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Install it
on the Android device. On first launch, Expin asks for SMS and notification permission
and enables import after SMS access is granted. If permission is declined, enable it
later under **Settings → Bank SMS import**. The browser build does not read SMS and
provides an Android APK download prompt instead.

To publish a release APK alongside the web app, run:

```bash
npm run android:publish
```

This builds the release APK, writes `public/downloads/expin-android.apk` plus
`public/downloads/apk.json` (version, size, build date), and copies both into the
current `dist/downloads/` output. The web app reads that metadata in
**Settings → Android app**, so the download button always points at the newest build
and shows a warning when the published APK is older than the running web build.

`npm run build` also re-publishes an existing APK, so deploying `dist/` always
contains the latest one. The script never fails when no APK has been built yet; it
prints a notice and leaves the previous download in place.

**Open the app on a phone (development):**

- Same Wi-Fi: `http://<your-lan-ip>:5174` — the dev server prints the URL, and
  `npm run dev` already binds to all interfaces. Fastest option.
- Anywhere: `ssh -R 80:localhost:5174 nokey@localhost.run`, then open the
  `https://<random>.app.lhr.life` URL it prints. Free tunnels are slow, have no
  uptime guarantee, and the domain rotates when the session restarts.
- The dev server proxies Workers AI through `/cf-ai`, so the phone never needs the
  token while testing in the browser.

**HTTPS (contact picker on phone):**

```bash
npm run dev:https
```

Open `https://YOUR-PC-IP:5173` and accept the certificate warning if needed.

**Production:**

```bash
npm run build
npm run preview
```

---

## Tech stack

| Layer | Choice |
|-------|--------|
| UI | React 19 + Vite |
| Styling | Tailwind CSS 4 |
| State | Zustand + localStorage persist |
| Charts | Recharts |
| Mobile APK | Capacitor + native Android SMS receiver |
| Drive | Google Identity Services + Drive API v3 |
| Fonts | Sora + DM Sans |

---

## Project layout

```
src/
  pages/              Dashboard, Expenses, Friends (People), FriendDetail, Settings
  components/         dashboard, expenses, friends, categories, settings, layout
  store/              expenseStore, friendStore, settingsStore, recurringStore
  services/google/    OAuth, Drive upload/list/download
  utils/              backup, backupCrypto, driveSyncGuard, driveSyncDecision, driveErrors, categories, …
```

---

## Versioning

- Version in `package.json` → injected at build → **Settings** footer  
- Stored in exports as `appVersion`  
- Toast on first open after update: “Updated to v…”  

---

## Repo

GitHub: [pawanbondre67/expin](https://github.com/pawanbondre67/expin) (private)
