# Fitcore

A counter-sheet membership register for a small gym's front desk. The first inch
of the screen answers two questions: **who owes money, and whose plan has run
out.** Everything else — the full member list, one member's five notebook
columns, recording a payment — stays one or two taps away.

One Expo (React Native) codebase, two targets: an Android APK for the phone the
staff actually carry, and the same app running in a browser, which is how it is
previewed and demoed.

> **Status: milestone 1 — UI prototype.** Every screen runs on invented seed data
> held in memory. There is no database, no login, and nothing is saved; buttons
> that would write say so instead of pretending. Recording payments, staff login,
> WhatsApp receipts and the backend are the next milestones.

## Screens

| Route | Screen | What it is for |
| --- | --- | --- |
| `/` | Counter | Today at one branch: payments to collect, plans that ended, cash taken today. |
| `/members` | Member list | Everyone at the branch, alphabetically, with a search box and an owing / ended / current filter. |
| `/member/[id]` | Member | The five notebook columns, the amount still owed, and the payment history. |
| `/add` | Add member | Name, phone, join date, plan — with the expiry date computed live as you type. |
| `/owner` | Owner roll-up | Collected this month, outstanding, active and ended members, total and per branch. Read-only, no charts. |

The counter screen is the design argument: a new staff member who has been
trained for thirty seconds should still know what to do first. So it leads with a
sentence, not a dashboard of widgets — "4 payments to collect before close" — and
repeats the same three numbers underneath for anyone who prefers them.

## How the numbers work

`src/data/model.ts` holds every rule as a plain function, with no React Native
imports, so it can be loaded and checked without the app bundle.

- A **plan** is monthly, 3-month or 6-month. `addMonths` does the date arithmetic;
  it is deliberately naive about month ends, and the one function to change when
  that policy is decided.
- **Amount left** is the plan fee minus everything collected on that plan, never
  below zero. Part payments are normal, so this is the number the desk cares
  about, not "paid / unpaid".
- A member gets **one chip** — ended, owing, ending this week or settled — with
  ended winning, because a lapsed plan is what the desk has to act on. A member
  can still be both ended *and* owing: the chip says ended, the balance says
  what is left, and the counter lists them under both headings.
- Money is formatted with Indian digit grouping by hand (`Rs 1,00,000`) so the
  phone and the browser group identically.
- All dates are ISO strings (`YYYY-MM-DD`) compared as text; "today" comes from
  the desk's own timezone, never UTC.

## Run it

    npm install
    npx expo start --web      # web app at http://localhost:8081
    npx expo start            # then press "a" for Android, or scan the QR with Expo Go

`web.output` is `server` in `app.json` (Expo Router's server output), which is how
the local web build in `dist/` was produced. For a plain static host, set it to
`single` before exporting.

## Layout

    src/app/            one file per route (expo-router)
    src/components/     the shared sheet: Screen, Card, MemberRow, Stat, Nav, Button
    src/data/model.ts   every money, date and status rule - no React imports
    src/data/seed.ts    invented members and two branches, dates relative to today
    src/theme.ts        one palette, one radius, one type scale

`model.ts` deliberately imports nothing from React Native, so the date, money and
status rules can be checked in plain node without the app bundle.

## Seed data

Everything on screen is invented, with dates relative to the day you open the app,
so a demo never goes stale. Two of the gym's eight branches are seeded (`b3` and
`b5`) because the owner screen shows an across-branches roll-up and a single
branch would leave it half empty. The plan fees in `seed.ts` are plausible
placeholders, not real prices.

## Milestones

1. Screens on seed data (this repo) — done
2. Store: SQLite on device, the three lists read from it
3. Record a payment, and the WhatsApp receipt link that follows it
4. Add and renew a member, with the expiry arithmetic
5. Staff login and the owner-only roll-up
6. Backend on Cloudflare Workers + D1, sync, and the paste-a-list importer

## Credits

Bootstrapped from the Expo `create-expo-app` template (MIT, 650 Industries, Inc.).
The author's copyright is at the top of `LICENSE`; the template's own MIT notice
is reproduced at the end of it, which is the condition that licence sets.
