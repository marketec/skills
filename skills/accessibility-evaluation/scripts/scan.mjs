#!/usr/bin/env node
// Automated accessibility scan of any public URL, whatever built the site (Next.js, WordPress,
// Elementor, Framer, Webflow, Squarespace, hand-written HTML). axe-core checks every page at each
// width against WCAG 2.0, 2.1 and 2.2 levels A and AA, and a 320px pass checks reflow (WCAG 1.4.10).
//
// Writes results.json (everything) and summary.md (readable) to --out.
// Exit code: 0 = no violations found, 1 = violations found, 2 = the scan itself failed.
//
// Usage:
//   node scan.mjs --url https://example.com [--url https://example.com/contact]
//   node scan.mjs --sitemap https://example.com/sitemap.xml --max 15
//   options: --out ./a11y-results  --widths 390,1280  --click "#accept-cookies"  --wait 1500
//
// MIT License. Part of the accessibility-evaluation skill.

import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const REFLOW_WIDTH = 320;

function parseArgs(argv) {
  const opts = { urls: [], sitemap: null, max: 10, out: "./a11y-results", widths: [390, 1280], click: null, wait: 1000 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === "--url") opts.urls.push(next());
    else if (a === "--sitemap") opts.sitemap = next();
    else if (a === "--max") opts.max = Number(next());
    else if (a === "--out") opts.out = next();
    else if (a === "--widths") opts.widths = next().split(",").map((w) => Number(w.trim()));
    else if (a === "--click") opts.click = next();
    else if (a === "--wait") opts.wait = Number(next());
    else if (a === "--help" || a === "-h") {
      console.log("node scan.mjs --url <url> [--url <url>] [--sitemap <url>] [--max 10] [--out dir] [--widths 390,1280] [--click selector] [--wait ms]");
      process.exit(0);
    } else throw new Error(`Unknown option: ${a}`);
  }
  if (!opts.urls.length && !opts.sitemap) throw new Error("Give at least one --url or a --sitemap");
  if (opts.widths.some((w) => !Number.isFinite(w) || w < 200)) throw new Error("--widths must be numbers like 390,1280");
  for (const u of opts.urls) new URL(u); // throws on a bad URL
  return opts;
}

async function urlsFromSitemap(sitemapUrl, max, depth = 0) {
  const res = await fetch(sitemapUrl);
  if (!res.ok) throw new Error(`Sitemap ${sitemapUrl} answered ${res.status}`);
  const xml = await res.text();
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
  // A sitemap index points at more sitemaps (WordPress/Yoast does this). Follow one level.
  if (/<sitemapindex/i.test(xml) && depth === 0) {
    const pages = [];
    for (const child of locs) {
      if (pages.length >= max) break;
      pages.push(...(await urlsFromSitemap(child, max - pages.length, 1)));
    }
    return pages.slice(0, max);
  }
  const origin = new URL(sitemapUrl).origin;
  return locs.filter((u) => new URL(u).origin === origin).slice(0, max);
}

/** wcag143 -> "1.4.3" */
function successCriteria(tags) {
  return tags.map((t) => t.match(/^wcag(\d)(\d)(\d+)$/)).filter(Boolean).map((m) => `${m[1]}.${m[2]}.${m[3]}`);
}

/** For color-contrast: "#aaaaaa on #ffffff is 2.32:1, needs 4.5:1". */
function contrastDetail(node) {
  const d = [...(node.any ?? []), ...(node.all ?? [])].find((c) => c.data && c.data.contrastRatio)?.data;
  return d ? `${d.fgColor} on ${d.bgColor} is ${d.contrastRatio}:1, needs ${d.expectedContrastRatio}` : undefined;
}

function levelOf(tags) {
  if (tags.some((t) => /^wcag2\d?aa$/.test(t))) return "AA";
  if (tags.some((t) => /^wcag2\d?a$/.test(t))) return "A";
  return "";
}

async function preparePage(page, url, opts) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  if (opts.click) await page.locator(opts.click).first().click({ timeout: 3_000 }).catch(() => {});
  await page.waitForTimeout(opts.wait);
}

async function scanOne(browser, url, width, opts) {
  const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  try {
    await preparePage(page, url, opts);
    const r = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    return {
      url,
      width,
      title: await page.title(),
      axeVersion: r.testEngine?.version ?? "unknown",
      passes: r.passes.length,
      violations: r.violations.map((v) => ({
        rule: v.id,
        impact: v.impact ?? "unknown",
        help: v.help,
        helpUrl: v.helpUrl.replace(/\?application=.*$/, ""),
        criteria: successCriteria(v.tags),
        level: levelOf(v.tags),
        count: v.nodes.length,
        targets: v.nodes.map((n) => n.target.join(" ")),
        examples: v.nodes.slice(0, 3).map((n) => ({ target: n.target.join(" "), html: n.html.slice(0, 200), detail: contrastDetail(n) })),
      })),
      needsReview: r.incomplete.map((i) => ({ rule: i.id, help: i.help, criteria: successCriteria(i.tags), count: i.nodes.length })),
    };
  } catch (err) {
    return { url, width, error: cleanError(err) };
  } finally {
    await context.close();
  }
}

async function reflowOne(browser, url, opts) {
  const context = await browser.newContext({ viewport: { width: REFLOW_WIDTH, height: 640 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  try {
    await preparePage(page, url, opts);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    return { url, scrollWidth, pass: scrollWidth <= REFLOW_WIDTH + 1 };
  } catch (err) {
    return { url, error: cleanError(err) };
  } finally {
    await context.close();
  }
}

/** First line of the error, without terminal color codes. */
function cleanError(err) {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0];
}

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3, unknown: 4 };

function summarize(report) {
  const { scans, reflow } = report;
  const ok = scans.filter((s) => !s.error);
  const totalViolations = ok.reduce((n, s) => n + s.violations.length, 0);
  const reflowFails = reflow.filter((r) => !r.error && !r.pass);

  // Group the same rule across pages and widths, so a site-wide header problem shows up once.
  const byRule = new Map();
  for (const s of ok) {
    for (const v of s.violations) {
      const g = byRule.get(v.rule) ?? { ...v, where: [], elements: new Set() };
      g.where.push(`${s.url} @ ${s.width}px`);
      // The same element seen at two widths is one problem, not two.
      for (const t of v.targets) g.elements.add(`${s.url} ${t}`);
      byRule.set(v.rule, g);
    }
  }
  const groups = [...byRule.values()].sort((a, b) => IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact]);

  const review = new Map();
  for (const s of ok) for (const i of s.needsReview) review.set(i.rule, i);

  const L = [];
  L.push("# Automated accessibility scan");
  L.push("");
  L.push(`**Date:** ${report.date}  `);
  L.push(`**Standard checked:** WCAG 2.2 (includes 2.0 and 2.1), levels A and AA  `);
  L.push(`**Tool:** axe-core ${report.axeVersion} in Chromium (Playwright), reduced motion on  `);
  L.push(`**Pages:** ${report.urls.length} · **Widths:** ${report.widths.join("px, ")}px, plus a ${REFLOW_WIDTH}px reflow check`);
  L.push("");
  L.push("## Result");
  L.push("");
  L.push(`- Rules failed: **${groups.length}** (${totalViolations} failures counted across all pages and widths)`);
  L.push(`- Reflow at ${REFLOW_WIDTH}px (WCAG 1.4.10): ${reflowFails.length ? `**${reflowFails.length} page(s) scroll sideways**` : "no sideways scrolling"}`);
  const errs = [...scans, ...reflow].filter((s) => s.error);
  if (errs.length) L.push(`- Could not scan: ${errs.length} (see the end)`);
  L.push("");
  L.push("> An automated scan finds roughly a third to a half of real accessibility problems. A clean result means nothing obvious is broken. It does not mean the site conforms to WCAG. Keyboard, screen-reader and human testing are still needed.");
  L.push("");
  L.push("## Per page");
  L.push("");
  L.push(`| Page | ${report.widths.map((w) => `${w}px`).join(" | ")} | ${REFLOW_WIDTH}px reflow |`);
  L.push(`|---|${report.widths.map(() => "---").join("|")}|---|`);
  for (const url of report.urls) {
    const cells = report.widths.map((w) => {
      const s = scans.find((x) => x.url === url && x.width === w);
      if (!s || s.error) return "error";
      return s.violations.length ? `${s.violations.length} rule(s) failed` : "0";
    });
    const rf = reflow.find((r) => r.url === url);
    const rcell = !rf ? "n/a" : rf.error ? "error" : rf.pass ? "pass" : `fail (${rf.scrollWidth}px wide)`;
    L.push(`| ${url} | ${cells.join(" | ")} | ${rcell} |`);
  }
  L.push("");
  if (groups.length) {
    L.push("## Problems found (worst first)");
    L.push("");
    for (const g of groups) {
      L.push(`### ${g.help}`);
      L.push("");
      L.push(`- **Rule:** \`${g.rule}\` · **Impact:** ${g.impact} · **WCAG:** ${g.criteria.join(", ") || "n/a"} ${g.level ? `(level ${g.level})` : ""}`);
      L.push(`- **Elements affected:** ${g.elements.size} · **Where:** ${[...new Set(g.where)].slice(0, 6).join("; ")}${g.where.length > 6 ? " …" : ""}`);
      for (const e of g.examples) L.push(`- Example: \`${e.target}\`${e.detail ? ` (${e.detail})` : ""}`);
      L.push(`- How to fix: ${g.helpUrl}`);
      L.push("");
    }
  }
  if (review.size) {
    L.push("## Needs a person to check");
    L.push("");
    L.push("axe could not decide these on its own (often text over images, gradients or shadows). Check them by eye.");
    L.push("");
    for (const i of review.values()) L.push(`- \`${i.rule}\`: ${i.help}${i.criteria.length ? ` (WCAG ${i.criteria.join(", ")})` : ""}`);
    L.push("");
  }
  if (errs.length) {
    L.push("## Could not scan");
    L.push("");
    for (const e of errs) L.push(`- ${e.url}${e.width ? ` @ ${e.width}px` : ""}: ${e.error}`);
    L.push("");
  }
  return { markdown: L.join("\n"), totalViolations, reflowFails: reflowFails.length, errors: errs.length };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let urls = [...opts.urls];
  if (opts.sitemap) urls.push(...(await urlsFromSitemap(opts.sitemap, opts.max)));
  urls = [...new Set(urls)].slice(0, Math.max(opts.max, opts.urls.length));

  const browser = await chromium.launch();
  const scans = [];
  const reflow = [];
  try {
    for (const url of urls) {
      for (const width of opts.widths) {
        process.stderr.write(`scanning ${url} @ ${width}px\n`);
        scans.push(await scanOne(browser, url, width, opts));
      }
      reflow.push(await reflowOne(browser, url, opts));
    }
  } finally {
    await browser.close();
  }

  const report = {
    date: new Date().toISOString().slice(0, 10),
    standard: "WCAG 2.2 A + AA (tags: " + WCAG_TAGS.join(", ") + ")",
    axeVersion: scans.find((s) => s.axeVersion)?.axeVersion ?? "unknown",
    urls,
    widths: opts.widths,
    scans,
    reflow,
  };
  const s = summarize(report);
  const out = resolve(opts.out);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "results.json"), JSON.stringify(report, null, 2));
  writeFileSync(join(out, "summary.md"), s.markdown);
  console.log(`\nWrote ${join(out, "summary.md")} and results.json`);
  console.log(`Rules failed: ${new Set(scans.flatMap((x) => (x.violations ?? []).map((v) => v.rule))).size} · reflow failures: ${s.reflowFails} · scan errors: ${s.errors}`);
  if (s.errors && s.errors === scans.length + reflow.length) process.exit(2);
  process.exit(s.totalViolations || s.reflowFails ? 1 : 0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
});
