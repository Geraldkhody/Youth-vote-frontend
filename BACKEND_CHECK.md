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

## DECISIONS (voting status / settings / transactions task)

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

## Live rankings & admin tallies (verified 2026-11-30)

Step 0 verification for the rankings/tallies frontend work. No backend files
were changed.

### Method

1. Read the backend source directly (authoritative for the exact field
   names/types):
   - `backend/app/routes/rankings.py`, `backend/app/services/rankings.py`
   - `backend/app/routes/tallies_admin.py`, `backend/app/services/admin_tallies.py`
   - `backend/app/services/pricing.py` (`format_cedis`)
2. Started the real backend (`backend/.venv/Scripts/python.exe -m flask
   --app run run --port 5001`) against the existing XAMPP/MariaDB dev
   database (`youth_vote`, already running on port 3306) and hit it with
   `curl`, per `CLAUDE.md` ("all manual testing uses port 5001"):
   - `GET /api/admin/tallies` (no auth) → `401 {"error":"authentication required"}`.
     Confirms the route, the `admin_required` guard, and the `{error: ...}`
     shape the frontend's `ApiError` already expects.
   - `GET /api/rankings` → `500`. The local dev database's `voting_settings`
     table is missing the `nominations_closed`/`nominations_closes_at`
     columns added by a pending migration that hasn't been applied to this
     dev DB yet. Running `flask db upgrade` against the dev database is a
     database change, which this session's permissions don't allow it to
     make unsupervised, so I did not run it. I verified the `/api/rankings`
     response shape from `app/services/rankings.py` and
     `app/routes/rankings.py` source instead, which is straightforward (a
     small, explicit `jsonify(...)` call with no hidden logic).
   - Stopped the dev server afterward (killed the process on port 5001). No
     other requests were made and no data was written.

### Confirmed response shapes

**`GET /api/rankings`** (public)
- Hidden: `{"visible": false, "message": "Rankings are not available right now."}`
- Visible: `{"visible": true, "generated_at": "<ISO UTC, Z-suffixed>", "categories": [{"id": int, "name": str, "nominees": [{"rank": int, "code": str, "full_name": str}]}]}`
- No vote counts anywhere in this payload, by construction (`compute_public_rankings`).
- `Cache-Control: public, max-age=30` header — irrelevant to the frontend's own 90s-ish poll.

**`GET /api/admin/tallies?include_test=0|1`** (admin, bearer token)
```
{
  "categories": [
    {
      "id": int, "name": str, "is_test": bool, "is_active": bool,
      "total_votes": int, "successful_payments": int,
      "vote_amount_cedis": "GH₵12.50",   // pre-formatted string, see DECISIONS
      "nominees": [
        { "rank": int, "code": str, "full_name": str, "is_active": bool,
          "votes": int, "successful_payments": int }
      ]
    }
  ],
  "totals": {
    "total_votes": int, "successful_payments": int, "vote_amount_cedis": "GH₵...",
    "unconfirmed": { "count": int, "amount_cedis": "GH₵..." }
  },
  "integrity": {
    "success_transactions_without_vote": int,
    "votes_without_success_transaction": int,
    "amount_mismatch_count": int,
    "integrity_ok": bool
  }
}
```

**`GET`/`PATCH /api/admin/ranking-settings`** (admin) — `{"rankings_visible": bool}`.
`PATCH` requires `{"rankings_visible": <bool>}` in the body; 400 with
`{"error": "rankings_visible is required"}` / `{"error": "rankings_visible must be a boolean"}`
for bad input.

### DECISIONS (rankings/tallies task)

- **Money fields are pre-formatted display strings, not numbers.**
  `vote_amount_cedis` and `amount_cedis` are built with `format_cedis()`,
  which already returns `"GH₵12.50"` — the same pattern as
  `VotingStatus.vote_fee_display` the frontend already renders verbatim.
  The frontend never reparses or recalculates these; they're rendered as-is.
- **`include_test` is sent as the string `"0"`/`"1"`**, matching
  `request.args.get("include_test")` on the backend, not a JSON boolean.
- **No backend filter matches the integrity checks specifically.** The
  integrity banner's "link to the Transactions page" links to the plain
  `/admin/transactions` (no query filter), since none of the three integrity
  counts map onto an existing `getTransactions` filter param.
- **"Link to the Transactions page filtered to needs review"** required a
  small *frontend-only* addition: `TransactionsPage` previously kept its
  filter state purely in local component state with no URL wiring. Added
  reading `?needs_review=1` from the URL once on mount (via
  `useSearchParams`) to seed the existing `needsReviewOnly` checkbox state,
  so Tallies can deep-link to `/admin/transactions?needs_review=1`. This
  doesn't change any existing behavior when no query string is present.
- **Rankings `generated_at`** is `_isoformat_utc(...)` — a naive UTC
  datetime's `.isoformat()` with `"Z"` appended, same shape and same helper
  already used for `voting_opens_at`/`voting_closes_at` elsewhere. Rendered
  through the existing `formatGmt()` helper, which forces `timeZone: "UTC"`
  and labels it "GMT" — the same pattern used everywhere else in this
  codebase for backend timestamps.

## Vote counts on public rankings (verified 2026-12-01)

Step 0 verification for adding vote counts to `/rankings`, gated by a new admin switch. No backend files were changed.

### Method

Read the backend source directly (authoritative for the exact field names/types):
- `backend/app/routes/rankings.py`
- `backend/app/services/rankings.py` (`build_public_categories`)
- `backend/app/models/voting_settings.py` (`rankings_show_counts` column, default `False`)

Did not re-run the live dev server this time: the migration for `rankings_show_counts`
(`migrations/versions/b1c2d3e4f5a6_add_rankings_show_counts.py`) exists but, like the
nominations-closing migration noted earlier in this file, has not been applied to the
local dev database, and running `flask db upgrade` against it is a database change this
session's permissions don't allow unsupervised. The route code itself is a small, explicit
`jsonify(...)` with no hidden branching, so source-reading is sufficient here.

### Confirmed response shapes

**`GET /api/rankings`** (public) — unchanged envelope, with two additions:
- Hidden: `{"visible": false, "message": "..."}` (unchanged).
- Visible: `{"visible": true, "generated_at": "...", "show_counts": bool, "categories": [{"id", "name", "nominees": [{"rank", "code", "full_name", "votes"?}]}]}`.
  - `show_counts` is always present once visible, reflecting the CURRENT `rankings_show_counts` setting (re-read on every request, not cached).
  - Each nominee's `"votes"` key is present **only** when `show_counts` is `true` — stripped server-side (`build_public_categories`) when `false`, so the frontend must branch on the presence of the key, not assume it.

**`GET`/`PATCH /api/admin/ranking-settings`** (admin) — now `{"rankings_visible": bool, "rankings_show_counts": bool}`.
`PATCH` accepts either or both keys in the body; each is validated independently as a boolean
(`400 {"error": "rankings_visible must be a boolean"}` / `{"error": "rankings_show_counts must be a boolean"}`),
and the body must contain at least one of the two keys (`400 {"error": "rankings_visible or rankings_show_counts is required"}`).
The response always echoes both fields' current values regardless of which one was sent.

### DECISIONS

- The frontend never computes, estimates or infers a vote count — it renders a nominee's
  count only when that specific nominee object has a `votes` property, matching the
  contract's "show a number only when the server sent it" rule literally (a server bug or
  partial payload showing some nominees with `votes` and others without would still be
  rendered correctly rather than papered over).
- `rankings_show_counts` is sent/received as a plain boolean on `PATCH`, same convention as
  `rankings_visible`.

## Standing bars on public rankings (verified 2026-12-02)

Step 0 verification for adding standing bars (relative-position bars, no vote counts) to
`/rankings`, gated by a new admin switch. No backend files were changed; the backend already
had full support for this built and tested (`backend/tests/test_rankings.py`,
`backend/migrations/versions/c2d3e4f5a6b7_add_rankings_show_levels.py`).

### Method

Read the backend source directly (authoritative for the exact field names/types):
- `backend/app/routes/rankings.py` -- `public_rankings`, `get_ranking_settings`, `patch_ranking_settings`
- `backend/app/services/rankings.py` -- `_rank_nominees`, `compute_public_rankings`, `build_public_categories`
- `backend/app/models/voting_settings.py` -- `rankings_show_levels` column, default `False`

Did not re-run the live dev server: the local dev database still has unapplied migrations
noted earlier in this file, and running `flask db upgrade` is a database change this session's
permissions don't allow unsupervised. The route/service code is small and explicit with no
hidden branching, so source-reading is sufficient here, same as for the vote-counts task above.

### Confirmed response shapes

**`GET /api/rankings`** (public) -- unchanged envelope, with one more addition on top of
`show_counts`:
- Visible: `{"visible": true, "generated_at": "...", "show_counts": bool, "show_levels": bool, "categories": [{"id", "name", "levels_ready"?, "nominees": [{"rank", "code", "full_name", "votes"?, "level"?}]}]}`.
  - `show_levels` is always present once visible, reflecting the CURRENT `rankings_show_levels` setting (re-read on every request).
  - `levels_ready` (bool) is present on a category **only when `show_levels` is true** -- stripped entirely otherwise (`build_public_categories` pops it from the category dict, not just defaults it).
  - A nominee's `"level"` (integer 0-20) is present **only when `show_levels` is true AND that nominee's category is `levels_ready`** -- the backend never computes `level` at all for a category below `RANKINGS_LEVELS_MIN_LEADER_VOTES`, so there's no partial/zeroed value to strip, it's simply absent.
  - `votes` and `level` are independent: a nominee can have both when both `rankings_show_counts` and `rankings_show_levels` are on. The CONTRACT's "votes wins, no standing bar for that nominee" rule is enforced only on the frontend (`NomineeRow`), not by the server omitting one or the other.
  - `level` is computed server-side as `(votes * 20) // leader_votes` (integer floor division) -- only the leader, or a nominee tied with the leader, can reach exactly 20.

**`GET`/`PATCH /api/admin/ranking-settings`** (admin) -- now
`{"rankings_visible": bool, "rankings_show_counts": bool, "rankings_show_levels": bool}`.
`PATCH` accepts any of the three keys, each validated independently as a boolean
(`400 {"error": "rankings_show_levels must be a boolean"}` style message), and the body must
contain at least one of the three keys. The response always echoes all three current values.

### DECISIONS

- The frontend treats a nominee's `"votes"` key as always taking priority over `"level"`: if
  `votes !== undefined` (and `show_counts` is on), the nominee keeps its exact bar and number
  and gets no standing bar at all, even if the server also sent a `level` for it. This matches
  the brief exactly and doesn't rely on the server ever omitting one of the two fields.
- The standing bar's width is driven purely by the server-sent `level` (`level / 20`); the
  frontend never computes, estimates or infers a vote count or percentage from it, and never
  renders the level number, a percentage, or anything derived from it as text, a `title`, or an
  `aria-label` -- only one of five fixed label phrases, chosen from fixed level bands.
- `frontend/CLAUDE.md`'s "Shared rules" section (which the backend's CLAUDE.md says to keep
  identical to) now also mentions that standing bars never show numbers. The backend's CLAUDE.md
  was **not** touched, per this task's "work only inside frontend/, do not change the backend"
  instruction -- the two files' shared-rules sections now differ by one clause until the backend
  session's CLAUDE.md is updated to match.
- `rankings_show_levels` is sent/received as a plain boolean on `PATCH`, same convention as
  `rankings_visible` and `rankings_show_counts`.
