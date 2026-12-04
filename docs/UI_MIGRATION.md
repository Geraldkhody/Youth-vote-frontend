# UI design guide: Tailwind v4 + shadcn/ui ("Fresh Green")

**Migration status: complete.** The frontend moved from plain CSS Modules to
Tailwind v4 + shadcn/ui-style components across five phases (0 foundation,
1 building blocks, 2 public pages, 3 admin, 4 cleanup/hardening). No plain
CSS Module or legacy global stylesheet remains — `src/styles/theme.css` is
the only CSS file in the project. This file is now the reference for
building and styling any new page or component; `docs/UI_BASELINE.md` keeps
the historical before/after numbers from the migration itself.

## Design philosophy

- **Phones first.** Every layout is designed for a phone screen first, then
  widened. Inputs and buttons stay at least 44px tall.
- **Trust before decoration.** This handles people's votes and money.
  Nothing is styled to look more certain or more final than the data backing
  it — see the vote-count and standing-bar honesty rules below.
- **One source of design truth.** Colours, spacing and radius live as theme
  tokens in `src/styles/theme.css`, not as one-off values scattered through
  components.
- **Components, not class soup.** Once a visual pattern repeats, it becomes
  a component in `src/components/ui` or `src/components/app`, not a
  growing string of utility classes copy-pasted across pages.
- **Public is warm and spacious; admin is denser and calmer.** The public
  nomination/voting pages can afford generous spacing and a friendlier tone.
  Admin screens (tables, review queues) favour density and low-key colour so
  staff can scan them quickly all day.
- **Accessibility built in, not bolted on.** Every theme colour pair is
  contrast-checked (`scripts/check-contrast.mjs`) before it ships. Focus
  rings are never removed. `src/styles/theme.css` also carries a global
  `prefers-reduced-motion: reduce` rule that zeroes every animation and
  transition duration, so no individual component has to remember to.
- **Restrained motion.** Transitions exist to orient, not to decorate.

## Theme tokens (`src/styles/theme.css`)

Standard shadcn/ui variable names — no prefix, since there is no legacy
stylesheet left to collide with. Each is defined once in `:root` (light)
and once in `.dark`, then mapped onto Tailwind's own `--color-*`/`--radius-*`
theme vars via `@theme inline` so utility classes (`bg-primary`,
`border-border`, `rounded-lg`, ...) work normally.

| Token | Used for |
|---|---|
| `background` / `foreground` | Page background / default text |
| `card` / `card-foreground` | Any boxed content (`Card`, dialogs, sheets) |
| `popover` / `popover-foreground` | Popover-like surfaces (dropdowns, toasts) |
| `primary` / `primary-foreground` | The brand colour — primary buttons, links, active nav |
| `secondary` / `secondary-foreground` | Low-emphasis buttons and chips |
| `muted` / `muted-foreground` | De-emphasised text and backgrounds |
| `accent` / `accent-foreground` | A **subtle hover surface** — shadcn's own meaning of "accent". Not a brand colour; don't reach for it to mean "highlighted" |
| `highlight` / `highlight-foreground` | The amber accent colour — badges, borders, large decorative areas **only**. Never used for small text on a light background (fails contrast at that size) |
| `success` / `warning` / `info` / `destructive` (+ `-foreground`) | Status colours — pair with `StatusBadge`, `Alert`, or toasts, never a bespoke colour |
| `rank-gold` / `rank-silver` / `rank-bronze` (+ `-foreground`) | `RankBadge` only. A medal colour is not a status colour |
| `border` / `input` / `ring` | Borders, form-control borders, focus rings |
| `radius` (+ derived `radius-sm/md/lg/xl/2xl/3xl`) | All corner radii |
| `tint` | A muted-green section background, between `background` and `card` — alternates with `background`/`card` to break up large white areas |
| `tint-border` | Border colour for things sitting on `tint` |
| `brand-deep` | Deep green "band" background — hero sections, closing CTA bands, the admin login page background |
| `brand-deeper` | Deepest green — footer, admin sidebar/mobile top bar |
| `on-deep` / `on-deep-muted` | Text colours for anything sitting on `brand-deep`/`brand-deeper` — never `foreground`/`muted-foreground` there, which assume a light surface |

| Token | Light | Dark |
|---|---|---|
| `background` | `#EEF3EA` | `#0e1512` |
| `tint` | `#E3EDE0` | `#131f1a` |
| `tint-border` | `#C9DAC5` | `#253129` |
| `brand-deep` | `#0F4D36` | `#0c3e2b` |
| `brand-deeper` | `#0A3526` | `#082a1e` |
| `on-deep` | `#FFFFFF` | `#ffffff` |
| `on-deep-muted` | `#D5E4D8` | `#d5e4d8` |

Run `npm run check:contrast` after changing any colour token — it fails the
build if a text pair drops below 4.5:1.

### Surface rules

- **Public pages get a `PageBand`** (deep-green header band) at the top:
  Categories, Category, Vote, Rankings, Results, Nominate. HomePage keeps
  its own hero band (same `bg-brand-deep` treatment) since its `<h1>` sits
  next to the hero illustration, not alone.
- **Sections alternate `bg-background` / `bg-tint`** below a page's band, so
  a long page doesn't read as one flat white surface — see HomePage's
  "how it works" (`background`) / "categories preview" (`tint`) / "features"
  (`background`) / "ways to vote" (`background`) / "FAQ" (`tint`) sections.
  Cards on either background stay `bg-card` (white) with `border-border`.
- **`brand-deep`** is for a page-level band a visitor reads early (hero,
  page header, admin login background). **`brand-deeper`** is for a
  structural, always-dark surface (footer, admin sidebar/top bar) —
  slightly darker so it doesn't compete with a `brand-deep` band above it.
- The public header stays `bg-card` (white) with a bottom border, even
  though the page below it may open on a deep band — the header is a
  constant, not part of the alternating surface rhythm.

## Component inventory

Never rebuild one of these by hand in a page. If none fits, add a new
shadcn primitive (see below) or a new `src/components/app` component — and
add it to this table.

### Primitives (`src/components/ui`), shadcn-generated then adapted

`scripts/check-styles.mjs` skips this directory — it's the one place
arbitrary-looking Tailwind syntax (`pointer-coarse:`, `color-mix()`) is
expected, since it's vendored-then-adapted rather than hand-written.

| Component | Purpose | Key props | Rule for pages |
|---|---|---|---|
| `button.tsx` | Clickable action | `variant`, `size` (`icon` requires `aria-label`) | Use for every clickable action; never a bare `<button>` |
| `badge.tsx` | Small status/category chip | `variant` | Use for chips; use `StatusBadge` for an actual status |
| `input.tsx` / `textarea.tsx` / `native-select.tsx` | Text/choice entry | standard HTML props | Always wrap in `FormField`, never bare |
| `checkbox.tsx` / `switch.tsx` | Boolean entry | standard Radix props | Wrap in `FormField` or a `<label>` |
| `label.tsx` | Form label | — | Used by `FormField`; rarely used directly |
| `card.tsx` | Content container | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter` | Use for any boxed content block |
| `accordion.tsx` | Expand/collapse groups | `type`, `value`/`onValueChange`, `headingLevel` (on `AccordionTrigger`, default `h3` — pass the right level if it sits directly under a page's `h1`) | Use for FAQ-style content |
| `skeleton.tsx` | Loading placeholder | `className` | Prefer via `LoadingSkeleton` presets |
| `alert.tsx` | Inline message banner | `variant` | Use for page-level notices, not toasts |
| `separator.tsx` | Visual divider | `orientation` | — |
| `dialog.tsx` | Non-blocking modal | `Dialog`, `DialogTrigger`, `DialogContent`, ... | Use for informational modals; use `ConfirmDialog` for anything needing a yes/no |
| `alert-dialog.tsx` | Blocking modal | `AlertDialog`, `AlertDialogAction`, `AlertDialogCancel`, ... | Build on this only via `ConfirmDialog`; don't assemble a new one by hand |
| `sheet.tsx` | Slide-in panel | `side` | Use for filters/secondary panels on mobile |
| `sonner.tsx` | Toast renderer | mount once as `<Toaster />` | Never call `toast()` directly — use `notify.success`/`notify.error` |

Note: `table.tsx` (raw table primitive) was removed in Phase 4 — nothing
imported it, since every admin list is built on `DataTable` instead. Re-add
it with the CLI (below) if a future page genuinely needs raw table markup
`DataTable` can't provide.

### App components (`src/components/app`), composed from the primitives

| Component | Purpose | Accessibility notes | Rule for pages |
|---|---|---|---|
| `StatusBadge` | Status string as an icon + label badge | Never colour alone — unknown statuses render neutral with their raw text | Use for every status value from the API |
| `FormField` | Wires a label/control/hint/error together | `aria-describedby`, `aria-invalid`, error has `role="alert"` | Use for every form control |
| `ConfirmDialog` | Yes/no confirmation, optionally with a required reason | Disables both buttons while pending; shows a thrown error verbatim; returns focus to the trigger | Use for approve/reject/deactivate/merge |
| `DataTable<T>` | Typed, responsive table | `sr-only` caption, proper `scope="col"`; stacked cards under 640px | Use for every admin list |
| `EmptyState` / `ErrorState` | "No data" / "Something failed" | `ErrorState`'s message has `role="alert"` | Use inside `DataTable`'s `empty` slot or standalone |
| `LoadingSkeleton` | Preset skeleton layouts | Inherits reduced-motion handling | Prefer over a one-off `Skeleton` arrangement |
| `PageHeader` | Admin page's `<h1>` + description + actions | One `<h1>` per page; its actions wrap (`flex-wrap`), never forced onto one unscrollable row | Use once per admin page |
| `SectionHeader` | Public section intro | `level` keeps heading order correct | Use for public page sections |
| `StatCard` | Labelled stat tile | `value` is tabular-nums text, printed exactly as given | Never pass a number — format money/counts before calling it |
| `CopyButton` | Copies text to the clipboard | Visible label change + hidden `aria-live="polite"` region | Use next to any code/reference value people need to copy |
| `RankBadge` | Rank number in a circle | Accessible name "Rank N"; colour is decoration only | Use on rankings/results pages |
| `NomineeAvatar` | Initials placeholder avatar | `aria-hidden` | Use wherever a nominee has no photo |
| `CodePill` | Nominee code display | Renders as a `<button>` with `aria-label` + hidden `aria-live="polite"` region when `copyText` is passed | Use for every rendered nominee code; pass `copyText` to make the pill itself tap-to-copy |
| `ProportionBar` | Purely visual standing bar | `aria-hidden`; never renders text/numbers | The *only* way to render a standing bar — never pair with a number, never show for a nominee whose count is already shown |
| `GmtTime` | Formats a timestamp in GMT | Full ISO in `title`; invalid input renders "—" | Use for every server timestamp — never format a date by hand |
| `notify` | Toast helpers | Success auto-dismisses; error is `role="alert"` and stays | Call these, never `toast()` from `sonner` directly |
| `PageContainer` | Centred max-width page wrapper | — | Use once per page as the outermost content wrapper |
| `AppIcon` | Fixed-size wrapper around a lucide icon (`sm` 16px / `md` 20px / `lg` 32px) | `aria-hidden="true"` by default, overridable | Use instead of a bare lucide icon anywhere one is rendered, so it can never grow to fill its container |
| `NominationsClosedNotice` | Plain-text stand-in for a nominate button/link once nominations are closed | A `<p>`, never a `Button`/`Link` -- must never look clickable | Use everywhere a nominate CTA would otherwise appear (outside the header, which has its own handling); show at most once per page |
| `PageBand` | Full-width `bg-brand-deep` header band holding a page's `<h1>` (+ optional description) | `title` renders as the page's one `<h1>`; omit it for a non-header deep band (e.g. a closing CTA) | Use at the top of every public content page (not HomePage, which has its own hero) |
| `CardAccent` | Wraps a card/tile with a 3px `primary`-coloured top border | Decorative only — doesn't change the wrapped content's semantics | Use on category/nominee/step cards and admin `StatCard`s |

Documented exceptions to "no one-off pixel sizes":
- `PageContainer`'s three max-widths (`max-w-[1100px]` public,
  `max-w-[1200px]` admin, `max-w-[480px]` narrow) are the page-width
  contract itself, not a value that should later collapse onto a spacing
  token.
- `CardAccent`'s `border-t-[3px]` is a deliberate design decision (a top
  accent thinner than the `border-t-2` step on Tailwind's default border
  scale), not a value standing in for a missing token.

## Rules for building a page

1. Use the component inventory above. Never rebuild a primitive or app
   component by hand inside a page.
2. Theme tokens only — Tailwind utility classes backed by the table above.
   No arbitrary colour values (`bg-[#abc123]`) and no one-off pixel sizes
   outside the documented exception. `npm run check:styles` enforces this.
3. No plain CSS. There is nothing left to coexist with — a new `.css` file
   outside `src/styles/theme.css` fails `check:styles`.
4. Mobile first, 44px minimum touch targets, visible focus rings, and
   `motion-reduce:` handled globally (see theme tokens above) — don't
   re-add component-level reduced-motion handling unless a component
   animates something the global rule can't reach (rare; `Skeleton`'s own
   `motion-reduce:animate-none` is the one existing example, kept because
   it targets a specific CSS animation, not a transition/duration).

## Adding a new shadcn component

```
npx shadcn@latest add <component>
```

This drops a new file into `src/components/ui`. It is then **ours** —
adapt it, don't treat it as a vendored dependency:

- Touch targets: bump to 44px on touch (`pointer-coarse:`) if the generated
  component is interactive and under that.
- Focus ring: keep shadcn's default focus-visible ring. Never remove it.
- Reduced motion: if the component ships its own transition/animation
  beyond what `theme.css`'s global rule already zeroes, add
  `motion-reduce:` classes the way `skeleton.tsx` does.
- Variable names: use the bare token names already in `theme.css`
  (`--primary`, `--border`, ...) — shadcn's CLI generates against those
  names directly now that there's no legacy stylesheet to collide with.
- Add a row to the component inventory table above once it's used by a
  real page.
- An added-but-unused primitive is dead weight: `npm run check:unused`
  (knip) will flag it. If nothing ends up using it, delete it — it's one
  `npx shadcn add` away from coming back.

## Data rules every page must keep

These are product/trust rules, not styling rules, but they're enforced the
same way: a page that violates one is a bug, not a style preference.

- **Vote counts**: shown only when the server sends a `votes` field.
  Never computed, estimated, or defaulted on the frontend. A missing field
  means no count is shown, full stop.
- **Standing bars** (`ProportionBar`): purely visual, never paired with a
  number or percentage, and never shown for a nominee whose vote count is
  already shown.
- **Money**: always displayed exactly as the server's pre-formatted string
  (e.g. `vote_fee_display`, `vote_amount_cedis`) — never reparsed,
  reformatted, or recalculated on the frontend. Stored values are integer
  pesewas; never floats.
- **Times**: every server timestamp goes through `GmtTime` — never
  `new Date(...).toLocaleString()` or another hand-rolled formatter (that
  renders in the browser's local timezone, not GMT).
- **Phone numbers and tokens**: never passed to a `console.*` call, in any
  environment. (`scripts/check-bundle.mjs` also greps the production build
  for a short list of secret-looking strings as a backstop.)

## Performance budgets

Enforced by `scripts/check-bundle.mjs` (`npm run check:bundle`), run after
`npm run build`. Budgets are the sizes measured at the end of Phase 4 plus
a 15% margin — a deliberate choice, not an accident of measurement:

| Budget | Limit | Measured at end of Phase 4 |
|---|---|---|
| Main/entry JS chunk (raw) | 384,500 B | 334,420 B |
| Any single route chunk (raw) | 15,900 B | 13,802 B (`VotingSettingsPage`) |
| Total CSS (raw) | 80,200 B | 69,748 B |

`check-bundle.mjs` also fails the build if:
- a public route's chunk transitively imports an admin-only chunk (traced
  through the Vite build manifest's static `imports`, not `dynamicImports`
  — every `lazy()` call lives in one `App.tsx`, so the *entry* chunk's
  `dynamicImports` naturally lists every route, admin included; that's not
  a leak, only a real static import from inside a public chunk is),
- the dev style guide (`src/pages/dev/StyleGuidePage`) appears in the
  production manifest,
- `dist/` contains a secret-looking string (`HUBTEL`, `API_SECRET`,
  `DB_PASSWORD`, the database name, `.env`, `SECRET_KEY`) or a localhost
  URL with a port.

A production build currently ships no web fonts and no image over 50 KB
(`check-bundle.mjs` reports anything over that threshold). All routes past
the public home page, and the entire admin area, are `React.lazy`-loaded.

## Accessibility

- `src/test/axe.ts` exports a configured `vitest-axe` `axe()` with
  `color-contrast` disabled (jsdom can't compute real layout/contrast —
  `scripts/check-contrast.mjs` covers that separately). Every public route
  and every admin page has at least one axe test, in its main states, in
  its existing `<Page>.test.tsx` file.
- One `<h1>` per page, correct heading order (the one real bug this caught
  during Phase 4: `AccordionTrigger`'s hard-coded `<h3>` skipping past
  `FaqPage`'s `<h1>` — fixed with a `headingLevel` prop, see the inventory
  table above).
- Every form control is wrapped in `FormField` or a `<label>`; every
  icon-only button requires `aria-label` at the type level (`button.tsx`).
- Dialogs/sheets trap focus and return it on close (Radix, via `dialog.tsx`
  /`alert-dialog.tsx`/`sheet.tsx`) — never assembled by hand.
- Status changes go through `notify` (polite) or a `role="alert"` message
  (assertive) — never a silent DOM update.
- Links to `tel:`/`mailto:` show the actual number/address as their text,
  which is inherently descriptive — never "click here".

## Optional: visual screenshot/overflow check

`npm run screenshots` (`scripts/screenshots.mjs`, needs `playwright` and
its Chromium browser installed — `npx playwright install chromium`) builds
the app, serves `dist/` with `vite preview`, intercepts every `/api/*` call
with fixtures (no backend needed; admin pages are visited as a fake
logged-in admin via the same `localStorage` bearer token the real app
uses), and screenshots every public and admin route at 360/768/1280px in
light and dark into `docs/screenshots/final`. It fails if any page
overflows horizontally at 360px. Not part of `npm run verify` (it needs a
browser binary) — run it by hand after a layout change.

## `npm run verify`

Runs, in order, and stops at the first failure: tests, production build,
contrast check, styles check, unused-code check, bundle check. This is the
one command to run before trusting a frontend change.
