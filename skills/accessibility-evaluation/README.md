# accessibility-evaluation

A Claude skill that evaluates a website's accessibility and helps you publish an honest accessibility statement.

**What happens when you run it**

1. **Scan.** axe checks your pages against WCAG 2.2 A and AA at phone and laptop width, plus a 320px reflow check. Works on any public URL, whatever built the site.
2. **Evaluate.** Claude explains each problem in plain words, with the fix for your builder, walks you through keyboard, zoom, screen-reader and form checks, and builds a shareable HTML evaluation report (no pricing).
3. **Statement.** Claude writes your accessibility statement from what was actually found, including what still falls short.
4. **Build.** The statement page, a "report a problem" form, and a footer link, for Next.js, WordPress/Elementor, Framer, Webflow, Squarespace, Wix or Shopify. Code projects also get an axe test in CI that blocks a merge when a page fails.

**Files**

| Path | What |
|---|---|
| `SKILL.md` | Instructions Claude follows |
| `scripts/scan.mjs` | The scanner. Run it yourself: `cd scripts && npm run setup && node scan.mjs --url https://your-site.com` |
| `scripts/interact.mjs` | Scripted keyboard, focus, zoom, motion, media, form and screen-reader-preview checks |
| `scripts/report.mjs` | Builds the HTML report from the scan plus an `evaluation.json` (example in `assets/`) |
| `references/` | Honest wording, hands-on checks, and build steps per site builder |
| `assets/` | Statement and report templates, Next.js page/form/API route, Playwright test, GitHub Actions workflow |

MIT licensed. Part of [Mark Sarria's skills](../../README.md).
