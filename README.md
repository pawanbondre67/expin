# Expin — Personal Expense Tracker

Mobile-first personal finance + **people ledger** (Khatabook-style). Track daily money, who owes whom, and back up to your own Google Drive — no server required for core use.

**Version:** 2.1.1 · shown in **Settings** footer

---

## At a glance

| Pillar | What it does |
|--------|----------------|
| **Home** | Month summary, weekly report, savings goal, budget alerts, recent activity |
| **Money** | Expenses, income, categories, charts, export |
| **People** | Per-person ledger, lend/gift/recovery, split bills, WhatsApp requests |
| **Settings** | Profile, PIN, PWA install, local + Drive backup, categories |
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
| Install as app (PWA) | ✅ | Settings, Android FAB, iOS Safari steps |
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
| Export / import JSON | ✅ | Settings → Data |
| Google Drive encrypted backup | ✅ | Settings or mobile cloud button |
| Restore from Drive (pick file) | ✅ | Shows item counts before overwrite |

| Capability | Status | Notes |
|------------|--------|--------|
| Single sync file `expin-sync.json` per Google account | ✅ | Folder: **Expin Backups** |
| AES-256-GCM encryption on Drive | ✅ | Key = Google account + `VITE_BACKUP_SECRET` |
| No user backup password | ✅ | Sign in with Google to decrypt |
| Block empty device from wiping Drive data | ✅ | Confirm before overwrite |
| Friendly message + re-sign-in on expired Google token | ✅ | Auto retry once |
| Omit PIN hash & secrets from cloud backup | ✅ | |
| Auto-backup (daily / on change) | 📋 | Manual sync only today |
| Keep last N timestamped backups on Drive | 📋 | Legacy `expin-backup-*.json` supported on restore |
| Backup before Import / Clear all | 📋 | |
| Real-time multi-device sync | 📋 | **Not planned** — backup/restore only |

### App experience (PWA & UI)

| Feature | Status | Notes |
|---------|--------|--------|
| Install to home screen (Android / iOS) | ✅ | |
| Offline app shell + cached assets | ✅ | Service worker |
| Offline banner when no network | ✅ | |
| Bottom navigation (mobile) | ✅ | Home · Money · People · Settings |
| Sidebar (desktop ≥1024px) | ✅ | No mobile hamburger drawer |
| Cloud sync shortcut in top bar | ✅ | Mobile only |
| Money FABs (+ and camera) above tab bar | ✅ | |
| Install FAB (Android, bottom-left) | ✅ | |
| Bottom sheet modals on mobile | ✅ | |
| Safe-area / notch padding | ✅ | |
| Update toast after new app version | ✅ | |

---

## Ideal vision (roadmap themes)

These are **not all built yet** — they describe where Expin is headed:

1. **Complete daily money** — recurring bills visible again, receipt OCR polished, category budgets  
2. **Smarter people ledger** — reminders, clearer collect vs gift vs lend  
3. **Safer cloud** — optional scheduled backup, snapshot history, backup-before-destructive-action  
4. **Richer insights** — calendar view, trends, exportable reports  
5. **Stay local-first** — no account server for core app; optional encrypted Drive only  

Detailed engineering checklist: **[PLAN.md](./PLAN.md)**

---

## Google Drive setup

1. [Google Cloud Console](https://console.cloud.google.com/) → enable **Google Drive API**  
2. **OAuth Web client** → Authorized JavaScript origins: `http://localhost:5173` + your deploy URL  
3. Copy `.env.example` → `.env.local`:

```bash
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com

# Recommended in production (32+ char random string)
VITE_BACKUP_SECRET=your-long-random-string-here
```

4. **Settings → Sync to Drive** or tap the **cloud** icon in the mobile header  

### Troubleshooting

**`access_denied` / app not verified** — OAuth is in Testing mode. Add each Gmail under **OAuth consent screen → Test users**, and match **Authorized JavaScript origins** exactly.

**Sign-in expired** — Tap sync again and sign in when Google prompts. Use **Sign out** in Drive settings if stuck.

**Cleared device then synced** — Drive may now hold an empty backup. Restore only works if an older file still exists in **Expin Backups**. The app now warns before overwriting a non-empty cloud copy.

---

## Run locally

```bash
cd expense-tracker
npm install
npm run dev
```

Use the LAN URL from Vite on your phone (`--host` enabled).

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
| PWA | vite-plugin-pwa + Workbox |
| Drive | Google Identity Services + Drive API v3 |
| Fonts | Sora + DM Sans |

---

## Project layout

```
src/
  pages/              Dashboard, Expenses, Friends (People), FriendDetail, Settings
  components/         dashboard, expenses, friends, categories, settings, pwa, layout
  store/              expenseStore, friendStore, settingsStore, recurringStore
  services/google/    OAuth, Drive upload/list/download
  utils/              backup, backupCrypto, driveSyncGuard, driveErrors, categories, …
```

---

## Versioning

- Version in `package.json` → injected at build → **Settings** footer  
- Stored in exports as `appVersion`  
- Toast on first open after update: “Updated to v…”  

---

## Repo

GitHub: [pawanbondre67/expin](https://github.com/pawanbondre67/expin) (private)
