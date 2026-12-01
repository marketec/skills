# Build: Framer, Webflow, Squarespace, Wix, Shopify and others

The pattern is the same everywhere: a page at `/accessibility` with real headings, a form that emails a private inbox, and a footer link. Menu names change often, so confirm steps in the person's editor.

## Every builder

1. **Page:** create a page, slug `accessibility`, title "Accessibility statement". Use the builder's heading element with the level set (H1 title, H2 sections). In visual builders, check the tag, not just the text style: a "Heading 2" style may still be a paragraph underneath.
2. **Form fields:** Name (required), Email (required), Which page? (optional), What happened? (required, multi-line), What do you use? (optional). Visible labels on every field. Placeholder text alone is not a label.
3. **Form delivery:** to a private inbox, never into a newsletter or marketing list.
4. **Spam:** honeypot or invisible check. No image puzzles.
5. **Second contact method** under the form.
6. **Footer link** labelled "Accessibility" in the global footer.
7. **Scan** the published page.

## Builder notes

| Builder | Page and headings | Form | Watch out for |
|---|---|---|---|
| **Framer** | New page, set path `/accessibility`. Set each text layer's tag (H1/H2/P) in the text properties. | Native Form component; set "Send to" email or a webhook. Turn on field labels (the default layout can show only placeholders). | Heavy scroll/appear animations. Framer respects "reduce motion" for some effects only, so test it. |
| **Webflow** | New static page, slug `accessibility`. Heading element, choose H1/H2 in settings. | Form block; Site settings > Forms sets the notification email. Each Input needs a Label element linked to it (select label, set "For"). | Custom interactions that hide content from keyboards; nav menus built from div blocks instead of the Navbar component. |
| **Squarespace** | Pages > add page, URL slug `accessibility`. Text block heading styles map to H1 to H4. | Form block; Storage: email. Labels are shown by default. | Fixed headers covering focused elements when tabbing. |
| **Wix** | Add page, SEO settings > URL slug `accessibility`. Set the text "HTML tag" in the text settings. | Wix Forms, notification to email. | The editor's own Accessibility Wizard is fine to run; it's a checker, not an overlay. Check heading levels it suggests. |
| **Shopify** | Online Store > Pages > Add page, handle `accessibility`. Use the rich-text Heading dropdown. | Use the theme's contact form; add a page template with the contact form section, or add a hidden "topic: accessibility" field if the theme supports custom fields. Messages go to the store's sender email. | Apps that inject widgets (reviews, chat, upsells) often bring their own problems; list them under "Other companies' parts". |
| **Hand-written HTML / other** | `<h1>` and `<h2>` elements. | Any form service (Formspree, Basin, Netlify Forms). `<label for>` on every field, `aria-live="polite"` on the result message. | Same rules as the code reference. |

## The gate

None of these have a pipeline that can block a publish, so:

- Before publishing a change, scan the staging or preview link if it's public (Webflow's `.webflow.io` staging domain is public; Framer and Squarespace previews usually need a login).
- Otherwise publish and scan immediately, and fix anything new the same day.
- Re-scan everything after a template or theme change, and every quarter.
