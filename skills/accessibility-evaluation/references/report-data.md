# The shareable HTML report

`scripts/report.mjs` turns the scan (`results.json`) and your evaluation (`evaluation.json`) into one self-contained HTML file: no scripts, no outside requests, readable on a phone, printable to PDF. It's what an agency hands a client.

```bash
node report.mjs --scan ./results/results.json --eval ./evaluation.json --out ./accessibility-report.html
```

Then scan the report itself (`node scan.mjs --url file:///full/path/accessibility-report.html`) and fix anything it finds before sending it. An accessibility report that fails accessibility is the fastest way to lose the client's trust.

A worked example is in `assets/example-evaluation.json`.

## evaluation.json

| Field | Required | What goes in it |
|---|---|---|
| `siteName` | yes | The business or site name |
| `siteUrl` | no | Home page URL |
| `date` | no | Defaults to the scan date |
| `preparedFor`, `preparedBy`, `contact` | no | Client, agency or person, and how to reach them |
| `brandColor` | no | Hex color for the header. If white text on it is under 4.5:1, the report uses dark blue instead and notes why |
| `summary` | yes | 2 or 3 plain sentences: the overall picture, the most important fix, the good news. Blank line between paragraphs |
| `manualChecks` | yes | `[{ "name", "method", "status", "note" }]`. `method` is `scripted` (from `interact.mjs`), `person` (done by hand) or `not-done`. `status` is `pass`, `problem`, `review` (a script found something a person must judge), `not-tested` or `n/a`. List every check, including the ones not done, so the client sees what was and wasn't covered. The axe scan and 320px reflow rows are added automatically |
| `issues` | yes | One per **cause**, not per rule hit (see below) |
| `notTested` | no | Pages behind logins, third-party widgets, PDFs, checks skipped |
| `nextSteps` | no | Short ordered list |

Text fields accept `**bold**`, `` `code` `` and blank-line paragraphs. Nothing else, and no HTML (it's escaped).

### issues

```json
{
  "priority": "fix-first",
  "title": "The appointment field has no label",
  "whoAffected": "Screen-reader and voice-control users",
  "where": "Home page and Contact",
  "wcag": "4.1.2, 1.3.1 (level A)",
  "effort": "Quick fix",
  "ruleIds": ["label"],
  "explanation": "What happens to a real person, in one or two sentences.",
  "fix": "Exact steps in their builder."
}
```

- `priority`: `fix-first` (blocks people completely: most level A failures, keyboard traps, unlabeled form fields), `fix-next` (serious with a workaround: most contrast and reflow problems), `improve` (minor and best practice).
- `ruleIds` links the plain-language issue to the scan's technical detail, shown in a collapsed "Technical details" section. Leave it out for problems found by hand.
- `effort`: `Quick fix`, `Moderate` or `Larger`. Rough size only, to help prioritize. Never hours or money.
- Group: one missing label in the site header is one issue on "every page", not 30.

## No score

Don't add a percentage or letter grade. axe gives pass/fail per rule, and a made-up score invites the question "so 85% is compliant?" The counts by priority and the checks table say more, honestly.

## No pricing, ever

The report is an accessibility evaluation, not a quote or an invoice. It never contains prices, rates, hours, cost estimates or totals, even if the person asks: pricing belongs to the agency, in its own proposal, where it knows its rates and terms. `report.mjs` refuses to build if `evaluation.json` has a pricing field or any text with a money amount. If someone wants to quote the work, tell them to use the "Fix first / Fix next / Worth improving" list and the effort labels as the scope for their own proposal.

## Sharing the report

- **Best:** send the file, or print it to PDF (the print styles hide nothing important: technical details print open).
- **If hosting it:** use an unlisted or password-protected link, and keep it off search engines (the report already has `noindex`). A public list of a business's accessibility failures is exactly what serial ADA plaintiffs look for, so a report about a client's live site shouldn't sit at a guessable public URL.
- Get the client's OK before using their report as a portfolio example, and remove their name if they'd rather.
- Evaluating a **prospect's** public site before they hire you is fine, but frame the report as help, not a threat. "Here's what we'd fix" sells; "you could get sued" reads like a scam, and many real scams use exactly that line.
