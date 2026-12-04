# CLAUDE.md — Frontend (Youth Awards Nomination & Voting)

## Shared rules (keep identical in both files)

### What the system does
A parish youth awards system. Public users nominate people for award categories through a web form (free). Anyone votes for approved nominees through a USSD menu and pays by Mobile Money (paid). Admins review nominations, manage nominees and categories, and see an audit log. There is also a public rankings page; it shows a nominee's vote count only when the server sends one (gated by an admin-controlled `rankings_show_counts` setting) — the frontend never computes, estimates or infers a count itself. Separately, an admin-controlled `rankings_show_levels` setting can turn on standing bars (how close a nominee is to its category leader); standing bars never show a number, a percentage, or anything derived from one — only a fixed text label — and never appear for a nominee whose vote count is already shown.

### Business rules
- Nominations are free. Voting is paid.
- Vote fee is one amount set by the admin, default GH₵1.00, stored in pesewas (100).
- Money is always stored as integer pesewas. Never floats.
- Nominee codes are a category letter plus two random digits from 10 to 99 (e.g. B47). Unique within a category. Never sequential.
- Phone numbers are accepted as 0XXXXXXXXX, 233XXXXXXXXX or +233XXXXXXXXX and stored as 233XXXXXXXXX.
- Nominations start as pending. Only pending nominations can be approved, rejected or merged.
- Deactivate, never delete. Nominees, categories and admins are deactivated.
- Testing: all manual testing uses port 5001. Show real terminal output and real responses, never a summary.

## Frontend rules

- Vite, React, TypeScript (react-ts template), react-router-dom, vitest with @testing-library/react.
- Experienced-level React: function components, hooks, typed API responses, small custom hooks where they help.
- No Redux. Tailwind v4 + shadcn/ui-style components — the Tailwind/shadcn migration is complete (see `docs/UI_MIGRATION.md`, now the final design guide). `src/styles/theme.css` is the only CSS file in the project; there is no plain CSS, no CSS Module, and nothing left to coexist with.
- Build every page from the component inventory in `docs/UI_MIGRATION.md` — `src/components/ui` (shadcn primitives, generated then owned by us — edit directly, don't treat as vendored) and `src/components/app` (composed app components). Never rebuild one by hand in a page; add a new shadcn primitive via its CLI, or a new app component, and add it to that inventory.
- Use the `cn()` helper (from `cn`, re-exported via `@/lib/utils`) to merge class names, instead of template-literal string concatenation.
- Theme tokens only: Tailwind utility classes backed by `src/styles/theme.css` (`bg-primary`, `text-muted-foreground`, `border-border`, etc.). No arbitrary colour values (`bg-[#abc123]`) and no one-off pixel sizes, unless documented as an exception in `docs/UI_MIGRATION.md`. No new `.css` file outside `theme.css`. `npm run check:styles` enforces both.
- Mobile first. Inputs and buttons at least 44px tall. Admin tables scroll horizontally (stacked cards below 640px via `DataTable`) on small screens.
- Every public route and every admin page needs an axe accessibility test (`src/test/axe.ts`) in its main states, in its own `<Page>.test.tsx`. One `<h1>` per page, correct heading order, every form control labelled, every icon-only button has `aria-label`.
- All API calls go through `src/api/client.ts`. No `fetch` calls in components.
- Errors from the server are shown as returned in the `error` field of the response body.
- A 401 on an admin call sends the user to `/admin/login`. Admin pages sit behind `RequireAdmin`.
- Dev server proxies `/api` to `http://127.0.0.1:5001`, so no CORS changes are needed.
- The backend is the source of truth. Do not change the backend from the frontend session. If an endpoint is missing or differs from the contract, record it and build to the real shape.
- Never log a phone number or an auth token with `console.*`.
- Tests run from inside `frontend/`: `npm test` (which runs `vitest run`).

## Working rules

- Do NOT write new tests. Do NOT run `npm run verify`. Edit existing tests only if they break, and then change the minimum.
- Keep command output short (pipe long output through `tail -n 20`). Do not re-read files already known.
- Run `npm run build` while working and `npm test` once at the very end (report pass/fail counts only).

## Commands

- Install: `npm install` (from `frontend/`)
- Dev server: `npm run dev`
- Test: `npm test`
- Build: `npm run build`
- Full pre-deploy check (tests, build, contrast, styles, unused code, bundle): `npm run verify`
- Optional visual/overflow screenshots (needs Playwright's Chromium installed): `npm run screenshots`
