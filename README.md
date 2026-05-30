# Expin — Personal Expense Tracker

Mobile-first personal finance + friend ledger app (Khatabook-style).

## Features

### Core
- Dashboard: summary, charts, calendar, friend balances, recent transactions
- Expenses & income with categories, filters, CSV export
- Friend ledger with auto-linked expenses, settlement, WhatsApp share
- Group bill split (Splitwise-style)

### Phase 2
- **Dark mode** — toggle in header (mobile) or sidebar (desktop)
- **PIN lock** — 4-digit PIN in Settings
- **Budget alerts** — banner when over monthly budget
- **Recurring expenses** — auto-post on scheduled day each month
- **Custom categories** — add emoji categories in Settings
- **Savings goal** — monthly progress bar on dashboard
- **Weekly report** — income / spend / net for current week
- **Receipt scanner** — camera upload + optional Anthropic API key
- **WhatsApp share** — ledger summary from friend detail

## Run

```bash
cd expense-tracker
npm install
npm run dev
```

Open on your phone: use your machine’s LAN URL from the Vite output (`--host` if needed).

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

Data stays in the browser (localStorage).
