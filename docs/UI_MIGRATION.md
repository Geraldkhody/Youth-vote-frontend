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

## Legacy CSS files (shrinks to zero by Phase 4)

- `src/index.css`
- `src/styles/tokens.css`
- `src/components/admin/ConfirmDialog/ConfirmDialog.module.css`
- `src/components/admin/DataTable/DataTable.module.css`
- `src/components/admin/EmptyState/EmptyState.module.css`
- `src/components/admin/LoadingSkeleton/LoadingSkeleton.module.css`
- `src/components/admin/PageHeader/PageHeader.module.css`
- `src/components/admin/Toast/Toast.module.css`
- `src/components/AdminLayout/AdminLayout.module.css`
- `src/components/illustrations/HeroIllustration/HeroIllustration.module.css`
- `src/components/PublicHeader/PublicHeader.module.css`
- `src/components/ui/Accordion/Accordion.module.css`
- `src/components/ui/Button/Button.module.css`
- `src/components/ui/Card/Card.module.css`
- `src/components/ui/FeatureCard/FeatureCard.module.css`
- `src/components/ui/ImageCard/ImageCard.module.css`
- `src/components/ui/Reveal/Reveal.module.css`
- `src/components/ui/SectionHeader/SectionHeader.module.css`
- `src/components/ui/StepCard/StepCard.module.css`
- `src/components/UssdDialBlock/UssdDialBlock.module.css`
- `src/components/VotingBanner/VotingBanner.module.css`
- `src/pages/admin/AuditLogPage/AuditLogPage.module.css`
- `src/pages/admin/CategoriesPage/CategoriesPage.module.css`
- `src/pages/admin/LoginPage/LoginPage.module.css`
- `src/pages/admin/NominationsPage/NominationsPage.module.css`
- `src/pages/admin/NomineesPage/NomineesPage.module.css`
- `src/pages/admin/TalliesPage/TalliesPage.module.css`
- `src/pages/admin/TransactionsPage/TransactionsPage.module.css`
- `src/pages/admin/VotingSettingsPage/VotingSettingsPage.module.css`
- `src/pages/HomePage/HomePage.module.css`
- `src/pages/NominatePage/NominatePage.module.css`
- `src/pages/NomineesPage/NomineesPage.module.css`
- `src/pages/RankingsPage/RankingsPage.module.css`
- `src/pages/ResultsPage/ResultsPage.module.css`
- `src/pages/VotePage/VotePage.module.css`

Note: a `scripts/check-contrast.mjs` already existed before this migration,
checking contrast for the legacy `tokens.css` brand palette. It's preserved
as `scripts/check-contrast-legacy.mjs` (unchanged) — run it too when editing
`tokens.css`. `scripts/check-contrast.mjs` now checks the new Fresh Green
theme in `src/styles/theme.css` instead.

Note: `src/components/ui/*` already held a set of hand-built, plain-CSS
components (`Button`, `Card`, `Accordion`, `FeatureCard`, `ImageCard`,
`Reveal`, `SectionHeader`, `StepCard`) before this migration started — these
are unrelated to the new shadcn `Button` now also living in
`src/components/ui/button.tsx` (lowercase filename, shadcn's convention).
They coexist for now (different filenames, same directory); reconciling or
renaming the legacy ones is Phase 1 work, done alongside rebuilding each one
as a real shadcn-style component.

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
