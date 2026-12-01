---
name: accessibility-evaluation
description: Evaluate any website's accessibility against WCAG 2.2 AA with an automated axe scan plus guided hands-on checks, then write an honest accessibility statement and build the statement page and "report a problem" form for whatever the site runs on (Next.js, WordPress, Elementor, Framer, Webflow, Squarespace, Wix, Shopify). For code projects it also adds an axe test that blocks a release when a page fails. Use this whenever someone mentions accessibility, a11y, WCAG, ADA website requirements, screen readers, an accessibility statement or policy page, an axe or Lighthouse accessibility score, accessibility for a client site, or wants to know if their site is accessible, even if they don't say "evaluation".
license: MIT
---

# Accessibility evaluation

This skill does four jobs. Most people want all four, in this order, but each one stands alone:

1. **Scan**: run axe on the live or staging site at phone and desktop widths, plus a 320px reflow check.
2. **Evaluate**: walk the person through the checks a robot can't do, and turn everything into a shareable HTML evaluation report.
3. **Statement**: write an honest accessibility statement from those findings.
4. **Build**: put the statement page and a "report a problem" form on the site, in whatever builder it uses. For code projects, add the scan as a test that blocks a release.

Ask what they want only if it isn't clear. "Check my site" means jobs 1 and 2. "I need an accessibility statement" still starts with job 1, because a statement written without evidence is a guess.

## The rule that makes this trustworthy

Say only what the evidence supports. Accessibility claims carry legal weight: website accessibility lawsuits target small businesses every year, and the FTC made an overlay company pay $1M in 2025 for advertising compliance its product didn't deliver. An honest statement with a list of known gaps protects the site owner. An inflated one is evidence against them.

So, in everything this skill produces:

- Call the work an **accessibility evaluation** or **automated scan**. Not a "certification", not a "compliance check", not a full WCAG audit (that is a longer manual process, see `references/language-and-honesty.md`).
- Never write "fully compliant", "ADA compliant", "100% accessible" or "certified". Write "aims for WCAG 2.2 AA" and say what has and hasn't been tested.
- Always include a known-limitations section. If the scan found nothing, the limitations are the tests nobody has done yet (screen reader, real users).
- Say out loud that automated tools find roughly a third to half of real problems.
- Recommend against accessibility overlay widgets (toolbars that claim to fix a site with one script). They don't fix the underlying code and many screen-reader users find them harder to use.
- Never put pricing, rates, hours or cost estimates in anything this skill produces. It's an evaluation, not a quote; agencies price the work in their own proposals.
- Add one line, once, that this isn't legal advice when the person asks about laws or lawsuits.

Read `references/language-and-honesty.md` before writing a statement or a client-facing report.

## Job 1: Scan

The scanner is `scripts/scan.mjs`. It works on any public URL because it tests the finished page in a real browser, which is what every site builder produces in the end.

**Run it in a scratch folder, never inside the person's project**, so you don't add packages to their site:

```bash
SCAN_DIR="$(mktemp -d)"
cp -r <this-skill>/scripts/* "$SCAN_DIR"/
cd "$SCAN_DIR" && npm run setup          # installs axe + Playwright + Chromium, one time per folder
node scan.mjs --url https://example.com --url https://example.com/contact --out ./results
```

Options worth knowing:

- `--sitemap <url> --max 15` scans pages from a sitemap. WordPress core uses `/wp-sitemap.xml`; Yoast and Rank Math use `/sitemap_index.xml`; most other builders use `/sitemap.xml`. If there's no sitemap, pick pages by hand.
- Pick pages that cover each **template**, not every page: home, one content page, one listing, contact/form page, checkout or booking if any. Ten well-chosen pages beat a hundred blog posts with the same layout.
- `--click "<selector>"` clicks a cookie banner's accept button first, so the banner doesn't hide content. Scan once *with* the banner too, since visitors see it.
- `--widths 390,1280` is the default (phone, laptop).

Exit code 0 means no violations, 1 means violations found, 2 means the scan itself failed. Output: `results/summary.md` (readable) and `results/results.json` (everything).

**Requirements:** Node 20 or newer and permission to download Chromium (about 130 MB, once). If a Playwright Chromium is already on the machine, run `npm install` instead of `npm run setup` and point `PLAYWRIGHT_BROWSERS_PATH` at it. If the environment can't run Node (for example a chat with no code execution), say so and fall back to the free axe DevTools or WAVE browser extensions, which the person runs page by page; then continue with job 2.

**Limits to tell the person:** pages behind a login, password-protected staging sites and builder preview links (Elementor, Framer, Webflow previews need you signed in) can't be scanned by URL. Use a public staging link, or publish and scan right away.

## Job 2: Evaluate

Read `results/summary.md`, then:

1. **Group by cause, not by count.** One missing label in a site-wide header shows up on every page. Say "the newsletter field in the footer has no label (every page)", not "47 violations".
2. **Translate each problem into plain words**, who it affects and how to fix it in their builder. "The search button has no name, so a screen reader says 'button' and nothing else. In Elementor Pro: select the button, Advanced > Attributes, add `aria-label|Search`." Check the fix exists in their builder before promising it.
3. **Walk the person through the hands-on checks** in `references/manual-checks.md`: keyboard only, visible focus, 200% and 400% zoom, a 5-minute screen-reader spot check, reduced motion, video captions, and the form's error messages. Give them one check at a time with exact steps. If they skip a check, record it as "not tested", never as passed.
4. **Handle "Needs a person to check" items.** These are usually text over images, gradients or shadows. Explain how to check contrast by hand (any contrast checker, 4.5:1 for normal text, 3:1 for large text and icons).
5. **Build the HTML report.** Write `evaluation.json` and run `scripts/report.mjs`; read `references/report-data.md` first for the format, the no-score and no-pricing rules, and how to share it safely. Scan the finished report too. For an agency this is the client deliverable. If the person wants markdown instead (or HTML isn't possible), use `assets/evaluation-report-template.md`.

## Job 3: Statement

Fill in `assets/accessibility-statement-template.md` from the evaluation. Every sentence must trace back to something real: a check that ran, a feature that exists, a gap that was found. Ask the person for what you can't know:

- Their name or business name, and who answers reports
- A reply time they will actually keep (5 business days is realistic for a small business)
- A second way to reach them that doesn't depend on the form (email, phone, or a social account)
- Anything offered offline (events, appointments, documents in other formats)

If you can't ask (the person is away), leave a clearly marked placeholder such as `{{phone number}}` and list it at the end of your reply. Never invent contact details, reply times or features.

**Fix first, then publish.** If the scan found level A problems (things that block people completely), recommend fixing them before the statement goes live, then re-scanning and updating the statement. Most are quick builder settings. If they publish anyway, the statement must list those problems.

**When the hands-on checks were skipped**, the statement can't claim any feature it didn't verify. Drop unverified items from "What's built in" (remove the whole section if nothing was verified), and in "How I check it" say plainly that hands-on testing hasn't been done yet.

Write it in plain, first-person language at about an 8th-grade reading level. Date it. If the site was built with accessibility features on purpose (keyboard support, reading-font switch, reduced motion), list them, but only the ones that exist and work.

## Job 4: Build

Work out the stack first: look at the project files if you have them. Otherwise check the page's HTML (`curl -s <url> | grep -io 'generator[^>]*\|wp-content\|elementor\|framerusercontent\|data-wf-\|squarespace\|wixstatic\|cdn.shopify'`) and confirm with the person. If the markup doesn't match what they told you, say so: the URL may not be the real site. Then read the one matching reference:

| Site runs on | Read |
|---|---|
| Next.js, React, or any code repo with CI | `references/build-nextjs.md` |
| WordPress, Elementor, Divi, Bricks, block themes | `references/build-wordpress.md` |
| Framer, Webflow, Squarespace, Wix, Shopify, others | `references/build-other-builders.md` |

Every stack gets the same three pieces:

1. **The statement page** at `/accessibility`, with real headings (H1 for the title, H2 per section), not bold paragraphs.
2. **A "report a problem" form** on that page: name, email, page or URL, what happened, and an optional "what do you use" (screen reader, keyboard, zoom). The form itself must pass the scan: visible labels, errors announced, no puzzle CAPTCHA. Reports can mention a disability, so they go to a private inbox and never into a marketing list.
3. **A link in the footer** of every page labelled "Accessibility".

Code projects also get **the gate**: `assets/a11y.spec.ts` and `assets/accessibility.yml` add the scan to CI so a pull request that introduces a violation can't merge. Builder sites have no pipeline, so their gate is a habit: run job 1 on the staging link before every publish. Say which one they have.

After building, **scan the new statement page** (if you only wrote the steps, give the person the exact scan command to run once it's live) (job 1, just that URL) and show the result. A statement page that fails its own scan undermines everything on it.

## Finishing

End with: what was scanned and when, what was found and fixed, what still falls short, and the next human check to do. Hand over the HTML report and the statement as files. Suggest re-running the scan after any redesign, new template, or plugin update, and at least every quarter.
