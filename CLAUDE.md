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
- No Redux. Tailwind v4, with the theme defined in CSS (`src/styles/theme.css`, the "Fresh Green" theme — see `docs/UI_MIGRATION.md`). shadcn/ui-style components are generated into `src/components/ui` and then owned by us — edit them directly, don't treat them as a vendored library.
- Use the `cn()` helper (from `cn`, re-exported via `@/lib/utils`) to merge class names, instead of template-literal string concatenation.
- Use theme tokens only: Tailwind utility classes backed by the theme (`bg-primary`, `text-muted-foreground`, `border-border`, etc.). No arbitrary colour values (`bg-[#abc123]`) and no one-off pixel sizes, unless documented as an exception in `docs/UI_MIGRATION.md`.
- No new plain CSS files. Legacy plain-CSS files (`src/index.css`, `src/styles/tokens.css`, and the existing `*.module.css` files) shrink phase by phase and are deleted in Phase 4 — see `docs/UI_MIGRATION.md` for the phase list and the current coexistence approach (cascade layers, so legacy CSS keeps winning over Tailwind's output until it is deliberately removed).
- Every page still following the legacy pattern lives in its own folder named after it, containing its `.tsx` file, its `.module.css` file if it has component-specific styles, and its `.test.tsx` file if it has tests (e.g. `src/pages/NomineesPage/NomineesPage.tsx` + `NomineesPage.module.css`). Import CSS Modules as `styles` and reference classes via `styles.foo`. New, Tailwind-based components don't get a `.module.css`.
- Styles genuinely shared across multiple legacy components (buttons, form fields, cards, tables, status messages, page layout) stay as plain global classes in `src/index.css` for now, until their consuming pages move to Tailwind. Only give a component its own `.module.css` for styles unique to that component. A component with no component-specific styles has no CSS file.
- To style a global class nested inside a CSS Module selector (e.g. a shared `.btn` inside `.detail`), wrap it in `:global(...)` so CSS Modules doesn't hash it.
- Mobile first. Inputs and buttons at least 44px tall. Admin tables scroll horizontally on small screens.
- All API calls go through `src/api/client.ts`, using `credentials: "include"`. No `fetch` calls in components.
- Errors from the server are shown as returned in the `error` field of the response body.
- A 401 on an admin call sends the user to `/admin/login`.
- Admin pages sit behind `RequireAdmin`.
- Dev server proxies `/api` to `http://127.0.0.1:5001`, so no CORS changes are needed.
- The backend is the source of truth. Do not change the backend from the frontend session. If an endpoint is missing or differs from the contract, record it and build to the real shape.
- Tests run from inside `frontend/`: `npm test` (which runs `vitest run`).

## Commands

- Install: `npm install` (from `frontend/`)
- Dev server: `npm run dev`
- Test: `npm test`
- Build: `npm run build`
