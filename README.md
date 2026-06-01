# Expin — Personal Expense Tracker

Mobile-first personal finance + friend ledger app (Khatabook-style).

## Features

### Core
- Dashboard: summary, charts, friend balances, recent transactions
- Expenses & income with categories, filters, CSV export
- Friend ledger with lend / gift / recovery, settlement, WhatsApp share
- Group bill split (Splitwise-style)
- PWA: install on home screen, offline shell

### Phase 2
- **Dark mode** — toggle in header (mobile) or sidebar (desktop)
- **PIN lock** — 4-digit PIN in Settings
- **Budget alerts** — banner when over monthly budget
- **Recurring expenses** — auto-post on scheduled day each month
- **Custom categories** — add emoji categories in Settings
- **Savings goal** — monthly progress bar on dashboard
- **Weekly report** — income / spend / net for current week
- **Receipt scanner** — camera upload + optional Anthropic API key
- **WhatsApp share** — ledger + polite UPI payment text (no deep links)

### Data & backup

| Method | Status | Where |
|--------|--------|--------|
| **Device storage** | Live | Browser localStorage (Zustand persist) |
| **Export / Import JSON** | Live | Settings → Data |
| **Google Drive sync** | Live | Settings → **Sync to Drive** (one file, no password) |

Export includes expenses, friends, transactions, recurring items, and settings (same JSON format planned for Drive).

## Run

```bash
cd expense-tracker
npm install
npm run dev
```

Open on your phone: use your machine’s LAN URL from the Vite output (`--host` if needed).

### Google Drive sync

1. [Google Cloud Console](https://console.cloud.google.com/) → enable **Google Drive API**
2. Create **OAuth Web client** → Authorized JavaScript origins: `http://localhost:5173` and your deploy URL
3. Copy `.env.example` → `.env.local` → set `VITE_GOOGLE_CLIENT_ID`
4. Settings → **Sync to Drive** — signs in with Google if needed, then uploads/updates `expin-sync.json`

No backup password. Each Gmail gets its own encrypted file in **Expin Backups** on Drive.

**Encryption:** AES-256-GCM. Key is derived from your Google account + `VITE_BACKUP_SECRET` (set in production). Opening the file in Drive shows ciphertext only — not your expenses.

**Optional:** add to `.env.local`:
```bash
VITE_BACKUP_SECRET=your-long-random-string-here
```

#### Troubleshooting: `access_denied` / “has not completed verification”

Your OAuth app is in **Testing** mode. Only emails listed as **Test users** can sign in until you publish the app.

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **OAuth consent screen**
2. Confirm **User type** is External (or Internal for Workspace)
3. Under **Test users** → **Add users** → add every Gmail that will use backup (e.g. `pawanbondre19@gmail.com`)
4. Save and wait ~1 minute, then try **Sign in with Google** again

For friends/family: add each person’s Gmail as a test user (up to 100), or later **Publish app** (may require Google verification for Drive scope).

Also check **Credentials** → your Web client → **Authorized JavaScript origins** includes your exact dev URL (e.g. `http://localhost:5173`).

## Mobile-first UI

- Bottom tab navigation (Home, Money, Friends, Settings)
- Large touch targets, safe-area padding for notched phones
- Bottom sheets for modals
- Sticky FABs on Expenses; Khatabook-style buttons on friend ledger
- Desktop: sidebar navigation (≥1024px)

## Receipt scanner

1. Settings → add Anthropic API key (optional)
2. Expenses → **Scan** or camera FAB
3. Without a key, enter amount manually after capture

## Project plan

Roadmap, Google Drive integration steps, and phase checklist: **[PLAN.md](./PLAN.md)**.

## Repo

GitHub: [pawanbondre67/expin](https://github.com/pawanbondre67/expin) (private)
