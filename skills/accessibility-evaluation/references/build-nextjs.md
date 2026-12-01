# Build: Next.js and other code projects

For a Next.js App Router project with TypeScript. The same pieces work in any React or code project; adjust paths.

Before writing files, read the project's own rules (AGENTS.md, CLAUDE.md, a design system doc). Follow its folder layout, styling and copy rules over the defaults here, and ask before adding anything the project doesn't already allow (a new dependency, a new email service).

## 1. Statement page

Copy `assets/nextjs/page.tsx` to `app/accessibility/page.tsx`. Fill the content from the filled-in statement template. Keep one `<h1>`, an `<h2>` per section, real `<ul>` lists, and plain layout: no animation, no text in images.

If the project already has a layout for legal pages (privacy, terms), reuse it so the statement looks like it belongs.

## 2. Report form

1. Copy `assets/nextjs/AccessibilityReportForm.tsx` into the project's components folder (for example `components/interactive/`). It's a client component with no dependencies beyond React.
2. Copy `assets/nextjs/route.ts` to `app/api/accessibility-report/route.ts`.
3. Wire `sendReport()` to the email service the project already uses. If it has none, ask which to use; don't pick one.
4. Put the inbox address in a server-only env var (`ACCESSIBILITY_REPORT_TO`), never a `NEXT_PUBLIC_` one. Add it to `.env.example`.
5. If other forms in the project have rate limiting, Turnstile or a shared contact handler, reuse that instead of this route. marksarria.com, for example, sends both privacy and accessibility messages through one `/api/contact` handler with a `topic` field.
6. Change "I'll reply" in the form's messages to "we'll" for a team.

What the form does right, so later edits don't undo it: visible labels, "(required)" in text, `aria-invalid` and `aria-describedby` linking each error to its field, focus moving to the first error, a polite live region announcing success or failure, 44px minimum tap targets, 16px text so iPhones don't zoom, and a honeypot instead of a CAPTCHA.

## 3. Footer link

Add a link labelled "Accessibility" to `/accessibility` in the site's footer component so it's on every page.

## 4. The gate

1. Install: `pnpm add -D @playwright/test @axe-core/playwright` (or npm). Skip what's already installed.
2. Copy `assets/a11y.spec.ts` to `tests/a11y.spec.ts`. Fill `PAGES` with a path for every template, then add a test for each state that changes what's on screen: open menu, dialogs, form errors, success messages, a cookie banner on first visit. The more states, the more the gate catches.
3. Make sure `playwright.config.ts` has a `webServer` that builds and starts the site and a `baseURL`. Test at a phone width and a desktop width, for example with two `projects` (390px and 1280px viewports).
4. CI: if the repo already runs Playwright in a workflow, the new spec runs with it. Otherwise copy `assets/accessibility.yml` to `.github/workflows/accessibility.yml`.
5. Turn on branch protection for `main` with this check required, or a failing test just shows a red X instead of blocking the merge. In GitHub: Settings > Branches (or Rules > Rulesets) > require status checks to pass.
6. Run it locally once and fix whatever it finds before merging the gate itself.

Optional, as marksarria.com does: write a short `doc/accessibility-report.md` with the date, the standard, screens covered, what was found and fixed, contrast checked by hand, and the next human checks. Link to it from the statement's "How I check it" section if you want to show your work.

## 5. Verify

- `npm run build` passes and types check (no `any`).
- The a11y spec passes at both widths.
- Tab through `/accessibility`: every field reachable, focus visible, submit empty and hear the errors with VoiceOver.
- Submit a real report on a preview deploy and confirm it reaches the inbox.
