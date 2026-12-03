# UI migration: Tailwind v4 + shadcn/ui ("Fresh Green")

This is the plan for moving the frontend from plain CSS Modules to Tailwind
v4 and shadcn/ui-style components, in five phases. Phase 0 (foundation) is
done; it adds nothing visible — see `docs/UI_BASELINE.md` for the before
numbers and the final report at the end of the Phase 0 PR/commit for the
after numbers.

## Design philosophy

- **Phones first.** Every layout is designed for a phone screen first, then
  widened. Inputs and buttons stay at least 44px tall.
- **Trust before decoration.** This handles people's votes and money.
  Nothing is styled to look more certain or more final than the data backing
  it — see the vote-count and standing-bar honesty rules in `CLAUDE.md`.
- **One source of design truth.** Colours, spacing and radius live as theme
  tokens in `src/styles/theme.css`, not as one-off values scattered through
  components.
- **Components, not class soup.** Once a visual pattern repeats, it becomes
  a component in `src/components/ui`, not a growing string of utility
  classes copy-pasted across pages.
- **Public is warm and spacious; admin is denser and calmer.** The public
  nomination/voting pages can afford generous spacing and a friendlier tone.
  Admin screens (tables, review queues) favour density and low-key colour so
  staff can scan them quickly all day.
- **Accessibility built in, not bolted on.** Every theme colour pair is
  contrast-checked (`scripts/check-contrast.mjs`) before it ships. Focus
  rings are never removed.
- **Restrained motion.** Transitions exist to orient, not to decorate.
  `prefers-reduced-motion` is already honoured in `src/styles/tokens.css`
  and must stay honoured as components move to Tailwind.

## Phases

0. **Foundation** (this phase). Install Tailwind v4 + shadcn, define the
   Fresh Green theme, prove coexistence with the legacy CSS, add one
   reference component (`Button`) and the dev style guide. No existing page
   changes.
1. **Building blocks.** Rebuild the small shared primitives Tailwind-side:
   form fields, cards, badges, tables, status messages — the things
   `src/index.css`'s shared global classes currently cover. Each gets a real
   shadcn-style component in `src/components/ui`.
2. **Public pages.** Re-point the public pages (`HomePage`, `NominatePage`,
   `NomineesPage`, `VotePage`, `ResultsPage`, `RankingsPage`) at the new
   components, one page at a time, deleting that page's `.module.css` once
   it's no longer needed.
3. **Admin.** Same, for the admin pages and `AdminLayout`/`DataTable` — a
   denser, calmer pass given the admin design intent above.
4. **Cleanup.** Delete `src/styles/tokens.css` and whatever's left of
   `src/index.css`. Remove the `--legacy-*` variable renames (see
   "Coexistence" below) since there's nothing left to collide with. Drop the
   cascade-layer scaffolding in `theme.css`'s comments once it's no longer
   explaining anything real.

## Coexistence approach (Phase 0)

Tailwind's own reset (preflight) and default theme would otherwise restyle
every existing page the moment it loaded, so Phase 0 relies on **CSS
cascade layers**: an unlayered style rule always wins over a layered one,
regardless of selector specificity or source order (this is part of the
cascade layers spec, not a quirk of this setup). `@import "tailwindcss"` in
`src/styles/theme.css` compiles Tailwind's reset, default theme and utility
classes into named layers (`theme`, `base`, `components`, `utilities`).
Every legacy stylesheet (`src/styles/tokens.css`, `src/index.css`, and every
`*.module.css`) is plain, unlayered CSS. So as long as legacy CSS stays
unlayered, it keeps winning everywhere it currently applies, and Tailwind's
output only takes effect where nothing legacy already does.

That handled the *layered* half of Tailwind's output automatically. It did
**not** handle one thing cascade layers can't fix: **custom property name
collisions inside the same unlayered scope.** shadcn's CLI generates its
theme variables as a hand-written, unlayered `:root { --background: ...; }`
block (not through `@theme`, so layers don't protect it), and several of
those names — `--accent`, `--border`, `--muted`, `--radius` — are also the
exact names this project's own `tokens.css`/`index.css` already use for
unrelated brand colours. Had they been left as-is, whichever declaration
came later in the file would have silently won, changing colours and radii
on existing pages. Two fixes were applied instead, both pure renames with no
value changes:

- All of shadcn's **raw** theme variables live under an `--sc-` prefix in
  `src/styles/theme.css` (`--sc-background`, `--sc-border`, `--sc-radius`,
  etc.), never the bare names, so they can never collide with legacy's bare
  `--accent`/`--border`/`--muted`/`--radius`. Tailwind's own utility-facing
  names (`--color-background`, `--color-border`, ...) are mapped onto these
  via `@theme inline`, so `bg-primary`, `border-border` and friends still
  work normally.
- Legacy's own four variables that happened to share Tailwind/shadcn's
  `--color-*` naming convention — `--color-primary`, `--color-accent`,
  `--color-border`, `--color-background` — were renamed to
  `--legacy-color-primary`, `--legacy-color-accent`, `--legacy-color-border`,
  `--legacy-color-background` in `src/index.css` and the handful of
  `*.module.css` files that referenced them (admin `LoginPage`,
  `NomineesPage`, `TalliesPage`, `AuditLogPage`, `DataTable`). This frees
  those four names for Tailwind/shadcn's exclusive use. Values are
  unchanged; only the variable name changed, so nothing visible moved.

Phase 1 onward removes legacy CSS a file (or a page's `.module.css`) at a
time; once a given legacy declaration is gone, it stops winning and
Tailwind's equivalent takes over for that element.

## Phase 3: admin (in progress)

### Admin shell (done)

- `AdminLayout` rebuilt on Tailwind + the Phase 1 primitives: a fixed
  240px (`w-60`) sidebar on desktop (lucide icons, `NavLink`'s built-in
  `aria-current="page"` plus a left border + `font-medium` for the active
  link — colour is never the only cue), a `Sheet`-based drawer on phones
  (default `modal` Radix behaviour, so focus-trapping and Escape-to-close
  come for free), a skip link, and one `<main id="admin-main">` landmark.
  On every route change it closes the drawer, scrolls to top and moves
  focus to `<main>`, mirroring `PublicLayout`. While mounted it adds a
  `<meta name="robots" content="noindex">` tag and removes it on unmount.
  `AdminLayout.module.css` deleted.
- New `src/components/AdminShell/AdminShell.tsx` bundles `RequireAdmin` +
  `AdminLayout` into one module and is the thing `App.tsx` actually
  `React.lazy`s — this is what keeps the admin guard/chrome itself (not
  just each page) out of the public bundle. `RequireAdmin` was left
  untouched (still takes `children`, not an `Outlet`) since
  `RequireAdmin.test.tsx` renders it standalone.
- New `AdminNotFound` (in `App.tsx`) plus a trailing `/admin/*` route
  catch-all, so an unknown admin URL renders inside the admin shell
  instead of falling through to the public not-found page.
- Every admin page is now its own `React.lazy` chunk, same pattern as the
  public pages past the home page.
- `window.matchMedia` is now polyfilled once in `src/setupTests.ts`
  instead of per-test-file, since the app root will mount `<Toaster />`
  once a page actually calls `notify` (not yet — see below).

### Decisions

- `<Toaster />` is not mounted yet. No admin page calls `notify` yet (they
  still use the legacy `useToast`/`ToastProvider`), and mounting it early
  only adds `sonner` to every route's bundle for nothing. It gets mounted
  in `App.tsx` (after `<Routes>`, so its always-present `tabIndex={-1}`
  section doesn't land before the skip link in DOM order) in the commit
  that migrates the first page off `useToast`, and `ToastProvider` is
  deleted once every page that calls `showToast` has moved to `notify`
  (currently: `CategoriesPage`, `NominationsPage`, `NomineesPage`,
  `VotingSettingsPage`).
- No change-password or admin-users page exists in this codebase, so
  those parts of the admin rebuild are skipped — nothing to migrate.

### Login (done)

- `LoginPage` rebuilt on `Card` + `FormField` + `Input` + `Button`
  instead of the legacy `card`/`FormField`(admin)/`InlineError` classes.
  Added a show/hide password icon button (`EyeIcon`/`EyeOffIcon`,
  `aria-label` "Show password"/"Hide password") and a spinner
  (`Loader2Icon`) with the submit button disabled while pending — neither
  existed before. `autocomplete="username"`/`"current-password"` added
  per the design brief. The server's message is still shown exactly, in
  a `role="alert"` paragraph. No change-password page exists to migrate.
  `LoginPage.module.css` deleted; new `LoginPage.test.tsx` added (there
  was no prior test for this page).
- `FormField`'s single-child-clone contract means the toggle button can't
  live inside it (it would receive the field's `id`/`aria-describedby`
  instead of the `Input`) — the `relative`/`absolute` wrapper sits
  *around* `FormField`, not inside it.

### Voting settings (done)

- Rebuilt on `Card`/`FormField`/`Input`/`Switch`/the app `ConfirmDialog`/
  `GmtTime`, grouped into three cards (Voting, Nominations, Public
  rankings) per the design brief — same order the sections were already
  in. The three ranking toggles moved from plain checkboxes to `Switch`,
  each still paired with a visible "On"/"Off" text and its own
  confirmation dialog.
- `<Toaster />` is now mounted — inside `AdminShell`, not `App.tsx`, so it
  (and `sonner`) still only loads for admin routes, not the public
  bundle. `ToastProvider`/`useToast` stay for now: `CategoriesPage`,
  `NominationsPage` and `NomineesPage` still use them.
- The app `ConfirmDialog` manages its own pending/error state and shows
  a thrown error verbatim, so every handler that used to wrap its API
  call in `try/catch` + `showToast(err.message, 'error')` + `finally
  setBusy(false)` now just does the call, calls `notify.success`, and
  reloads — letting it throw. The page's own `busy` state (only ever
  used to disable the Save/Pause/Resume *trigger* buttons, which are
  unreachable while a modal `ConfirmDialog` is open anyway) was removed
  as dead weight once nothing set it anymore.
- `VotingSettingsPage.module.css` deleted.

### Transactions (done)

- Rebuilt on `DataTable`/`NativeSelect`/`Checkbox`/`Switch`/`GmtTime`/
  the app `StatusBadge`/`EmptyState`. Still genuinely read-only — no
  control that could change a transaction, just a Refresh button and an
  auto-refresh `Switch`. `needs_review` rows get an icon (not colour
  alone) plus the reason text. The "test" filters and phone-search box
  the Phase 3 brief mentions don't exist here: `getTransactions()` and
  `TransactionSummary` have no test/phone-search concept in this
  codebase's contract, so nothing was added for them (the backend is the
  source of truth — see `CLAUDE.md`).
- `TransactionsPage.module.css` deleted.

### Tallies (done)

- Rebuilt on `StatCard`, the app `RankBadge`/`CodePill`/`CopyButton`/
  `ProportionBar`/`StatusBadge`, `NativeSelect`, `Switch`, `Card` and
  `Skeleton`. The Unconfirmed-payments card is still never rendered. The
  category header/collapsible-panel pattern (plain `<button
  aria-expanded>` + a `role="region"` panel, `inert` while closed) is
  kept as hand-rolled markup rather than switched to the `Accordion`
  primitive or the generic `DataTable`, because neither supports what
  this page needs: open-state keyed per category (preserved across a
  background refresh without remounting), a per-row `data-highlighted`
  flag with a 1.5s highlight, and dimmed/greyed inactive rows — all still
  intact. CSV export (`buildCsv`/`downloadCsv`) is unchanged.
- `TalliesPage.module.css` deleted.

### Nominations review (done)

- Rebuilt on `DataTable`, the app `StatusBadge`/`ConfirmDialog`/
  `CodePill`/`GmtTime`/`EmptyState`, `NativeSelect`. Approve/reject/merge
  requests, the exact server-error text, and reloading after every
  action are unchanged. Reject still uses the app `ConfirmDialog` with a
  required reason; Merge — which needs its own nominee-picker `<select>`,
  not just a yes/no — is now a plain `Dialog` (not `ConfirmDialog`, which
  has no slot for extra fields) with its own pending/error state, instead
  of the legacy hand-rolled `<dialog>` + manual focus-restore.
- `NominationsPage.module.css` deleted. Added two new tests for the
  merge flow (listing active nominees of the nomination's category,
  sending the chosen id, and showing a refusal's exact message) since
  none existed before.

### Nominees (done)

- Rebuilt on `DataTable`, the app `CodePill`/`CopyButton`/
  `ConfirmDialog`/`FormField`/`EmptyState`, category cards as `Card`,
  and the detail panel as a `Sheet` (one responsive implementation for
  both phone and wide screens, not two separate renderings — Radix's
  Sheet already handles both reasonably, and the legacy page had no
  separate "wide screen" layout to preserve). Edit form, the full phone
  number shown, Deactivate with a required reason, and "only active
  nominees are listed" are unchanged. Copy moved from a bespoke
  copy/paste button with its own `showToast` success/failure messages to
  the shared `CopyButton` (visible label + `aria-live` region, no toast).
- `NomineesPage.module.css` deleted. Added `NomineesPage.test.tsx` (there
  was no prior test for this page).

### Categories (done)

- Rebuilt on `DataTable`, the app `FormField`/`ConfirmDialog`/
  `StatusBadge`, and `Card` for the add-category form. Listing every
  category (including inactive ones), create/edit, guarded
  deactivate/reactivate, and guarded delete, plus every exact
  server-error message, are unchanged. Edit needs its own name/
  code-letter/description fields, which the app `ConfirmDialog` has no
  slot for (confirmed by its props: title/description/reasonLabel/
  onConfirm, no children), so `EditCategoryDialog` is a plain `Dialog`
  with its own Cancel/Save buttons and pending/error state — the same
  pattern already used for Merge in Nominations review. Deactivate and
  delete kept `ConfirmDialog` since they're plain confirmations.
- `CategoriesPage.module.css` deleted. Added `CategoriesPage.test.tsx`
  (there was no prior test for this page).
- Also removed the legacy `ToastProvider`/`useToast`/`Toast.tsx` system
  entirely (`src/components/admin/Toast/`): once Categories migrated,
  every admin page used the app `notify`/`<Toaster />` (sonner) instead,
  so the old system had no remaining callers (confirmed via
  `grep -rln "useToast|ToastProvider" src/pages src/App.tsx`).

### Audit log (done)

- Rebuilt on `DataTable`, the app `PageHeader`/`EmptyState`/`GmtTime`,
  and the `ui` `Input`/`Button`. Filtering by action, newest-first
  ordering, the expandable `<details>`/`<pre>` block for an entry's
  details JSON, and stripping `password`/`password_hash` before
  rendering are all unchanged. The timestamp switched from
  `new Date(...).toLocaleString()` (the browser's local timezone) to
  `GmtTime`, matching every other migrated page — this was a
  pre-existing inconsistency with the project's GMT-only rule, not a
  deliberate choice to preserve.
- `AuditLogPage.module.css` deleted. No admin-users page exists in this
  codebase (no such backend endpoints), so that half of this step is
  skipped, as found in the initial gate inventory.
- With every admin page now migrated, the legacy hand-built
  `src/components/ui/{Accordion,Button,Card,FeatureCard,ImageCard,
  Reveal,SectionHeader,StepCard}` were confirmed orphaned (no import
  anywhere in `src`, via grep) and deleted entirely — `.tsx`, `.module.css`
  and their tests (`Accordion.test.tsx`, `ImageCard.test.tsx`). They were
  already unused by public pages after Phase 2; no admin page ends up
  using them either, so nothing kept them alive. Test count dropped from
  233 to 231 (those two components' own tests, not a behaviour loss).

### Edited tests

- `NominationsPage.test.tsx`: the reject-dialog query changed from
  `getByRole('dialog')` to `getByRole('alertdialog')` — the app
  `ConfirmDialog` is a Radix `AlertDialog`, not a plain dialog.
- `TalliesPage.test.tsx`: the tied-rank assertion changed from
  `getAllByRole('img', { name: 'Rank 1, tied' })` to asserting the
  accessible name is `'Rank 1'` and the visible `'tied'` text appears
  separately — same `RankBadge` convention Phase 2 already applied to
  `RankingsPage.test.tsx`, now reused instead of re-invented.
- `VotingSettingsPage.test.tsx`: swapped the legacy `<dialog>`-based
  `openDialog()` helper for `screen.getByRole('alertdialog')` (Radix's
  `AlertDialogContent` renders only while open, unlike the old
  always-rendered `<dialog>`). One switch-disabled assertion was changed
  from `getByLabelText` to `document.getElementById` — while the
  confirm dialog is a true modal, Radix marks the rest of the page
  `aria-hidden`, so the switch behind it is reachable by id but not by
  an accessible-role/label query; this is a DOM/accessibility-tree
  change, not a behaviour change (the switch is still disabled).
- None of the existing admin tests needed edits; `AdminLayout.test.tsx`'s
  two assertions (menu button `aria-expanded` toggling, Escape closing it)
  pass unchanged against the Sheet-based rebuild.
- Added three new cases to `App.test.tsx` ("App admin routes"): the
  `/admin/*` not-found page renders inside the admin shell, the noindex
  meta tag is added/removed with the admin route, and a 401 redirects to
  `/admin/login`. That last case asserts the "Log in" *button* (not a
  heading) is reached — `CardTitle` renders a styled `<div>`, not a
  heading (same as every other Phase 1/2-based page), so the page's only
  heading is its `<h1>`.

## Legacy CSS files (shrinks to zero by Phase 4)

Phase 2 (public pages) removed every public-page and public-component
`.module.css` file below, plus two now-dead global rules from
`src/index.css` (`.nominations-closed-label`, `.success-message` — no
longer referenced by any page, public or admin). What's left after Phase 2:

- `src/index.css` (still used by admin pages: `.page-message`,
  `.page-note`, `.error-message`, `.field`, `.field-error`, `.btn*`,
  `.centered-page`, `.status-badge*`, `.filters`, `.row-actions`)
- `src/styles/tokens.css`
- `src/components/admin/ConfirmDialog/ConfirmDialog.module.css`
- `src/components/admin/DataTable/DataTable.module.css`
- `src/components/admin/EmptyState/EmptyState.module.css`
- `src/components/admin/LoadingSkeleton/LoadingSkeleton.module.css`
- `src/components/admin/PageHeader/PageHeader.module.css`

All admin pages are now migrated (Phase 3 complete), and the legacy
hand-built `src/components/ui/{Accordion,Button,Card,FeatureCard,
ImageCard,Reveal,SectionHeader,StepCard}` — kept around through Phase 3
in case an admin page still needed them — turned out to have no
remaining callers anywhere and were deleted outright, `.module.css`
included. Nothing left in the list above is admin-only; the four files
remaining (`src/index.css`, `src/styles/tokens.css`, and the three
`src/components/admin/*` ones) are Phase 4 work.

Removed in Phase 2: `HeroIllustration.module.css`,
`PublicHeader.module.css`, `UssdDialBlock.module.css` (component deleted,
replaced by `src/components/app/DialCode`), `VotingBanner.module.css`,
`HomePage.module.css`, `NominatePage.module.css`, `NomineesPage.module.css`
(page deleted, replaced by `CategoriesPage` + `CategoryPage`, which are
Tailwind-based and have no `.module.css`), `RankingsPage.module.css`,
`ResultsPage.module.css`, `VotePage.module.css`.

Removed in Phase 3: every admin page's own `.module.css`
(`AdminLayout`, `LoginPage`, `VotingSettingsPage`, `TransactionsPage`,
`TalliesPage`, `NominationsPage`, `NomineesPage`, `CategoriesPage`,
`AuditLogPage`), the legacy `Toast.module.css` (component deleted,
replaced by `notify`/sonner), and the legacy hand-built
`src/components/ui/{Accordion,Button,Card,FeatureCard,ImageCard,Reveal,
SectionHeader,StepCard}` (`.tsx` and `.module.css`, confirmed orphaned).

Note: a `scripts/check-contrast.mjs` already existed before this migration,
checking contrast for the legacy `tokens.css` brand palette. It's preserved
as `scripts/check-contrast-legacy.mjs` (unchanged) — run it too when editing
`tokens.css`. `scripts/check-contrast.mjs` now checks the new Fresh Green
theme in `src/styles/theme.css` instead.

## Documented exceptions to "no one-off pixel sizes"

- `PageContainer`'s three max-widths (`max-w-[1100px]` public, `max-w-[1200px]`
  admin, `max-w-[480px]` narrow) are deliberate one-off pixel values — they
  are the page-width contract itself, not a value that should later collapse
  onto a spacing/radius token.

## Phase 1 component inventory

### Primitives (`src/components/ui`), shadcn-generated then adapted

All of these were added via `npx shadcn@latest add` and then adapted for
this project's touch-target, variant and reduced-motion rules. They are the
only place arbitrary-looking Tailwind syntax (e.g. `pointer-coarse:`,
`color-mix()`) is expected — `scripts/check-styles.mjs` skips this directory.

| Component | Purpose | Key props | Accessibility notes | Rule for pages |
|---|---|---|---|---|
| `button.tsx` | Clickable action | `variant` (default/outline/secondary/ghost/destructive/link/highlight), `size` (default/sm/lg/icon) | 40px tall (44px on touch); `size="icon"` requires `aria-label` in its type signature; visible focus ring | Use for every clickable action; never a bare `<button>` |
| `badge.tsx` | Small status/category chip | `variant` (default/secondary/outline/success/warning/info/destructive) | Decorative only — pair with text, see `StatusBadge` | Use for chips; use `StatusBadge` for an actual status |
| `input.tsx` / `textarea.tsx` / `native-select.tsx` | Text/choice entry | standard HTML props | 40/44px tall; `aria-invalid` styling built in | Always wrap in `FormField`, never bare |
| `checkbox.tsx` / `switch.tsx` | Boolean entry | standard Radix props | Expanded hit area (40/44px) via an invisible `after` pseudo-element | Wrap in `FormField` or a `<label>` |
| `label.tsx` | Form label | standard props | — | Used by `FormField`; rarely used directly |
| `card.tsx` | Content container | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter` | — | Use for any boxed content block |
| `accordion.tsx` | Expand/collapse groups | `type`, `value`/`onValueChange` for controlled use | Keyboard-operable (Radix); `motion-reduce:animate-none` | Use for FAQ-style content; pass a controlled `value` if re-renders must preserve open state |
| `table.tsx` | Raw table markup | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`, `TableCaption` | — | Don't use directly for an admin list — use `DataTable` |
| `skeleton.tsx` | Loading placeholder | `className` | `motion-reduce:animate-none` | Use via `LoadingSkeleton` presets where possible |
| `alert.tsx` | Inline message banner | `variant` (default/destructive) | `role="alert"` | Use for page-level notices, not toasts |
| `separator.tsx` | Visual divider | `orientation` | `role="separator"` (Radix) | — |
| `dialog.tsx` | Non-blocking modal | `Dialog`, `DialogTrigger`, `DialogContent`, ... | Focus-trapped, Escape/outside-click close it | Use for informational modals; use `ConfirmDialog` for anything that needs a yes/no |
| `alert-dialog.tsx` | Blocking modal | `AlertDialog`, `AlertDialogAction`, `AlertDialogCancel`, ... | Radix blocks Escape/outside-click by default (true alert dialog) | Build on this only via `ConfirmDialog`; don't assemble a new one by hand |
| `sheet.tsx` | Slide-in panel | `side` (top/right/bottom/left) | Same focus handling as `dialog.tsx` | Use for filters/secondary panels on mobile |
| `sonner.tsx` | Toast renderer | mount once as `<Toaster />` | — | Never call `toast()` directly in a page — use `notify.success`/`notify.error` |

### App components (`src/components/app`), composed from the primitives

| Component | Purpose | Key props | Accessibility notes | Rule for pages |
|---|---|---|---|---|
| `StatusBadge` | Shows a status string as an icon + label badge | `status: string` | Never colour alone — unknown statuses render neutral with their raw text, never thrown away | Use for every status value from the API; never build a bespoke status chip |
| `FormField` | Wires a label/control/hint/error together | `id`, `label`, `hint?`, `error?`, one control child | `aria-describedby`, `aria-invalid`, error has `role="alert"` | Use for every form control instead of hand-wiring ids |
| `ConfirmDialog` | Yes/no confirmation, optionally with a required reason | `open`, `onOpenChange`, `title`, `onConfirm`, `variant`, `reasonLabel?` | Disables both buttons while pending; shows a thrown error verbatim and stays open; returns focus to the trigger | Use for approve/reject/deactivate/merge — never build a confirmation modal by hand |
| `DataTable<T>` | Typed, responsive table | `columns`, `rows`, `getRowId`, `caption`, `loading?`, `empty?` | `sr-only` caption, proper `scope="col"`; becomes stacked cards (no h-scroll) under 640px | Use for every admin list; don't hand-roll `<table>` markup |
| `EmptyState` / `ErrorState` | "No data" / "Something failed" messaging | `message`, `onRetry?` (ErrorState) | `ErrorState`'s message has `role="alert"` | Use inside `DataTable`'s `empty` slot or standalone |
| `LoadingSkeleton` | Preset skeleton layouts | `preset` (card/list/table), `count?` | Inherits `Skeleton`'s reduced-motion handling | Prefer over a one-off `Skeleton` arrangement |
| `PageHeader` | Admin page's `<h1>` + description + actions | `title`, `description?`, `actions?` | One `<h1>` per page | Use once per admin page |
| `SectionHeader` | Public section intro | `eyebrow`, `heading`, `support?`, `level` | `level` keeps heading order correct — never assumes `h2` | Use for public page sections |
| `StatCard` | Labelled stat tile | `label`, `value: string`, `caption?`, `icon?` | `value` is tabular-nums text, printed exactly as given | Never pass a number — format money/counts before calling it |
| `CopyButton` | Copies text to the clipboard | `text` | Visible label changes to "Copied"/"Copy failed"; also announced via a hidden `aria-live="polite"` region | Use next to any code/reference value people need to copy |
| `RankBadge` | Rank number in a circle | `rank`, `tied?` | Accessible name "Rank N"; number always visible, colour is decoration only | Use on rankings/results pages |
| `NomineeAvatar` | Initials placeholder avatar | `name` | `aria-hidden` (decorative) | Use wherever a nominee has no photo |
| `CodePill` | Nominee code display | `code` | — | Use for every rendered nominee code |
| `ProportionBar` | Purely visual standing bar | `value` (0–1, clamped) | `aria-hidden`; never renders text/numbers | The *only* way to render a "standing bar" per `CLAUDE.md` — never pair it with a number, and never show it for a nominee whose count is already shown |
| `GmtTime` | Formats a timestamp in GMT | `iso` | Full ISO in `title`; invalid input renders "—" | Use for every server timestamp shown to a person — never format a date by hand |
| `notify` (`notify.success` / `notify.error`) | Toast helpers | message string | Success is polite and auto-dismisses (~5s); error is `role="alert"` and stays until dismissed | Call these, never `toast()` from `sonner` directly; mount `<Toaster />` once near the app root when a page starts using them |
| `PageContainer` | Centred max-width page wrapper | `variant` (public/admin/narrow) | — | Use once per page as the outermost content wrapper |

Note: none of the above are wired into any existing page yet — Phase 1 is
building blocks only. Phases 2–3 re-point pages at them one at a time.

## Phase 2: public pages (done)

Re-pointed every public route at the Phase 1 components, one page at a
time, each as its own commit. Routes changed shape slightly from the
original plan in this file to match a real "no combined nominees page"
information architecture:

- New **app shell** (`src/components/PublicLayout`): a skip link, the
  rebuilt `PublicHeader` (sticky, translucent, a Sheet-based mobile menu),
  a single `<main id="main-content">` landmark, and a shared `Footer`.
  On every route change it scrolls to top (unless the URL has a hash,
  e.g. a rankings deep link) and moves focus to `<main>`. `usePageTitle`
  sets `document.title` to `"<page> | <event name>"` per route.
- `VotingBanner` rebuilt on the `Alert` primitive (kept `role="status"`,
  not Alert's default `role="alert"`, since this is a routine
  announcement, not an urgent one).
- `UssdDialBlock` → `src/components/app/DialCode`, built on the shared
  `CopyButton` instead of a bespoke copy button.
- Every illustration SVG (`HeroIllustration` and the step/feature icons)
  recoloured onto theme tokens (`fill-primary`, `fill-highlight`, etc.)
  instead of the legacy `tokens.css` brand variables.
- `/nominees` (one page doing both category selection and nominee
  listing) replaced by **`/categories`** (a card per category, a lazily
  loaded nominee-count label, skeleton/empty/error states) and
  **`/categories/:id`** (the voting banner, live fee line, nominee cards,
  empty state linking to `/nominate`, not-found message for an unknown
  id).
- New **`/faq`** and **`/contact`** routes (`src/data/faq.ts` holds the
  shared FAQ items so the home page's 4-item preview and the full FAQ
  page never drift apart).
- `HomePage`, `NominatePage`, `VotePage`, `ResultsPage`, `RankingsPage`
  rewritten on Tailwind + the Phase 1 components; their `.module.css`
  files deleted.
- Every public route except the home page is `React.lazy`-loaded
  (`src/App.tsx`), so each is its own chunk and the home page's bundle
  stays light.
- Removed two now-dead global rules from `src/index.css`:
  `.nominations-closed-label`, `.success-message`.

### Decisions

- The mobile nav `Sheet` is rendered with `modal={false}`. Radix's modal
  dialog sets `pointer-events: none` on everything outside its portal
  while open (to block background interaction) — including the
  hamburger trigger itself, since the trigger lives in the header, not
  inside the portaled sheet content. That broke the pre-existing
  `PublicHeader.test.tsx` assertion that clicking the *same* trigger
  button again closes the menu. `modal={false}` keeps the trigger
  clickable; Escape-to-close and close-on-route-change still work (both
  tested). Full Radix focus-trapping is relaxed as a result — acceptable
  for a short nav list, but worth revisiting if the menu grows more
  interactive content.
- `CodePill`'s `code` prop was widened from `string` to `ReactNode` so
  RankingsPage can still wrap a matching code in `<mark>` for the search
  highlight.

### Edited tests (behaviour unchanged; DOM/wording changed on purpose)

- `DialCode.test.tsx` (renamed from `UssdDialBlock.test.tsx`): the copy
  button's accessible name is now "Copy"/"Copied" from the shared
  `CopyButton` component, not the old bespoke "Copy code `<x>`" wording.
  Checked via `toHaveTextContent` instead of an anchored accessible-name
  regex, since `CopyButton` renders a duplicate `aria-live` span that
  makes the exact-match name itself "Copy Copy"/"Copied Copied".
- `CategoryPage.test.tsx` / `CategoriesPage.test.tsx` (new, replacing the
  deleted `NomineesPage.test.tsx`): same reasoning — the copy button is
  queried and asserted the same way.
- `RankingsPage.test.tsx`:
  - Rank badge accessible name: the shared `RankBadge` gives a tied rank
    `aria-label="Rank 1"` (not `"Rank 1, tied"`) with "tied" as a
    separate visible text node, instead of folding ", tied" into one
    aria-label string.
  - Copy button assertion changed the same way as `DialCode.test.tsx`.
  - The standing/vote bar fill selector changed from
    `[aria-hidden="true"] > span` to `[aria-hidden="true"] > div`, since
    the shared `ProportionBar` renders a `div`, not a `span`.
  - The page is now wrapped in a `<section>` (the pre-existing "no stray
    digits" test relies on `.closest('section')`, which the old
    implementation had via its own CSS Module wrapper).

No other existing test files were edited. `src/App.test.tsx` and two new
cases in `PublicHeader.test.tsx` were added for the shell-level
behaviour (one `<h1>` per public route, skip link, landmarks, focus
moving to `<main>` on navigation, document title per route, Escape/
route-change closing the mobile menu).

### Skipped

Playwright screenshots (`scripts/screenshots.mjs`) were not added —
Playwright is not installed in this project and installing a browser
automation dependency is a bigger, separate decision than this phase's
page-by-page scope.
