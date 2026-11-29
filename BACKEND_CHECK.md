# Backend check

Backend verified running at `http://127.0.0.1:5001` on 2026-11-01.

## Voting status / settings / transactions (verified 2026-11-29)

The backend was live on **`http://127.0.0.1:5000`** this session (not 5001 — `vite.config.ts`'s dev proxy already targets `5000`, which matches). All shapes below were confirmed both by live request and by reading the route/model source.

| Endpoint | Tested | Status | Shape matches contract |
|---|---|---|---|
| `GET /api/voting/status` | yes | 200 | yes — `{state, is_open, vote_fee_pesewas, vote_fee_display, voting_opens_at, voting_closes_at}`. Dates are ISO text ending in `Z` (UTC) |
| `GET /api/admin/voting-settings` (no token) | yes | 401 | `{"error": "authentication required"}` — code-reviewed for the 200 shape: `{id, vote_fee_pesewas, voting_opens_at, voting_closes_at, voting_paused, updated_at, updated_by}`. **No `state` field here** — the admin settings endpoint doesn't compute voting state, only the public `/api/voting/status` does. **No "last updated by" admin name** — `updated_by` is just an admin id (int or null), not a name. See DECISIONS. |
| `PATCH /api/admin/voting-settings` | code-reviewed | — | Body takes `vote_fee_cedis` (string/number cedis, e.g. `"1.50"`), `voting_opens_at`/`voting_closes_at` (ISO text, assumed UTC if no offset given). Rejects fee ≤ 0 and `closes_at <= opens_at` with `400 {"error": "..."}`. Fee can change while voting is open; it only affects new transactions. |
| `POST /api/admin/voting/pause`, `POST /api/admin/voting/resume` | code-reviewed | — | No body. Both return the updated settings. Idempotent (pausing an already-paused row is a no-op, same for resume). |
| `GET /api/admin/transactions` (no token) | yes | 401 | `{"error": "authentication required"}` — code-reviewed for the 200 shape: array of `{reference, nominee_code, nominee_name, quantity, amount_cedis, status, needs_review, review_reason, last_status_outcome, last_status_note, callback_sent_at, callback_attempts, created_at, phone, minutes_since_fulfilment}`. `status` is one of `pending`/`success`/`failed`/`cancelled`. Phone is pre-masked by the server (`***...123`), already safe to render as-is. Supports `?status=`, `?needs_review=1`, `?callback_overdue=1` query filters. **No `id` field** in the summary — `reference` is the unique row key for React lists. |
| `GET /api/admin/transactions/search?phone=...` | yes | **404** | Route does not exist on the backend. Per the brief: hid the phone search box, listed under DECISIONS. |

## DECISIONS (this task)

- `/api/admin/transactions/search` does not exist (confirmed with a live 404, not just missing from the route list) — the Transactions page has no phone search box.
- The admin voting-settings response has no computed `state` and no admin name for "last updated by". The Voting Settings page therefore also calls the public `GET /api/voting/status` to get `state`/`vote_fee_display` for the status block, and shows "last updated" as just the timestamp (no admin name, since the API doesn't return one).
- Transaction summaries have no `id`, only `reference` — used as the React list key and the row's natural identifier everywhere in the UI.

## Public endpoints (live-tested)

| Endpoint | Tested | Status | Shape matches contract |
|---|---|---|---|
| `GET /api/categories` | yes | 200 | yes — `{id, name, code_letter, description, is_active, created_at}` |
| `POST /api/nominations` (valid body) | yes | 201 | yes — returns the created nomination. Phones are normalized server-side to `233XXXXXXXXX` regardless of the input format (`0...`, `233...`, `+233...`) |
| `POST /api/nominations` (invalid category) | yes | 400 | `{"error": "category does not exist or is not active"}` |
| `GET /api/nominees?category_id=N` | yes | 200 | yes — `{id, code, full_name, category_id}`, no phone |
| `GET /api/nominees` (no category_id) | yes | 200 | returns all active nominees across categories (not in contract, but harmless — frontend always passes `category_id`) |

## Auth endpoints (live-tested)

| Endpoint | Tested | Status | Notes |
|---|---|---|---|
| `GET /api/auth/me` (logged out) | yes | 401 | `{"error": "authentication required"}` |
| `POST /api/auth/login` (wrong credentials) | yes | 401 | `{"error": "Invalid email or password"}` |
| `POST /api/auth/login` (correct credentials) | **not tested** | — | No admin account exists in the dev database, and creating one via `flask create-admin` was blocked by sandbox permissions in this session (it writes to the DB). See DECISIONS. |
| `POST /api/auth/logout` | not tested | — | Code read directly (`backend/app/routes/auth.py`) — pops the session, matches contract. |

## Admin endpoints (not live-tested, code-reviewed instead)

No admin session could be established (see above), so these were verified by reading the Flask route and model source directly rather than by calling them:

- `backend/app/routes/review.py` — `GET/POST /api/nominations*` (list, approve, reject, merge) match the contract exactly, including error messages and status codes (400 for "not pending", 404 for missing nomination/nominee).
- `backend/app/routes/nominees.py` — `GET /api/nominees/<id>`, `PATCH /api/nominees/<id>`, `POST /api/nominees/<id>/deactivate` match the contract.
- `backend/app/routes/audit.py` — `GET /api/audit-log?action=` exists, admin-gated, latest 100 newest-first. **Not missing** — the audit log page will be built.
- `backend/app/models/nominee.py` — the full nominee dict (`to_dict`) also includes `deactivation_reason` and `created_at` in addition to the contract's fields. These extra fields are used on the nominee detail page but are additive, not a conflict.
- `backend/app/models/audit_log.py` — `details` is a JSON object (or `null`), not necessarily a string.

## DECISIONS

- Could not obtain or create admin credentials to live-test the auth/admin flow end-to-end (creating an admin via `flask create-admin` was blocked as a database-writing action in this sandboxed session). Admin-only endpoints were verified by reading the backend source instead of calling them live. Request/response handling is written to match that source exactly; if real-world behavior differs, it should surface immediately as a clear server error message in the UI.
- `/api/audit-log` exists and is admin-gated, so the Audit log page is included (not skipped).
- Nominee's full admin-only shape includes two fields beyond the contract (`deactivation_reason`, `created_at`); both are shown on the nominee detail page since they're useful and already present in the response.
- Phone numbers are normalized server-side to `233XXXXXXXXX` on save; the frontend send users' phone numbers as typed and lets the backend normalize them, since `validatePhone` only needs to check the three accepted input formats before submit.
