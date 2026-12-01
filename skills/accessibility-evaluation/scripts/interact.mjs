#!/usr/bin/env node
// Scripted interaction checks: the part of the "hands-on" list a browser robot can actually do.
// axe (scan.mjs) reads the page; this script uses it: it presses Tab, measures focus styles,
// zooms, watches for motion, inspects media, submits forms empty (network writes blocked) and
// prints what a screen reader would announce. Each check reports pass, problem or review, with
// evidence. Things only a person can judge stay marked as needing a person.
//
// Usage: node interact.mjs --url https://example.com [--url ...] [--out ./interact-results]
//        [--width 1280] [--tabs 150] [--click "#accept-cookies"]
// Exit code: 0 = no problems, 1 = problems found, 2 = the run failed.
//
// MIT License. Part of the accessibility-evaluation skill.

import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

function parseArgs(argv) {
  const o = { urls: [], out: "./interact-results", width: 1280, tabs: 150, click: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = argv[++i];
    if (v === undefined) throw new Error(`${a} needs a value`);
    if (a === "--url") o.urls.push(v);
    else if (a === "--out") o.out = v;
    else if (a === "--width") o.width = Number(v);
    else if (a === "--tabs") o.tabs = Number(v);
    else if (a === "--click") o.click = v;
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!o.urls.length) throw new Error("Give at least one --url");
  return o;
}

const clean = (err) => (err instanceof Error ? err.message : String(err)).replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0];

async function open(browser, url, opts, ctxOpts = {}) {
  const context = await browser.newContext({ viewport: { width: opts.width, height: 900 }, reducedMotion: "reduce", ...ctxOpts });
  const page = await context.newPage();
  // Never let a check send data: block every request that isn't a plain read.
  await page.route("**/*", (route) => (["GET", "HEAD", "OPTIONS"].includes(route.request().method()) ? route.continue() : route.abort()));
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  if (opts.click) await page.locator(opts.click).first().click({ timeout: 3_000 }).catch(() => {});
  await page.waitForTimeout(800);
  return { context, page };
}

// Short readable description of an element, built in the page.
const DESCRIBE = `(el) => {
  if (!el || el === document.body) return null;
  const label = el.labels && el.labels[0] ? el.labels[0].innerText : "";
  const name = (el.getAttribute("aria-label") || label || el.innerText || el.value || el.getAttribute("title") || el.getAttribute("alt") || "").trim().replace(/\\s+/g, " ").slice(0, 50);
  const role = el.getAttribute("role") || el.tagName.toLowerCase();
  const id = el.id ? "#" + el.id : "";
  return role + id + (name ? ' "' + name + '"' : "");
}`;

// How an element looks, for comparing focused vs. not focused. Covers rings drawn on the element, its ::before /
// ::after, or its parent (:focus-within), and custom checkboxes/radios whose real input is hidden and whose
// label draws the ring.
const LOOK = `(el) => {
  const props = (s) => [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.borderWidth, s.backgroundColor, s.color, s.textDecorationLine].join("|");
  const r = el.getBoundingClientRect();
  const hidden = parseFloat(getComputedStyle(el).opacity) < 0.1 || r.width <= 1 || r.height <= 1;
  const els = [el, el.parentElement];
  if (hidden) {
    // The ring is usually on a sibling (input + span) or on the label around it.
    if (el.parentElement) els.push(...[...el.parentElement.children].slice(0, 6));
    if (el.labels && el.labels[0]) els.push(el.labels[0], ...[...el.labels[0].children].slice(0, 6));
  }
  const parts = [...new Set(els.filter(Boolean))].map((x) => props(getComputedStyle(x)));
  parts.push(props(getComputedStyle(el, "::before")), props(getComputedStyle(el, "::after")));
  return parts.join("#");
}`;

// ---------- 1 + 2. Keyboard reach, traps, and visible focus ----------
async function keyboard(browser, url, opts) {
  const { context, page } = await open(browser, url, opts);
  try {
    const interactive = await page.evaluate(() => {
      const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"]), [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [contenteditable=true]';
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !el.closest("[inert],[aria-hidden=true]") && !el.disabled;
      };
      const all = [...document.querySelectorAll(sel)].filter(visible);
      all.forEach((el, i) => el.setAttribute("data-a11y-k", String(i)));
      return all.length;
    });
    const order = [];
    const reached = new Set();
    const noVisibleFocus = [];
    let trap = null;
    let cycle = null;
    // Start from the top of the document without clicking anything (a click could follow a link).
    await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
    for (let i = 0; i < opts.tabs; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(`(() => {
        const describe = ${DESCRIBE};
        const look = ${LOOK};
        const el = document.activeElement;
        if (!el || el === document.body || el === document.documentElement) return null;
        const focused = look(el);
        const rect = el.getBoundingClientRect();
        return { key: el.getAttribute("data-a11y-k"), desc: describe(el), focused, inView: rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth };
      })()`);
      if (!info) {
        if (order.length) break; // focus left the page: a full lap is done
        continue;
      }
      if (order.length && order[0].desc === info.desc && order[0].key === info.key) break; // wrapped around
      // Focus came back to an earlier stop that isn't the first: it's cycling inside part of the page,
      // usually a modal dialog. That's correct only if Esc (or a close button) lets you out.
      const seenAt = order.findIndex((o) => o.desc === info.desc && o.key === info.key);
      if (seenAt > 0) {
        const loop = [...new Set(order.slice(seenAt).map((o) => o.desc))];
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
        await page.keyboard.press("Tab");
        const after = await page.evaluate(`(() => { const describe = ${DESCRIBE}; return describe(document.activeElement); })()`);
        cycle = { loop, escapes: !loop.includes(after), afterEsc: after };
        break;
      }
      // Same element three times in a row means Tab isn't moving.
      if (order.length >= 2 && order.at(-1).desc === info.desc && order.at(-2).desc === info.desc) {
        trap = info.desc;
        break;
      }
      order.push(info);
      if (info.key) reached.add(info.key);
      // Visible focus: compare the element's look focused vs. not focused.
      const unfocused = await page.evaluate(`(() => {
        const look = ${LOOK};
        const el = document.activeElement;
        el.blur();
        const v = look(el);
        el.focus({ focusVisible: true });
        return v;
      })()`);
      if (unfocused === info.focused && noVisibleFocus.length < 15) noVisibleFocus.push(info.desc);
    }
    const unreached = await page.evaluate(
      `(() => { const describe = ${DESCRIBE}; const r = new Set(${JSON.stringify([...reached])});
        return [...document.querySelectorAll("[data-a11y-k]")].filter((el) => !r.has(el.getAttribute("data-a11y-k"))).slice(0, 15).map(describe); })()`,
    );
    const lapDone = order.length < opts.tabs || !!cycle;
    return {
      keyboard: {
        status: trap || (cycle && !cycle.escapes) ? "problem" : cycle || (unreached.length && lapDone) ? "review" : "pass",
        cycle,
        interactive,
        reached: reached.size,
        trap,
        unreached: lapDone ? unreached : [],
        note: lapDone ? null : `Stopped after ${opts.tabs} Tab presses before a full lap; raise --tabs to check the whole page.`,
        order: order.slice(0, 40).map((o) => o.desc),
        offscreen: order.filter((o) => !o.inView).slice(0, 10).map((o) => o.desc),
      },
      focus: { status: noVisibleFocus.length ? "problem" : order.length ? "pass" : "review", checked: order.length, noVisibleFocus },
    };
  } finally {
    await context.close();
  }
}

// ---------- 3. Zoom: 200% and 400% reflow, text spacing ----------
async function zoom(browser, url, opts) {
  const results = {};
  // Zooming a 1280px laptop window to 200% / 400% leaves 640px / 320px of layout, whatever --width is.
  for (const [label, width] of [["200%", 640], ["400%", 320]]) {
    const { context, page } = await open(browser, url, { ...opts, width });
    try {
      results[label] = { width, scrollWidth: await page.evaluate(() => document.documentElement.scrollWidth) };
      results[label].pass = results[label].scrollWidth <= width + 1;
    } finally {
      await context.close();
    }
  }
  // WCAG 1.4.12: text must survive bigger line, letter, word and paragraph spacing without being cut off.
  const { context, page } = await open(browser, url, opts);
  let clipped = [];
  try {
    clipped = await page.evaluate(`(() => {
      const describe = ${DESCRIBE};
      const st = document.createElement("style");
      st.textContent = "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }";
      document.head.appendChild(st);
      const out = [];
      for (const el of document.querySelectorAll("body *")) {
        const s = getComputedStyle(el);
        if (!el.innerText || !el.innerText.trim() || el.children.length > 3) continue;
        const hides = (v) => v === "hidden" || v === "clip";
        if ((hides(s.overflowY) && el.scrollHeight > el.clientHeight + 2) || (hides(s.overflowX) && el.scrollWidth > el.clientWidth + 2)) out.push(describe(el));
        if (out.length >= 10) break;
      }
      return out;
    })()`);
  } finally {
    await context.close();
  }
  const reflowOk = results["200%"].pass && results["400%"].pass;
  return { status: !reflowOk ? "problem" : clipped.length ? "review" : "pass", reflow: results, textSpacingClipped: clipped };
}

// ---------- 4. Moving content (motion NOT reduced, like most visitors) ----------
async function motion(browser, url, opts) {
  const { context, page } = await open(browser, url, opts, { reducedMotion: "no-preference" });
  try {
    // Skips the inside of SVGs (pixel art and icon sets can be thousands of shapes) and anything not drawn,
    // so the cap is spent on real content and a marquee late in a big page still gets measured.
    const snap = `(() => { const m = {}; let n = 0, id = 0;
      for (const el of document.querySelectorAll("body *")) {
        if (el.ownerSVGElement) continue;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (++n > 6000) break;
        const s = getComputedStyle(el); el.dataset.a11yM = el.dataset.a11yM || String(++id);
        m[el.dataset.a11yM] = [Math.round(r.x), Math.round(r.y), s.transform, s.opacity].join("|"); }
      return m; })()`;
    await page.waitForTimeout(5_500); // WCAG 2.2.2 is about motion lasting more than 5 seconds
    const a = await page.evaluate(snap);
    await page.waitForTimeout(1_200);
    const b = await page.evaluate(snap);
    const moving = Object.keys(b).filter((k) => a[k] && a[k] !== b[k]);
    // Keep the outermost moving elements only, so one marquee isn't 40 findings.
    const described = await page.evaluate(
      `(() => { const describe = ${DESCRIBE}; const ids = new Set(${JSON.stringify(moving)});
        const els = [...document.querySelectorAll("[data-a11y-m]")].filter((e) => ids.has(e.dataset.a11yM));
        return els.filter((e) => !els.some((o) => o !== e && o.contains(e))).slice(0, 10).map(describe); })()`,
    );
    const infiniteCss = await page.evaluate(() =>
      document.getAnimations().filter((an) => an.effect?.getTiming?.().iterations === Infinity && an.playState === "running").length,
    );
    // Only controls a visitor can see, and not a video player's own Stop/Pause (they don't stop a marquee).
    // An "Accessibility" settings button may hold a motion switch: listed so a person checks inside it.
    const pauseControls = await page.evaluate(() => {
      const seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest("[aria-hidden=true],[inert]");
      // A player's own controls sit in a small box with the video; stop climbing once the box holds lots of controls.
      const nearMedia = (el) => {
        for (let p = el.parentElement, i = 0; p && i < 4; p = p.parentElement, i++) {
          if (p.querySelectorAll("button, [role=button], a[href], input").length > 12) return false;
          if (p.querySelector("video, audio")) return true;
        }
        return false;
      };
      return [...document.querySelectorAll("button, [role=button], [role=switch], input[type=checkbox]")]
        .filter((el) => seen(el) && !nearMedia(el))
        .map((el) => `${el.getAttribute("aria-label") ?? ""} ${el.innerText ?? ""} ${el.getAttribute("title") ?? ""}`.trim().replace(/\s+/g, " "))
        .filter((t) => /pause|stop|motion|animation|accessib/i.test(t))
        .slice(0, 5);
    });
    const pauseControl = pauseControls.length > 0;
    const moves = described.length > 0 || infiniteCss > 0;
    return {
      status: moves && !pauseControl ? "problem" : moves ? "review" : "pass",
      movingAfter5s: described,
      infiniteCssAnimations: infiniteCss,
      pauseControlFound: pauseControl,
      pauseControls,
      note: moves && pauseControl ? "Possible controls found. Open each one (an Accessibility settings button may only change fonts) and check it stops everything listed." : null,
    };
  } finally {
    await context.close();
  }
}

// ---------- 5. Video and audio ----------
async function media(browser, url, opts) {
  const { context, page } = await open(browser, url, opts);
  try {
    const items = await page.evaluate(() => {
      const all = [...document.querySelectorAll("video, audio")].map((m) => ({
        type: m.tagName.toLowerCase(),
        label: m.getAttribute("aria-label") || m.getAttribute("title") || m.currentSrc || m.getAttribute("src") || "",
        autoplay: m.autoplay,
        muted: m.muted,
        captions: [...m.querySelectorAll("track")].some((t) => ["captions", "subtitles"].includes(t.kind)),
      }));
      // The same video in a phone and a desktop layout counts once.
      return all.filter((m, i) => all.findIndex((o) => o.type === m.type && o.label === m.label && o.captions === m.captions) === i);
    });
    const bad = items.filter((m) => (m.type === "video" && !m.captions) || (m.autoplay && !m.muted));
    return { status: !items.length ? "n/a" : bad.length ? "review" : "pass", items, note: bad.length ? "No caption track found. Captions burned into the picture don't show up here; check by watching." : null };
  } finally {
    await context.close();
  }
}

// ---------- 6. Forms: empty submit, with all network writes blocked ----------
async function forms(browser, url, opts) {
  const { context, page } = await open(browser, url, opts);
  try {
    const count = await page.locator("form").count();
    if (!count) return { status: "n/a", forms: [] };
    const out = [];
    for (let i = 0; i < Math.min(count, 5); i++) {
      const form = page.locator("form").nth(i);
      if (!(await form.isVisible().catch(() => false))) continue;
      const submit = form.locator('button[type=submit], input[type=submit], button:not([type])').first();
      if (!(await submit.count())) continue;
      const before = await page.evaluate(() => document.body.innerText.length);
      await submit.click({ timeout: 3_000 }).catch(() => {});
      await page.waitForTimeout(700);
      const r = await form.evaluate((f) => {
        const shown = (el) => { const r = el.getBoundingClientRect(); return el.offsetParent && r.width > 2 && r.height > 2 && r.right > 0 && r.left < innerWidth && el.tabIndex !== -1 && !el.closest("[aria-hidden=true],[inert]"); };
        const fields = [...f.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea")].filter(shown);
        const unlabeled = fields.filter((el) => !(el.labels?.length || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby"))).length;
        const placeholderOnly = fields.filter((el) => !el.labels?.length && el.getAttribute("placeholder") && !el.getAttribute("aria-labelledby")).length;
        const invalid = fields.filter((el) => el.getAttribute("aria-invalid") === "true" || el.matches(":invalid"));
        const described = invalid.filter((el) => el.getAttribute("aria-describedby") || el.getAttribute("aria-errormessage")).length;
        const alerts = [...document.querySelectorAll('[role=alert], [aria-live]:not([aria-live="off"]), [role=status]')].filter((a) => a.innerText.trim()).length;
        const active = document.activeElement;
        return { name: f.getAttribute("aria-label") || f.id || f.getAttribute("name") || "form", fields: fields.length, unlabeled, placeholderOnly, invalid: invalid.length, described, alerts, focusOnInvalid: invalid.includes(active), browserBubbles: invalid.length > 0 && !described && !alerts };
      });
      r.pageChanged = (await page.evaluate(() => document.body.innerText.length)) !== before;
      out.push(r);
    }
    const problem = out.some((f) => f.unlabeled > 0);
    return { status: !out.length ? "n/a" : problem ? "problem" : "review", forms: out, note: "Error wording, and whether a screen reader reads it out, still needs a person." };
  } finally {
    await context.close();
  }
}

// ---------- 7. Screen-reader preview (never a pass on its own) ----------
async function screenReader(browser, url, opts) {
  const { context, page } = await open(browser, url, opts);
  try {
    const tree = await page.locator("body").ariaSnapshot({ timeout: 10_000 }).catch(() => "");
    const lines = tree.split("\n");
    const headings = lines.filter((l) => /- heading /.test(l)).map((l) => l.trim().replace(/^- /, "")).slice(0, 30);
    const landmarks = [...new Set(lines.map((l) => l.trim().match(/^- (banner|main|navigation|contentinfo|complementary|region|search|form)\b/)?.[1]).filter(Boolean))];
    const linkNames = lines.map((l) => l.trim().match(/^- link "([^"]*)"/)?.[1]).filter((n) => n !== undefined);
    const vague = [...new Set(linkNames.filter((n) => /^(click here|here|read more|learn more|more|link|details)$/i.test(n.trim())))];
    const images = await page.evaluate(() =>
      [...document.images].filter((i) => i.offsetParent && i.getAttribute("alt") !== "" && !i.closest("[aria-hidden=true]")).slice(0, 15).map((i) => i.getAttribute("alt") ?? "(no alt)"),
    );
    const h1 = headings.filter((h) => /\[level=1\]/.test(h)).length;
    return { status: "review", headings, landmarks, vagueLinks: vague, imageAlts: images, h1Count: h1, note: "A preview of what a screen reader announces. Whether it makes sense, and whether alt text describes the images well, needs a person." };
  } finally {
    await context.close();
  }
}

// ---------- report ----------
const NAMES = {
  keyboard: "Keyboard only (scripted Tab walk)",
  focus: "Visible focus (scripted style comparison)",
  zoom: "Zoom 200% / 400% and text spacing (scripted)",
  motion: "Moving content over 5 seconds (scripted, motion not reduced)",
  media: "Video and audio (scripted)",
  forms: "Form labels and errors (scripted empty submit)",
  screenReader: "Screen-reader preview (accessibility tree)",
};

function markdown(report) {
  const L = ["# Scripted interaction checks", "", `**Date:** ${report.date} · **Width:** ${report.width}px · **Pages:** ${report.urls.length}`, ""];
  L.push("> These checks drive a real browser the way a keyboard or zoom user would. They catch more than axe, but they still can't judge meaning: whether focus order makes sense, whether alt text is good, whether a screen reader experience is usable. Anything marked **review** needs a person.", "");
  for (const p of report.pages) {
    L.push(`## ${p.url}`, "");
    if (p.error) {
      L.push(`Could not run: ${p.error}`, "");
      continue;
    }
    for (const [k, name] of Object.entries(NAMES)) {
      const c = p[k];
      if (!c) continue;
      L.push(`### ${name}: **${c.status}**`, "");
      if (k === "keyboard") {
        L.push(`- Reached ${c.reached} of ${c.interactive} visible interactive elements with Tab.`);
        if (c.trap) L.push(`- **Keyboard trap:** focus stuck on ${c.trap}.`);
        if (c.cycle) L.push(c.cycle.escapes ? `- Focus cycles inside ${c.cycle.loop.join(", ")} (usually an open dialog). Esc let focus out, which is correct. Check the dialog should be open and that focus moved into it when it appeared.` : `- **Focus is stuck cycling** inside ${c.cycle.loop.join(", ")}, and Esc didn't let it out (keyboard trap, WCAG 2.1.2).`);
        if (c.unreached.length) L.push(`- Not reached by Tab (may be fine if they're inside closed menus or covered): ${c.unreached.join("; ")}`);
        if (c.offscreen.length) L.push(`- Focused while off screen (a visitor can't see where they are): ${c.offscreen.join("; ")}`);
        if (c.note) L.push(`- ${c.note}`);
        L.push(`- First stops in Tab order: ${c.order.slice(0, 15).join(" → ")}`);
      }
      if (k === "focus") {
        L.push(`- Checked ${c.checked} focus stops.`);
        if (c.noVisibleFocus.length) L.push(`- **No visible change when focused:** ${c.noVisibleFocus.join("; ")}`);
      }
      if (k === "zoom") {
        for (const [z, r] of Object.entries(c.reflow)) L.push(`- ${z} (${r.width}px wide): ${r.pass ? "no sideways scrolling" : `**scrolls sideways** (${r.scrollWidth}px)`}`);
        L.push(`- Text spacing: ${c.textSpacingClipped.length ? `possibly cut off: ${c.textSpacingClipped.join("; ")}` : "no clipped text found"}`);
      }
      if (k === "motion") {
        L.push(`- Still moving after 5 seconds: ${c.movingAfter5s.length ? c.movingAfter5s.join("; ") : "nothing"}`);
        L.push(`- Endless CSS animations running: ${c.infiniteCssAnimations}`);
        L.push(`- Pause or motion controls on the page: ${c.pauseControls.length ? c.pauseControls.map((n) => `"${n}"`).join(", ") : "none found"}`);
        if (c.note) L.push(`- ${c.note}`);
      }
      if (k === "media") {
        if (!c.items.length) L.push("- No video or audio on this page.");
        for (const m of c.items) L.push(`- ${m.type} "${m.label}": captions track ${m.captions ? "yes" : "**no**"}, autoplay ${m.autoplay ? (m.muted ? "muted" : "**with sound**") : "no"}`);
        if (c.note) L.push(`- ${c.note}`);
      }
      if (k === "forms") {
        if (!c.forms.length) L.push("- No forms on this page.");
        for (const f of c.forms) L.push(`- ${f.name}: ${f.fields} fields, ${f.unlabeled} without a label${f.placeholderOnly ? ` (${f.placeholderOnly} placeholder-only)` : ""}; empty submit → ${f.invalid} invalid, ${f.described} with a linked error, ${f.alerts} announced message(s), focus ${f.focusOnInvalid ? "moved to the problem" : "did not move to a problem field"}${f.browserBubbles ? " (browser's own error bubbles)" : ""}`);
        if (c.note) L.push(`- ${c.note}`);
      }
      if (k === "screenReader") {
        L.push(`- Landmarks: ${c.landmarks.join(", ") || "**none**"} · Level 1 headings: ${c.h1Count}`);
        L.push(`- Headings outline: ${c.headings.join(" / ") || "**none**"}`);
        if (c.vagueLinks.length) L.push(`- Vague link text: ${c.vagueLinks.join(", ")}`);
        L.push(`- Image descriptions to judge: ${c.imageAlts.map((a) => `"${a}"`).join(", ") || "none"}`);
        L.push(`- ${c.note}`);
      }
      L.push("");
    }
  }
  L.push("## Still needs a person", "", "- Listen with a real screen reader (VoiceOver, NVDA) through the main task.", "- Judge whether the Tab order and headings make sense, and whether alt text describes each image.", "- Read error messages and captions for accuracy.", "");
  return L.join("\n");
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const browser = await chromium.launch();
  const pages = [];
  try {
    for (const url of opts.urls) {
      process.stderr.write(`checking ${url}\n`);
      const p = { url };
      try {
        Object.assign(p, await keyboard(browser, url, opts));
        p.zoom = await zoom(browser, url, opts);
        p.motion = await motion(browser, url, opts);
        p.media = await media(browser, url, opts);
        p.forms = await forms(browser, url, opts);
        p.screenReader = await screenReader(browser, url, opts);
      } catch (err) {
        p.error = clean(err);
      }
      pages.push(p);
    }
  } finally {
    await browser.close();
  }
  const report = { date: new Date().toISOString().slice(0, 10), width: opts.width, urls: opts.urls, pages };
  const out = resolve(opts.out);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "interact.json"), JSON.stringify(report, null, 2));
  writeFileSync(join(out, "interact.md"), markdown(report));
  const problems = pages.flatMap((p) => Object.keys(NAMES).filter((k) => p[k]?.status === "problem").map((k) => `${p.url}: ${k}`));
  console.log(`\nWrote ${join(out, "interact.md")} and interact.json`);
  console.log(problems.length ? `Problems: ${problems.join(", ")}` : "No problems found by the scripted checks (items marked review still need a person).");
  process.exit(pages.every((p) => p.error) ? 2 : problems.length ? 1 : 0);
}

main().catch((err) => {
  console.error(clean(err));
  process.exit(2);
});
