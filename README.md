# Mark Sarria's skills

Free skills for Claude from the [Builder Lab](https://marksarria.com) workshops in the San Fernando Valley. Each one turns a workflow I use on real sites into something you can run with one command.

MIT licensed. Use them, change them, use them for client work.

## Skills

| Skill | What it does |
|---|---|
| [accessibility-evaluation](skills/accessibility-evaluation/) | Scans any website against WCAG 2.2 AA with axe, walks you through the checks a robot can't do, produces a client-ready HTML evaluation report, writes an honest accessibility statement, and builds the statement page and "report a problem" form for Next.js, WordPress, Elementor, Framer, Webflow, Squarespace, Wix or Shopify. Code projects also get a test that blocks a release when a page fails. |

More coming.

## Install

### Claude Code

```
/plugin marketplace add marketec/skills
/plugin install marksarria-skills@marksarria
```

Then ask for it in plain words ("check my site's accessibility") or call it directly with `/accessibility-evaluation`.

To update later: `/plugin marketplace update marksarria`.

### Claude desktop app or claude.ai

1. Download `accessibility-evaluation.zip` from the [latest release](https://github.com/marketec/skills/releases/latest).
2. In Claude, open **Settings**, find **Skills**, and upload the zip.
3. Turn on code execution if Claude asks, so the scanner can run.

### By hand

Copy `skills/accessibility-evaluation/` into `~/.claude/skills/` (all your projects) or `.claude/skills/` inside one project.

## What the accessibility skill needs

- **Node.js 20 or newer** on the machine that runs the scan (Claude Code on your computer, or Claude's own sandbox).
- **A public URL.** Staging sites behind a password and builder preview links that need a login can't be scanned.
- About **20 minutes** of your time for the hands-on checks (keyboard, zoom, a screen-reader spot check). Skip them and the report says "not tested", never "passed".

The scanner installs its packages in a temporary folder, not in your project.

## The client report

Every evaluation ends with a single HTML file you can email, print to PDF or host: a plain-language summary, what was checked, each problem with who it affects and how to fix it in your builder, technical details for developers, what wasn't covered, and next steps. It's an evaluation, not a quote: it never includes pricing. The report passes its own accessibility scan.

Agencies: run it on a prospect's existing site before you scope the work, then write your own proposal from its fix-first list. "Here's what we found and what we'd fix" is a better pitch than "we build accessible sites". If you host a report, use an unlisted or password-protected link: a public list of a client's accessibility failures helps the wrong people.

## What it will and won't say

An automated scan finds roughly a third to half of real accessibility problems. This skill is built to be honest about that:

- It calls its work an **evaluation**, not a certification or a full audit.
- It never writes "fully compliant" or "ADA compliant".
- Every statement it writes includes what still falls short.
- It recommends against accessibility overlay widgets.

It is not legal advice. If you have a legal question about accessibility, talk to a lawyer.

## Where this came from

[marksarria.com](https://marksarria.com) runs axe on 57 screens on every change and won't publish if anything fails. Its [accessibility statement](https://marksarria.com/accessibility) says what's built in, how it's checked, what still falls short, and how to report a problem. This skill packages that setup so it works on any site, including the ones you build in a page builder.

## Contributing

Found a problem or a wrong step for your builder? [Open an issue](https://github.com/marketec/skills/issues). Menu names in site builders change often, so corrections are welcome.

## License

[MIT](LICENSE) © 2026 Mark Sarria
