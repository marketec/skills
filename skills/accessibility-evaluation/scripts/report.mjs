#!/usr/bin/env node
// Builds a shareable, self-contained HTML report from the scan (results.json) and Claude's
// evaluation (evaluation.json). One file, no scripts, no external requests: open it, email it,
// print it to PDF, or host it. The report itself is built to pass the same axe scan.
//
// It is an evaluation, never a quote: the report has no pricing, rates, hours or estimates, and
// refuses to build if the evaluation contains any.
//
// Usage: node report.mjs --scan ./results/results.json --eval ./evaluation.json --out ./report.html
// evaluation.json format: see references/report-data.md
//
// MIT License. Part of the accessibility-evaluation skill.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

function parseArgs(argv) {
  const o = { scan: null, evaluation: null, out: "./accessibility-report.html" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = argv[++i];
    if (v === undefined) throw new Error(`${a} needs a value`);
    if (a === "--scan") o.scan = v;
    else if (a === "--eval") o.evaluation = v;
    else if (a === "--out") o.out = v;
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!o.scan || !o.evaluation) throw new Error("Usage: node report.mjs --scan results.json --eval evaluation.json [--out report.html]");
  return o;
}

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Plain text with **bold**, `code` and blank-line paragraphs. Nothing else is interpreted. */
const prose = (s) =>
  String(s ?? "")
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => `<p>${esc(p.trim()).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`)
    .join("\n");

// ---- color: keep the agency accent readable (white text on it needs 4.5:1) ----
function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "");
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function safeAccent(hex) {
  const L = luminance(hex);
  if (L === null) return { color: "#1f3a8a", note: null };
  const onWhite = 1.05 / (L + 0.05);
  return onWhite >= 4.5
    ? { color: hex.startsWith("#") ? hex : `#${hex}`, note: null }
    : { color: "#1f3a8a", note: `Brand color ${hex} is too light for white text (${onWhite.toFixed(2)}:1), so a dark blue was used.` };
}

/** Pricing belongs to the agency, in its own proposal. Refuse anything that looks like a quote. */
function assertNoPricing(ev) {
  const banned = ["estimate", "quote", "pricing", "price", "prices", "rate", "cost", "costs", "hours", "invoice"];
  const found = [];
  const walk = (v, path) => {
    if (typeof v === "string") {
      if (/[$€£]\s?\d|\d\s?(usd|dollars?)\b|\bper hour\b|\/\s?(hr|hour)\b/i.test(v)) found.push(`${path} mentions money: "${v.slice(0, 60)}"`);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) {
        if (banned.includes(k.toLowerCase())) found.push(`${path}.${k} is a pricing field`);
        walk(x, `${path}.${k}`);
      }
  };
  walk(ev, "evaluation");
  if (found.length) {
    throw new Error(`This report is an evaluation, not a quote. Remove pricing before building it:\n  ${found.join("\n  ")}`);
  }
}

const METHOD = { scan: "Automated scan", scripted: "Scripted", person: "By a person", "not-done": "Not done yet" };

const STATUS = {
  pass: { label: "Pass", cls: "ok" },
  review: { label: "Needs a person", cls: "muted" },
  problem: { label: "Problem found", cls: "bad" },
  "not-tested": { label: "Not tested", cls: "muted" },
  "n/a": { label: "Doesn't apply", cls: "muted" },
};
const PRIORITY = [
  { key: "fix-first", title: "Fix first", blurb: "These stop some people from using the site at all." },
  { key: "fix-next", title: "Fix next", blurb: "Serious, but people can usually work around them." },
  { key: "improve", title: "Worth improving", blurb: "Smaller problems and good practice." },
];

function build(scan, ev) {
  const accent = safeAccent(ev.brandColor);
  const scans = scan.scans.filter((s) => !s.error);
  const rulesFailed = new Set(scans.flatMap((s) => s.violations.map((v) => v.rule)));
  const reflowFails = scan.reflow.filter((r) => !r.error && !r.pass).length;
  const issues = ev.issues ?? [];
  const count = (k) => issues.filter((i) => i.priority === k).length;
  const checks = ev.manualChecks ?? [];

  // Map technical detail from the scan onto each plain-language issue.
  const detailFor = (ruleIds = []) =>
    ruleIds
      .map((id) => {
        const hits = scans.flatMap((s) => s.violations.filter((v) => v.rule === id).map((v) => ({ ...v, url: s.url, width: s.width })));
        if (!hits.length) return "";
        const h = hits[0];
        const pages = [...new Set(hits.map((x) => x.url))];
        const ex = h.examples
          .slice(0, 3)
          .map((e) => `<li><code>${esc(e.target)}</code>${e.detail ? ` (${esc(e.detail)})` : ""}</li>`)
          .join("");
        return `<p><strong>${esc(h.help)}</strong><br>Rule <code>${esc(id)}</code> · WCAG ${esc(h.criteria.join(", ") || "n/a")}${h.level ? ` (level ${esc(h.level)})` : ""} · impact ${esc(h.impact)}</p>
<p>Pages: ${pages.map((u) => esc(u)).join(", ")}</p>${ex ? `<ul>${ex}</ul>` : ""}<p><a href="${esc(h.helpUrl)}">How to fix this rule (Deque)<span class="vh"> for ${esc(id)}</span></a></p>`;
      })
      .join("");

  const issueCard = (i, n) => `
<article class="issue" aria-labelledby="issue-${n}">
  <h4 id="issue-${n}">${esc(i.title)}</h4>
  <dl class="facts">
    ${i.whoAffected ? `<div><dt>Who it affects</dt><dd>${esc(i.whoAffected)}</dd></div>` : ""}
    ${i.where ? `<div><dt>Where</dt><dd>${esc(i.where)}</dd></div>` : ""}
    ${i.wcag ? `<div><dt>WCAG</dt><dd>${esc(i.wcag)}</dd></div>` : ""}
    ${i.effort ? `<div><dt>Effort</dt><dd>${esc(i.effort)}</dd></div>` : ""}
  </dl>
  ${prose(i.explanation)}
  ${i.fix ? `<h5>How to fix it</h5>${prose(i.fix)}` : ""}
  ${i.ruleIds?.length ? `<details><summary>Technical details<span class="vh">: ${esc(i.title)}</span></summary>${detailFor(i.ruleIds)}</details>` : ""}
</article>`;

  let n = 0;
  const issueSections = PRIORITY.map((p) => {
    const list = issues.filter((i) => i.priority === p.key);
    if (!list.length) return "";
    return `<section aria-labelledby="pri-${p.key}"><h3 id="pri-${p.key}">${p.title} <span class="pill">${list.length}</span></h3><p class="lede">${p.blurb}</p>${list.map((i) => issueCard(i, ++n)).join("")}</section>`;
  }).join("");

  const pagesRows = scan.urls
    .map((u) => {
      const cells = scan.widths
        .map((w) => {
          const s = scan.scans.find((x) => x.url === u && x.width === w);
          return `<td>${!s || s.error ? "Couldn't scan" : s.violations.length ? `${s.violations.length} rule${s.violations.length > 1 ? "s" : ""} failed` : "No problems found"}</td>`;
        })
        .join("");
      const r = scan.reflow.find((x) => x.url === u);
      return `<tr><th scope="row" class="url">${esc(u)}</th>${cells}<td>${!r || r.error ? "Couldn't check" : r.pass ? "Pass" : `Fail (${esc(r.scrollWidth)}px wide)`}</td></tr>`;
    })
    .join("");

  const title = `Accessibility evaluation: ${ev.siteName}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<style>
:root{--accent:${accent.color};--ink:#1a1a1a;--soft:#555;--line:#d6d6d6;--bg:#fafaf7;--ok:#156b2f;--bad:#a4161a;--muted:#555}
*{box-sizing:border-box}
html{font-size:100%}
body{margin:0;font:1rem/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg)}
a{color:var(--accent);text-underline-offset:2px}
a:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.skip{position:absolute;left:-999px}.skip:focus{left:1rem;top:1rem;background:#fff;padding:.5rem 1rem;z-index:1}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
header.top{background:var(--accent);color:#fff;padding:2.5rem 1.25rem 2rem}
header.top a{color:#fff}
.wrap{max-width:52rem;margin:0 auto;padding:0 1.25rem}
header.top .wrap{padding:0}
.kicker{text-transform:uppercase;letter-spacing:.08em;font-size:.85rem;margin:0 0 .25rem}
h1{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.2;margin:0 0 .75rem}
.meta{margin:0;font-size:.95rem}
main{padding:1.5rem 0 3rem}
h2{font-size:1.5rem;margin:2.5rem 0 .75rem;padding-top:.5rem;border-top:2px solid var(--line)}
h3{font-size:1.2rem;margin:1.75rem 0 .25rem}
h4{font-size:1.1rem;margin:0 0 .5rem}
h5{font-size:1rem;margin:1rem 0 .25rem}
.lede{color:var(--soft);margin-top:0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:.75rem;margin:1.25rem 0;padding:0;list-style:none}
.cards li{background:#fff;border:1px solid var(--line);border-radius:8px;padding:1rem}
.cards .num{display:block;font-size:2rem;font-weight:700;line-height:1.1}
.callout{background:#fff;border-left:4px solid var(--accent);padding:.75rem 1rem;margin:1.25rem 0}
.issue{background:#fff;border:1px solid var(--line);border-radius:8px;padding:1.25rem;margin:1rem 0}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.5rem 1rem;margin:0 0 .75rem}
.facts dt{font-size:.85rem;color:var(--soft)}
.facts dd{margin:0;font-weight:600}
details{margin-top:1rem;border-top:1px solid var(--line);padding-top:.75rem}
summary{cursor:pointer;font-weight:600;padding:.6rem 0}
code{font:.9em ui-monospace,Menlo,Consolas,monospace;background:#efefea;padding:.05em .3em;border-radius:3px;overflow-wrap:anywhere}
.pill{display:inline-block;min-width:1.6em;text-align:center;background:var(--accent);color:#fff;border-radius:999px;font-size:.85rem;padding:0 .5em;vertical-align:middle}
table{width:100%;border-collapse:collapse;background:#fff;margin:1rem 0;font-size:.95rem}
th,td{border:1px solid var(--line);padding:.5rem .6rem;text-align:left;vertical-align:top;overflow-wrap:anywhere}
@media (min-width:40rem){th,td{overflow-wrap:break-word}.url{overflow-wrap:anywhere}.st,.how{white-space:nowrap}}
thead th{background:#efefea}
.st{font-weight:700}.ok{color:var(--ok)}.bad{color:var(--bad)}.muted{color:var(--muted)}
footer{border-top:1px solid var(--line);padding:1.5rem 0 3rem;color:var(--soft);font-size:.9rem}
@media (max-width:40rem){table.checks thead{display:none}table.checks tr{display:block;border:1px solid var(--line);margin-bottom:.5rem}table.checks td,table.checks th{display:block;border:0}}
@media print{body{background:#fff}header.top{background:#fff;color:#000;border-bottom:3px solid #000}header.top a{color:#000}.skip{display:none}details::details-content{content-visibility:visible;display:block;height:auto}.issue{break-inside:avoid}a{color:#000}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to the report</a>
<header class="top"><div class="wrap">
<p class="kicker">Accessibility evaluation</p>
<h1>${esc(ev.siteName)}</h1>
<p class="meta">${ev.siteUrl ? `<a href="${esc(ev.siteUrl)}">${esc(ev.siteUrl)}</a> · ` : ""}${esc(ev.date || scan.date)}${ev.preparedFor ? ` · Prepared for ${esc(ev.preparedFor)}` : ""}${ev.preparedBy ? ` · By ${esc(ev.preparedBy)}` : ""}</p>
</div></header>
<main id="main"><div class="wrap">

<section aria-labelledby="summary"><h2 id="summary" style="border-top:0;margin-top:0">Summary</h2>
${prose(ev.summary)}
<ul class="cards">
<li><span class="num">${count("fix-first")}</span> to fix first</li>
<li><span class="num">${count("fix-next")}</span> to fix next</li>
<li><span class="num">${count("improve")}</span> worth improving</li>
<li><span class="num">${scan.urls.length}</span> page${scan.urls.length === 1 ? "" : "s"} scanned</li>
</ul>
<p class="callout"><strong>What this is:</strong> an automated scan against WCAG 2.2 levels A and AA (which include 2.1), plus ${checks.filter((c) => c.method === "scripted").length} scripted and ${checks.filter((c) => c.method === "person" && c.status !== "not-tested").length} by-hand checks. It is not a full WCAG audit or a certification. Automated tools find roughly a third to half of real accessibility problems, so a clean scan means nothing obvious is broken, not that the site is fully accessible.</p>
</section>

<section aria-labelledby="checks"><h2 id="checks">What was checked</h2>
<p>Checks are done three ways: an <strong>automated scan</strong> (axe reads every page against the WCAG rules), <strong>scripted</strong> checks (a browser robot uses the site like a keyboard, zoom or motion-sensitive visitor would), and checks <strong>by a person</strong> (things that need human judgment, like whether a screen reader experience makes sense).</p>
<table class="checks"><caption class="vh">Checks and results</caption><thead><tr><th scope="col">Check</th><th scope="col">How</th><th scope="col">Result</th><th scope="col">Notes</th></tr></thead><tbody>
<tr><th scope="row">WCAG rules on every page (axe ${esc(scan.axeVersion)}), phone and laptop widths</th><td class="how">Automated scan</td><td class="st ${rulesFailed.size ? "bad" : "ok"}">${rulesFailed.size ? `${rulesFailed.size} rule${rulesFailed.size > 1 ? "s" : ""} failed` : "No problems found"}</td><td>${esc(scan.widths.join("px and "))}px</td></tr>
<tr><th scope="row">Reflow at 320px (no sideways scrolling)</th><td class="how">Automated scan</td><td class="st ${reflowFails ? "bad" : "ok"}">${reflowFails ? `${reflowFails} page${reflowFails > 1 ? "s" : ""} fail` : "Pass"}</td><td>WCAG 1.4.10</td></tr>
${checks.map((c) => { const st = STATUS[c.status] ?? STATUS["not-tested"]; return `<tr><th scope="row">${esc(c.name)}</th><td class="how">${esc(METHOD[c.method] ?? "")}</td><td class="st ${st.cls}">${st.label}</td><td>${esc(c.note ?? "")}</td></tr>`; }).join("\n")}
</tbody></table>
</section>

<section aria-labelledby="found"><h2 id="found">What we found</h2>
${issues.length ? issueSections : "<p>The scan and the checks that were done found no problems.</p>"}
</section>

${ev.notTested?.length ? `<section aria-labelledby="nottested"><h2 id="nottested">Not covered yet</h2><ul>${ev.notTested.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>` : ""}

${ev.nextSteps?.length ? `<section aria-labelledby="next"><h2 id="next">Next steps</h2><ol>${ev.nextSteps.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></section>` : ""}

<section aria-labelledby="pages"><h2 id="pages">Pages scanned</h2>
<table><caption class="vh">Scan result per page and width</caption><thead><tr><th scope="col">Page</th>${scan.widths.map((w) => `<th scope="col">${esc(w)}px</th>`).join("")}<th scope="col">320px reflow</th></tr></thead><tbody>${pagesRows}</tbody></table>
</section>

</div></main>
<footer><div class="wrap">
<p>Scanned ${esc(scan.date)} with axe-core ${esc(scan.axeVersion)} in Chromium, reduced motion on. Results describe the pages on that date; sites change, so re-check after updates.</p>
<p>This report is not legal advice.${ev.preparedBy ? ` Prepared by ${esc(ev.preparedBy)}.` : ""}${ev.contact ? ` Questions: ${esc(ev.contact)}.` : ""}</p>
${accent.note ? `<p>${esc(accent.note)}</p>` : ""}
</div></footer>
</body>
</html>
`;
}

try {
  const o = parseArgs(process.argv.slice(2));
  const scan = JSON.parse(readFileSync(o.scan, "utf8"));
  const ev = JSON.parse(readFileSync(o.evaluation, "utf8"));
  if (!ev.siteName) throw new Error("evaluation.json needs siteName");
  assertNoPricing(ev);
  writeFileSync(resolve(o.out), build(scan, ev));
  console.log(`Wrote ${resolve(o.out)}`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
}
