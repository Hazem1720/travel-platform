# Final evaluation runbook (GEN-12)

Scripts that seed the SP1 Final Evaluation Seed List, keep it fresh and check
it. The code is in `backend/src/seed/evaluation/`; every command below runs
from `backend/`.

## Which database

The scripts use a **separate evaluation database**, never the shared one:

- `EVAL_MONGODB_URI` from `backend/.env`, if set;
- otherwise `MONGODB_URI` with its database renamed to `wayfare-eval`
  (same Atlas cluster).

Any database whose name lacks `eval`, or that equals the shared
`MONGODB_URI`, is refused. The scripts always run in **EGP** with email off,
whatever `backend/.env` says.

## Before you start

`backend/.env` needs:

| Variable | Why |
|---|---|
| `MONGODB_URI` (or `EVAL_MONGODB_URI`) | the cluster |
| `STRIPE_SECRET_KEY` (`sk_test_...`) | bookings are paid with real Stripe test payments |
| `STRIPE_WEBHOOK_SECRET` | the `whsec_...` printed by `stripe listen` (see below) |
| `FXRATES_API_KEY` | the CFG row wants the key set; without it the keyless tier is used |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | a test inbox (Ethereal or Mailtrap) for the email bonuses (BON-MAIL). The seed scripts never send email; `eval:start` does when `SMTP_HOST` is set |

`frontend/.env.local` needs `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (the
`pk_test_...` pair of the secret key).

## Commands

| Command | What it does |
|---|---|
| `npm run eval:seed -- --date YYYY-MM-DD` | Seeds every Seed List row relative to the evaluation date D. |
| `npm run eval:reset -- --date YYYY-MM-DD` | Wipes the evaluation data (reference data and cached rates stay) and seeds again. |
| `npm run eval:slot` | Right before the slot, re-applies the rows that expire. Run one step with `-- --only lock,idle,hold,fx`. |
| `npm run eval:check` | Checks every row, read-only, and prints which are ready. |
| `npm run eval:files` | Writes the upload test files (IMG row) to `evaluation/output/files`. |
| `npm run eval:start` | Runs the built API on the evaluation database in EGP. Run `npm run build` first. |

`eval:slot` steps:

- `lock`: U4 locked for 15 minutes after 5 failed logins (ACC-S03).
- `idle`: U2's last activity set to 31 minutes ago (ACC-S06). **Log in as U2
  in the browser first**; U2 has to log in again afterwards.
- `hold`: HOLD-F5, a 10-minute Pending Payment hold on F5 (FLT-S08).
- `fx`: today's exchange rates cached (FX1).

Right after a seed or reset, `eval:check` reports 70/74 rows ready. The
4 missing rows (U4, S1, HOLD-F5, FX1) are the `eval:slot` rows; they pass
once `eval:slot` has run.

## Rows that are not seeded

The Seed List is the university's evaluation pack (sheet "Seed List"). `eval:check` covers every seeded row. These rows are prepared another way:

| Row | How |
|---|---|
| NEW-MOD, ACC-S01 | Unused emails and a temporary password: `handout.md`, "Live-scenario inputs". |
| AL3 / H3 | Names, code or address, and files (`airline-logo.png`, `valid.jpg`): `handout.md`, "Live-scenario inputs". |
| EMPTY | CAI to HND on D+5: tell the TA. |
| FXF | Set `FXRATES_URL=http://127.0.0.1:9/latest` in `backend/.env` and restart `eval:start`. The API call fails without showing the key, and the cached rates are used and marked with their date. Empty it again and restart afterwards. |
| REN1-REN3 | Rendering per page: the table in `frontend/README.md` ("Rendering strategy"); each page says its strategy in a comment at the top. In the `next build` output, `●` is ISR/SSG, `ƒ` dynamic and `○` static. |
| BUILD | The saved `next build` output (see the checklist). |
| BON-MAIL | `SMTP_*` in `backend/.env` pointing at an Ethereal or Mailtrap inbox, with the inbox open. |
| BON-CHG | FB1 or FB3 (CAI → DXB on F4) can move to F8 or F11: same route, same cabin. |
| BON-AN | The seeded bookings give AL1 and H1 data. Analytics counts bookings by when they were made, so pick a period that includes the day you ran `eval:reset`. |

## Output (never commit it)

Everything is written to `evaluation/output/`, which is git-ignored:

- `handout.md`: every login and password, the ids and the live inputs to
  use during the evaluation;
- `ids.json`: the seeded ids (`eval:slot` and `eval:check` read it);
- `credentials.json`: the generated passwords, kept so a reset gives the
  same logins;
- `files/`: the upload test files from `eval:files`.

The output is local to the machine that ran the seed. Another machine seeding
the same database gets new passwords, so seed and run the evaluation from one
machine.

## On the day

Open four terminals:

1. Stripe webhooks:

   ```bash
   stripe listen --forward-to localhost:3000/api/payments/webhook
   ```

   Put the `whsec_...` it prints in `backend/.env` as
   `STRIPE_WEBHOOK_SECRET` before starting the API.

2. API on the evaluation database:

   ```bash
   cd backend && npm run build && npm run eval:start
   ```

3. Frontend in EGP: set `NEXT_PUBLIC_PLATFORM_CURRENCY=EGP` in
   `frontend/.env.local`, then (re)start it:

   ```bash
   cd frontend && npm run dev
   ```

4. A spare terminal in `backend/` for `eval:slot` and `eval:check`.

Have these open in the browser:

- the app: <http://localhost:3001>;
- Swagger: <http://localhost:3000/api/docs>;
- the Stripe dashboard (test mode);
- a DB viewer (MongoDB Compass or Atlas) on the evaluation database.

## Checklist

The day before, or that morning:

1. `npm run eval:reset -- --date <D>`, then `npm run eval:check` (70/74).
2. `npm run build`, `npm run eval:start`, and log in as each role from
   `handout.md` to spot-check.
3. `npm run eval:files`.
4. Save the frontend `next build` output of the evaluated version (BUILD row).
   Stop the frontend dev server first, then from `frontend/`:

   ```bash
   npx next build 2>&1 | tee ../evaluation/output/next-build.txt
   ```

Just before the slot:

1. Start everything as in "On the day".
2. Log in as U2 in the browser.
3. `npm run eval:slot`, then `npm run eval:check` (74/74).

The U4 lock and the HOLD-F5 hold last 10 to 15 minutes. If the slot starts
late, run `npm run eval:slot -- --only lock,hold` again.
