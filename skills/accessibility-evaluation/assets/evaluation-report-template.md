# Accessibility evaluation · {{site name}}

**Date:** {{YYYY-MM-DD}} · **Evaluated by:** {{name}} · **Aiming for:** WCAG 2.2, levels A and AA
**What this is:** an automated scan of {{N}} pages plus hands-on checks. It is not a full WCAG audit and not a certification.

## Summary

{{Two or three plain sentences: the overall picture, the most important thing to fix, and the good news.}}

| Check | Result |
|---|---|
| Automated scan (axe {{version}}), {{N}} pages at phone and laptop width | {{X rules failed / no violations found}} |
| Reflow at 320px (no sideways scrolling) | {{pass / N pages fail}} |
| Keyboard only | {{pass / problem found / not tested}} |
| Visible focus | {{...}} |
| Zoom to 200% and 400% | {{...}} |
| Screen reader spot check ({{VoiceOver / NVDA}}) | {{...}} |
| Reduced motion | {{...}} |
| Video captions | {{... / no video on site}} |
| Form labels and errors | {{...}} |

Automated tools find roughly a third to half of real accessibility problems, so a clean scan means nothing obvious is broken, not that the site is fully accessible.

## Fix first

{{Problems that block people completely: can't use the form, can't reach the menu by keyboard, images of text with no description. For each:}}

### {{Plain-language problem}}

- **Who it affects:** {{screen-reader users / keyboard users / low vision / ...}}
- **Where:** {{pages or "every page (site header)"}}
- **WCAG:** {{1.1.1 Non-text Content (A)}}
- **How to fix in {{builder}}:** {{exact steps}}

## Fix next

{{Serious but with a workaround.}}

## Worth improving

{{Moderate/minor and best-practice items.}}

## Not tested yet

{{Every check marked "not tested", and anything out of scope: pages behind a login, PDFs, third-party widgets like booking or chat tools.}}

## Pages scanned

{{List of URLs}}

## Re-check

Run the scan again after any redesign, new page template, theme or plugin update, and at least every three months.
