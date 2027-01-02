# probetrend

For people who teach children with dyslexia and other learning differences. You type in the short checks you already give each week. probetrend says for each child: too early to say, not clear yet, on course, or change something. It gives the chance of reaching the goal, and drafts the letter to the parents.

It has no tests or passages in it, makes no diagnosis, and doesn't say which method to use.

![This week, with a made-up practice](docs/screenshots/week.png)

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5216
```

The database is made on first start. "Open the sample practice" on the home page opens eight made-up children without an account. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `SMTP_URL` | Messages stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Messages from the contact page go to the outbox |

## Tests
```sh
npm run typecheck
npm test                       # engine, API, isolation between practices
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
node study/simulate.ts test    # the comparison below, several minutes
```

## How often is it right?
Tested on 3,000 made-up children whose true growth is known, checked every week to week 14. Growth and scatter come from published studies.

| Rule | Child on course, wrongly told to change | Child falling short, found |
|---|---|---|
| probetrend | 11% | 73% |
| Four scores in a row under the line | 13% | 70% |
| Three in a row | 28% | 83% |
| A spreadsheet trend line | 63% | 97% |
| Middle of the last three | 74% | 99% |

Against four in a row the gain here is small. It is large after a change of teaching: when the new teaching doesn't work either, probetrend says so for 95% within nine weeks and four in a row for 47%, with about the same false alarms (8% and 7%). Of children who climbed 3 words a week and then stood still for eight weeks, 15% are still told "on course". It has not been tested on real children's scores. Method, sources and the cases where it does worse: `study/README.md`.

## Where things are
| Folder | What |
|---|---|
| `src/engine` | The line, the chance, the answer, the letter, the spreadsheet reader. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Screens and API |
| `src/server` | Accounts, workspaces, plans, mail |
| `migrations` | Database changes, run on start |
| `study` | The test with made-up children, and its results |
| `brand` | Logo and colours |

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
