# Frontend release checklist

Manual checks before every deploy, on top of `npm run verify` (automated:
tests, build, contrast, styles, unused code, bundle). None of this
replaces that command — run it first.

## Every page, phone width, light and dark

For each public route (`/`, `/nominate`, `/categories`, `/categories/:id`,
`/vote`, `/results`, `/rankings`, `/faq`, `/contact`) and each admin page
(`/admin/login`, `/admin/nominations`, `/admin/nominees`,
`/admin/categories`, `/admin/audit-log`, `/admin/voting`,
`/admin/transactions`, `/admin/tallies`):

- [ ] Open at ~360px wide (a real phone, or devtools device mode).
- [ ] No horizontal scroll, no clipped text, no overlapping controls.
- [ ] Toggle the OS/browser colour scheme to dark and recheck the same
      page — text stays readable, nothing goes invisible.

(`npm run screenshots` automates the 360/768/1280 × light/dark capture and
the horizontal-overflow check, if Playwright's Chromium is installed —
run it and skim `docs/screenshots/final` as a shortcut for the above.)

## Keyboard-only run

- [ ] Tab from the very top of a public page and an admin page. The skip
      link appears first and jumps to `<main>`.
- [ ] Every interactive element (links, buttons, form controls, menu
      items) is reachable in a sane order and shows a visible focus ring.
- [ ] Open a dialog/sheet/alert-dialog (e.g. reject a nomination, open the
      mobile nav) — focus moves into it, Tab stays trapped inside, and
      Escape/Cancel returns focus to the element that opened it.

## Each of the five voting states

Drive `/vote` (or the admin voting settings page, which controls these)
through: not scheduled, upcoming, open, paused, closed. Confirm the public
page's messaging and whether the vote form is actually usable matches the
state — don't rely on just the badge text looking right.

## Each admin switch

Toggle every `Switch`/checkbox-backed setting (ranking visibility, show
counts, show levels, auto-refresh toggles, voting pause/resume) and
confirm the confirmation dialog (where present), the resulting state, and
the exact page text all agree with what was actually saved.

## Deep link refresh

- [ ] Load `/categories/:id` for a real category directly (not via
      in-app navigation), and reload it. No flash of the wrong page, no
      404.
- [ ] Load an admin page directly while logged in, and while logged out
      (confirm the 401 → `/admin/login` redirect).
- [ ] Load a nonsense path under `/admin/*` — it renders the admin
      not-found page inside the admin shell, not the public 404.

## Vercel preview login test

- [ ] On the actual Vercel preview URL (not localhost), log in as an
      admin, confirm the session persists across a reload, and log out.
- [ ] Confirm `/admin/*` responses carry `X-Robots-Tag: noindex` and the
      security headers in `vercel.json` are present (browser devtools →
      Network → response headers on any request).

## Slow-network test

- [ ] Devtools → Network → throttle to "Slow 3G" (or similar). Confirm
      every lazy-loaded route shows a reasonable loading state (not a
      blank screen) and nothing crashes while a chunk is still loading.
