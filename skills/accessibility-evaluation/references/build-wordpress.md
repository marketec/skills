# Build: WordPress, Elementor and other WordPress builders

Menu names change between versions. Confirm each step in the person's dashboard instead of insisting on these exact labels.

## 1. The statement page

1. Pages > Add New. Title: **Accessibility statement**. Set the permalink (slug) to `accessibility`.
2. Build it with **real headings**: the page title is the H1; each section ("My goal", "What's built in", ...) is an H2.
   - Block editor: use Heading blocks set to H2, List blocks for lists.
   - Elementor: use the Heading widget and set **HTML Tag** to H2 (the default is H2, but check; a lot of templates change it to div or p for styling). Use the Text Editor widget's bullet list for lists, not separate text boxes per line.
   - Divi/Bricks/others: set the heading level on the module, not just the font size.
3. Keep it plain: no animations, no sliders, no text in images. It's a page people with access needs land on first.
4. Don't add an accessibility overlay or "accessibility toolbar" plugin while you're here (see `language-and-honesty.md`).

## 2. The report form

Use whatever form tool the site already has, so there's one inbox and one plugin to maintain.

| Tool | Notes |
|---|---|
| Elementor Pro Form widget | Field settings: turn **Label** on (the widget can hide labels; don't). Actions After Submit: Email. |
| WPForms (Lite is free), Fluent Forms (free), Gravity Forms, Contact Form 7 | All work. Contact Form 7 needs `[label]` markup written by hand; prefer one with visible labels by default. |
| Free Elementor (no Pro) | No form widget. Add a free form plugin above and place its shortcode. |

Fields:

| Label | Type | Required |
|---|---|---|
| Name | text | yes |
| Email | email | yes |
| Which page? | text or URL | no (prefill with the referring page if the tool supports it) |
| What happened? | paragraph | yes |
| What do you use? (screen reader, keyboard, zoom, ...) | text | no |

Settings:

- **Send to:** a private inbox. Subject: `Accessibility report from {Name}`. Reply-to: the sender's email.
- **No marketing:** don't connect this form to a newsletter or CRM list. Reports can reveal a disability.
- **Spam:** use a honeypot (most form plugins have one) and invisible checks (Cloudflare Turnstile, reCAPTCHA v3). Avoid the "I'm not a robot" puzzle (reCAPTCHA v2) on this form.
- **Confirmation:** show a text message on the page ("Thanks, {{I'll/we'll}} reply within {{the reply time from the statement}}."), not a redirect that loses context. Make sure it's announced: test with VoiceOver, it should be read out after submit.
- **Errors:** submit it empty while testing. Each error should name the field.
- Under the form, give a second way to reach you (email address, phone or social account), for anyone the form fails.

## 3. The footer link

Add a link labelled **Accessibility** to `/accessibility` in the site footer so it appears on every page:

- Classic themes: Appearance > Menus, add the page to the footer menu.
- Block themes: Appearance > Editor > Patterns or Template Parts > Footer, add a Navigation or Paragraph link.
- Elementor Pro: Templates > Theme Builder > Footer, add the link.

## 4. The gate (before every publish)

WordPress sites have no build pipeline to block a bad change, so the gate is a habit:

1. Make changes on a staging copy (most managed hosts offer one-click staging) or publish and scan right away.
2. Run the scan on the changed pages: `node scan.mjs --url https://staging.example.com/page`.
3. Fix anything new before pushing staging to live.
4. Re-scan the whole sample after theme, page-builder or plugin updates. Updates are a common source of new problems.

Staging sites behind a password or "coming soon" mode can't be scanned by URL. Temporarily allow access, or scan right after publishing.

## 5. Common WordPress/Elementor fixes

| Problem | Typical fix |
|---|---|
| Icon-only buttons or links (social icons, search, cart) have no name | Elementor Pro: Advanced > Attributes, `aria-label|Instagram`. Free: use a widget with a text label, or add a screen-reader text option if the theme has one. |
| Images missing alt text | Media > Library, fill in Alternative Text. Decorative images: leave alt empty, don't type "image". |
| Low-contrast text over hero images | Add a solid or semi-opaque overlay behind the text, or darken the image. |
| Headings used for styling (H4 because it looked right) | Pick the level by structure, then style it with the font settings. |
| Focus outline removed by theme | Customizer > Additional CSS: `:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }` |
| Carousels/sliders auto-play | Turn off autoplay or make sure a visible pause button exists. |
| Page language missing | Settings > General > Site Language. |
