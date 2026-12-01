# Hands-on checks (what a robot can't do)

`scripts/interact.mjs` now does the mechanical part of checks 1, 2, 3, 5, 6 and 7 (Tab walk, focus styles, zoom and text spacing, motion after 5 seconds, caption tracks, empty-form submit) and previews check 4. Use this list for what's left: anything the script marked **review**, and the judgment calls a script can't make (does the order make sense, is the alt text good, do the errors and captions say the right thing, does the main task work with a real screen reader).

Give the person one check at a time, with the exact steps, and wait for their answer before the next. Record each as **pass**, **problem found** (with what happened), or **not tested**. Never mark a skipped check as passed.

Do these on the home page, the main form (contact, booking or signup) and one content page. About 20 minutes total.

## 1. Keyboard only (5 min) · WCAG 2.1.1, 2.1.2, 2.4.3

1. Click in the browser's address bar, then put the mouse away.
2. Press **Tab** repeatedly through the whole page. **Shift+Tab** goes back.
3. Use **Enter** on links and buttons, **Space** on checkboxes, arrow keys in menus and radio groups, **Esc** to close pop-ups.

Problems to look for:

- Something you can click with a mouse but never reach with Tab (menus, sliders, accordions, "read more").
- Getting stuck: Tab keeps cycling inside a widget or pop-up and can't get out (a keyboard trap).
- The order jumps around the page in a way that doesn't match what you see.
- A pop-up opens but focus stays behind it, so Tab moves through the page underneath.
- On Mac Safari, turn on "Press Tab to highlight each item" in Settings > Advanced first, or test in Chrome.

## 2. Can you see where you are? (2 min) · WCAG 2.4.7, 2.4.11

While tabbing, there should always be a clear outline or highlight on the current item. Problems: the focus disappears on some items, or it's so faint you lose it. A common builder cause is a theme setting or CSS line `outline: none`.

## 3. Zoom (3 min) · WCAG 1.4.4, 1.4.10

1. Desktop browser, press **Ctrl/Cmd +** until it says 200%. Everything should still be readable and usable; nothing cut off or overlapping.
2. Keep going to 400%. The page should become a single column and only scroll up and down. (The scanner's 320px reflow check covers most of this automatically.)

## 4. Screen reader spot check (5 to 10 min) · WCAG 1.1.1, 1.3.1, 2.4.6, 4.1.2

This is a spot check, not a full test. It catches the worst problems.

- **Mac:** Cmd+F5 turns VoiceOver on and off. Ctrl+Option+U opens the rotor; use left/right arrows to list headings, links and form fields.
- **iPhone:** Settings > Accessibility > VoiceOver. Swipe right to move, double-tap to activate. Ask Siri "turn off VoiceOver" to stop.
- **Windows:** NVDA is free (nvaccess.org). Insert+F7 lists elements; H jumps between headings.

Check:

- The headings list reads like an outline of the page (one main title, sections under it). Bold text that looks like a heading but isn't one won't appear.
- Images that matter are described sensibly; decorative ones are skipped. "image123.jpg" or "logo" for every image is a problem.
- Every link and button says where it goes or what it does. Five links all called "Learn more" are a problem.
- In the form, each field is read with its label. Submit it empty: the errors should be read out.

## 5. Less motion (1 min) · WCAG 2.2.2, 2.3.3

Turn on reduce motion (Mac: System Settings > Accessibility > Display > Reduce motion; iPhone: Accessibility > Motion; Windows: Settings > Accessibility > Visual effects > Animation effects off). Reload. Auto-playing carousels, parallax and big animations should stop or tone down.

Then turn reduce motion **off** again and look for anything that moves, scrolls or blinks on its own for more than 5 seconds: tickers, marquees, looping GSAP or CSS animations, background video, animated particles. Each one needs a visible way to pause or stop it on the page (WCAG 2.2.2, level A). Respecting the device's reduce-motion setting is good but doesn't count on its own, because most people who get motion-sick never turn that setting on. **The scanner can't see this**: axe only flags the old `<marquee>` and `<blink>` tags, so a clean scan says nothing about JavaScript animation. A warning popup ("this page contains motion") doesn't fix it either; the pause control does.

## 6. Video and audio (2 min) · WCAG 1.2.2, 1.2.5

- Videos with speech need accurate captions (not just auto-generated and unchecked).
- Auto-playing video with sound is a problem. Muted autoplay is fine if it can be paused.

## 7. The form, the hard way (2 min) · WCAG 3.3.1, 3.3.2, 3.3.3

- Every field has a visible label that stays when you type (placeholder text that disappears isn't a label).
- Required fields are marked in text, not only with color or an asterisk nobody explains.
- Submit with a mistake: the error says which field and how to fix it, and you don't lose what you typed.
- CAPTCHA: a puzzle or image CAPTCHA blocks many people. Invisible checks (Cloudflare Turnstile, reCAPTCHA v3) are better; note if a fallback challenge can appear.

## 8. Contrast the scanner couldn't measure · WCAG 1.4.3, 1.4.11

For items listed under "Needs a person to check": use any contrast checker (for example WebAIM's) with the text color and the darkest/lightest part of the background behind it. Normal text needs 4.5:1. Large text (about 24px, or 19px bold) and icons/borders of controls need 3:1.
