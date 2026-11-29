# FitCore

Membership and payments for a gym's front desk, on the phone the staff already
carry. The first screen answers what the desk has to act on today — who has
ended, who owes money, who ends this week — and every member, payment and
renewal is saved on the phone.

One Expo (React Native) codebase. The Android app is the product; the web build
is a preview (it runs on sample data in memory and saves nothing).

> **Status:** feature branch `feat/revamp-mvp`. Records save on the phone
> (SQLite). Payments, receipts, renewals, add member and voids work. Not built
> yet: sync between phones (Cloudflare Workers + D1), staff sign-in with PINs,
> the spreadsheet export, and the paste-a-list importer.

## What it does

| Screen | Route | For |
| --- | --- | --- |
| Today | `/` | Money collected (today or this month, UPI/cash split), counts of ended / owing / ending soon, and the people who need a call, each with a one-tap WhatsApp reminder. |
| Members | `/members` | Search by name, phone or card ID number; filter by status. |
| Member | `/member/[id]` | Balance, plan, every payment (tap for its receipt), Record payment, Renew, "Card not given yet". |
| Record payment | `/pay/[id]` | Amount, UPI or cash, day, and for a part payment when the rest is promised. |
| Receipt | `/receipt/[id]` | The membership card, "Give the card now", send on WhatsApp, void with a reason. |
| Renew | `/renew/[id]` | New plan; starts at the later of today and the current end, so early renewals keep their days. |
| Add member | `/add` | Name, phone, ID No. (next number pre-filled), start day, plan, money taken now. |
| Owner | `/owner` | This month across branches and per branch. |
| Settings | `/settings` | Dark (default) / Light / Match phone; ending-soon window; one-tap WhatsApp card. |

## Rules worth knowing

All money and date rules are plain functions in `src/data/model.ts` and
`src/data/dates.ts` (no React Native imports), covered by node tests.

- A member has one or more **plan periods** (monthly, 3 months, 6 months, annual);
  every payment belongs to one period, so a renewal never mixes money between plans.
- **Months clamp at month end:** 31 Jan + 1 month = 28 Feb (29 in a leap year).
- **Renewal** starts at the later of today and the current end date.
- A payment goes to the **oldest period still owing** and can never exceed what
  that period owes. Payments are **never edited or deleted** — only voided once,
  with a reason. The database enforces these too (triggers in `src/data/repo.ts`).
- A part payment carries a **promised-by** date (a week by default); the owing
  list puts broken promises first.
- Paid in full → **"Give the card now"** until staff mark the paper card handed over.

## WhatsApp

- Reminders and the text receipt use `wa.me` links: WhatsApp opens with the text
  filled in, staff press send. No account or approval needed.
- The receipt card is drawn by the app and captured as a picture
  (`react-native-view-shot`). "Send on WhatsApp" opens the member's chat with the
  text receipt; when staff come back to the app, the picture is sent into the same
  chat (WhatsApp only routes a picture to a number whose chat this phone has opened).
- `modules/fitcore-whatsapp` is a local Expo module for a one-go send; it is used
  only when "Display over other apps" is on, and is still being proven on a device.
- `patches/react-native-share+12.3.1.patch` adds a `directToChat` option; it is
  re-applied by `npm install` (patch-package).

## Run it

    npm install
    npm test                  # node tests: rules, seed, receipts, the real SQL on node:sqlite
    npm run typecheck         # app + test configs
    npx expo start --web      # web preview (sample data in memory)

Android release APK (local, debug-signed), with JDK 17 and the Android SDK:

    npx expo prebuild --platform android
    cd android && ./gradlew assembleRelease
    # android/app/build/outputs/apk/release/app-release.apk

Expo Go cannot run this app's custom native code (the WhatsApp module, the patched
share plugin); use a built APK on a phone.

## Layout

    src/app/                one file per route (expo-router); (tabs)/ holds Today, Members, Owner
    src/components/         ui.tsx (the kit), member-row, tab-bar, receipt-card
    src/data/dates.ts       dates and money formatting
    src/data/model.ts       records, rules, roll-ups, changes
    src/data/repo.ts        SQLite schema, migrations, triggers, reads and writes
    src/data/store.tsx      the single source of data for the screens
    src/data/db-expo*.ts    phone database (web: none)
    src/data/messages.ts    WhatsApp reminder and receipt text, wa.me links
    src/data/seed.ts        invented sample members, dates relative to today
    src/lib/send-card*.ts   picture capture and WhatsApp sending (web: none)
    modules/fitcore-whatsapp  local Expo module (Android)
    test/                   node tests (npm test)

## Sample data

Everything on screen at first launch is invented: member names, ID numbers in the
400s and 300s, fees (₹1,600 / ₹4,500 / ₹8,500 / ₹15,000 are placeholders), with
dates relative to the day you open the app. It is written to the phone's database
only when the database is empty.
