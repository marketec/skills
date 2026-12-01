# Language and honesty

Read this before writing a statement, a client report, or anything public about a site's accessibility.

## Words to use and avoid

| Say | Don't say | Why |
|---|---|---|
| accessibility evaluation, automated scan | audit (unless a full manual audit was done), certification, compliance check | No one certifies WCAG conformance. "Audit" implies the full WCAG-EM process (every success criterion, by a trained person, on a defined sample). |
| aims for WCAG 2.2 AA | complies with, meets, is compliant with | Automated tools can't prove conformance. |
| partially conforms (only after a full manual review) | fully conforms, 100% accessible | "Fully" requires every criterion verified by a person on every page. |
| no violations found by the automated scan on N pages | passed accessibility, accessible | The scan covers a part of WCAG, not all of it. |
| known limitations, what still falls short | (leaving the section out) | Hiding gaps is what turns an honest mistake into a misleading claim. |
| report a problem | complaints | Invites feedback rather than defensiveness. |

## Which WCAG version

- **WCAG 2.2** (W3C, October 2023) is the current version. Its A and AA criteria include nearly all of 2.1 and 2.0, so aiming for 2.2 AA also covers 2.1 AA. The scanner checks all three.
- **WCAG 2.1 AA** is what several laws still name, including the US Department of Justice rule for state and local government websites (ADA Title II, 2024; in April 2026 its deadlines moved to April 2027 for larger governments and 2028 for smaller ones). Agencies building for cities, schools or counties should check the current date for their client. Private-business ADA cases (Title III) usually point to 2.1 AA as the yardstick, though the law itself names no version.
- The **European Accessibility Act** (in force June 2025) applies to many businesses selling certain products and services to EU customers; it points to EN 301 549, which is based on WCAG 2.1 AA.
- Say "aims for WCAG 2.2 AA" by default. If a client is a government body or sells into the EU, tell them which standard their rules name and suggest a professional audit.

This is general information, not legal advice. Say that once when the person asks about laws or lawsuits, and suggest a lawyer for their specific situation.

## Why automated results are only part of the story

Automated tools find roughly 30 to 57 percent of issues depending on how you count (Deque, which makes axe, reports about 57% by volume of issues; by WCAG criteria it's closer to a third). They can't judge:

- whether alt text actually describes the image
- whether the reading and focus order make sense
- whether a custom widget works with a screen reader
- whether error messages are helpful
- captions' accuracy, or whether content needs captions at all

So the statement always names which hands-on checks were done and which weren't.

## Overlays and "accessibility widgets"

Recommend against them. An overlay is a script that adds a toolbar and claims to make a site accessible or compliant automatically.

- They don't change the site's real code, so the problems a screen reader hits are still there.
- Many blind users report overlays interfere with their own assistive tech.
- They have not stopped lawsuits; sites with overlays are still sued.
- The US Federal Trade Commission ordered accessiBe to pay $1 million (announced January 2025, final April 2025) for claiming its overlay could make any website WCAG-compliant.

If the site already has one, note it in the evaluation, scan with it on (that's what visitors get), and suggest removing it once the real fixes are in. Don't confuse overlays with genuine user settings built into the site (a reading-font switch, a dark mode), which are fine.

## Handling reports

- Reports may reveal a disability. Send them to a private inbox, don't add the sender to marketing lists, and don't keep them longer than needed.
- **Health, legal and financial clients** (dentists, clinics, therapists, law offices): add a line asking people not to include health or case details in the form, and turn off or limit form-entry storage on the site (Elementor Pro's "Collect Submissions", form-plugin entry databases) so reports live only in the inbox. The client may have privacy rules (such as HIPAA) that cover what the form collects; suggest they check with whoever handles their compliance.
- Reply within the time the statement promises. If a fix will take longer, say so and offer another way to get the information now.
- Update the statement's "known limitations" when a report reveals a new gap, and its date when anything changes.
