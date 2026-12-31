#!/usr/bin/env node
// A service's own /terms and /privacy, rendered from ITS legal/<doc>.md (/build Default 24; legal L90, founder 2026-11-28: "Publish
// the legal drafts"). Vendored into each service with md-to-html.mjs (legal.333.eco's own renderer, byte for byte), so the page a
// service serves and the text legal.333.eco checks it against are read by the SAME code. This file is byte-identical everywhere;
// ⛔ never edit it in a service: change it here, then vendor again (legal.333.eco scripts/vendor-pages.mjs).
//
//   node scripts/legal-pages.mjs --host <host> --pages <dir> [--docs terms,privacy] [--css <href>]
//        writes <dir>/<doc>/index.html, a standalone page (a static site, or files a server sends as they are). With --css, the page
//        links that stylesheet instead of carrying its own <style> (a site whose CSP refuses inline styles), and the stylesheet is
//        written to <dir>/legal-pages.css when <href> ends with that name.
//   node scripts/legal-pages.mjs --host <host> --module <file.mjs> [--docs terms,privacy]
//        writes an ES module exporting LEGAL = { <doc>: { title, html } }: the fragment (the draft band, the AI line, the text, the
//        link to every version) for a server to wrap in its own page shell.
//   --script <src> (repeatable) and --beacon <token>: the page counts visits as the site's other pages do, so a privacy policy that says
//        "every page" stays true of these pages too: the site's own script (`--script /analytics.js`), or Cloudflare Web Analytics with
//        the site's token (`--beacon`, for a site that loads it inline). Neither adds a word to the text.
//   --accent <light>,<dark>, such as 0369a1,7fb2d4 (no # needed: a shell or a workflow file reads one as a comment): the site's own link color on a light and on a dark page. --font <href>: Newsreader's 600 weight, served by
//        the site, for its titles. --icon <href>: the site's own tab picture, in the tab and beside its name. All three are for --pages only.
//   add --check to either: compare with what is on disk instead of writing (exit 1 on drift: a hand edit or a stale render).
// Every run also checks its own output the way legal.333.eco's release will: each piece of the markdown (a paragraph, a list item, a
// table cell) must be found in the rendered page's text, and a planted one-word change must NOT be (the control). Exit 1 otherwise.
//
// The frame's words are the ruled ones, read from legal/clauses.json (vendored by legal.333.eco scripts/vendor-clauses.mjs): the
// draft band (its host variant where one exists) and the AI line. Node built-ins only.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
// Beside this file in a service (vendored); in legal.333.eco itself, its own src/ (where the release reads it from).
const RENDERER = existsSync(join(HERE, "md-to-html.mjs")) ? join(HERE, "md-to-html.mjs") : join(HERE, "..", "src", "md-to-html.mjs");
const { mdToHtml, mdToText, stripFrontmatter } = await import(pathToFileURL(RENDERER).href);

const args = process.argv.slice(2);
const argOf = (f) => { const i = args.indexOf(f); return i === -1 ? null : args[i + 1]; };
const die = (s) => { console.error(`legal-pages: ${s}`); process.exit(1); };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ── legal.333.eco's comparison (its scripts/lib.mjs docPieces · pageText · key · missingFromServed), so a page that passes here
//    passes there. ⚠️ Kept equal to lib.mjs by legal.333.eco's test/legal-pages.test.mjs, never by memory.
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", mdash: "—", ndash: "–", reg: "®", trade: "™", hellip: "…" };
const norm = (s) => s.replace(/\s+/g, " ").trim();
export function pageText(html) {
    return norm(html
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ")
        .replace(/<\/?(p|div|h[1-6]|li|ul|ol|tr|td|th|table|thead|tbody|br|section|article|header|footer|main|nav|blockquote)\b[^>]*>/gi, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/&([a-z]+);/gi, (e, n) => ENT[n.toLowerCase()] ?? e));
}
export function docPieces(md) {
    const pieces = [];
    for (const block of md.split(/\n\s*\n/)) {
        let para = [];
        const flush = () => { if (para.length) pieces.push(para.join(" ")); para = []; };
        for (const l of block.split("\n").filter((x) => x.trim())) {
            if (l.trim().startsWith("|")) { flush(); if (!/^\s*\|[\s|:-]+\|\s*$/.test(l)) pieces.push(...l.trim().replace(/^\||\|$/g, "").split("|")); }
            else if (/^\s*([-*]|\d+\.)\s/.test(l)) { flush(); pieces.push(l.replace(/^\s*([-*]|\d+\.)\s+/, "")); }
            else para.push(l);
        }
        flush();
    }
    return pieces;
}
export const key = (t) => t.replace(/[\s_*`#]+/g, "");
export function missingFromServed(md, html) {
    const pageKey = key(pageText(html));
    return docPieces(md).map((x) => norm(mdToText(x.trim()))).filter((l) => l.length > 0).filter((l) => !pageKey.includes(key(l)));
}

// ── the frame ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function clauseOf(clauses, id, host) {
    const w = clauses.wordings?.[`${id}@${host}`] ?? clauses.wordings?.[id];
    if (!w?.text) throw new Error(`legal/clauses.json has no ${id}: vendor the clauses (legal.333.eco scripts/vendor-clauses.mjs)`);
    return w.text;
}
const titleOf = (md) => (/^# (.+)$/m.exec(md)?.[1] ?? "").trim();

/** The fragment a page shows: the band, the AI line, the text, then ONE line outside the text naming every version of it. */
export function fragment({ host, doc, md, clauses }) {
    // ⭐ `email_off`: Cloudflare's Email Obfuscation rewrites every address on a page it proxies into "[email protected]" + a script, so
    //   the contact line was not on explorer.333.eco's served page and the release refused it (2026-11-28). A legal page shows its
    //   addresses as written. The markers are HTML comments: no reader sees them, and the release's comparison drops comments.
    return `<!--email_off-->\n<p class="draft-band" role="note">${esc(clauseOf(clauses, "draft-banner/en", host))}</p>\n`
        + `<p class="ai-line">${esc(clauseOf(clauses, "ai-disclosure/en", host))}</p>\n`
        + `<article class="legal-text">\n${mdToHtml(stripFrontmatter(md))}\n</article>\n`
        + `<p class="legal-versions"><a href="https://legal.333.eco/${esc(host)}/${esc(doc)}/">Every version of this document, timestamped</a></p>\n<!--/email_off-->\n`;
}

/** The standalone page's stylesheet, in the front doors' look (2026-12-27; login.333.eco's hb.css is the reference): a pale page in a
 *  breath of the site's color, one rounded bar with its name, the document on one white panel. `accent` = [light, dark], the site's own;
 *  `font` = the address of Newsreader's 600 weight on a site whose own titles use it (else its titles are the system's sans). */
export const cssFor = ({ accent = ["#5b3fa0", "#c6b2ff"], font = null } = {}) => `${font ? `@font-face{font-family:"Newsreader";font-weight:600;font-display:swap;src:url(${font}) format("woff2")}\n` : ""}:root{color-scheme:light dark;--accent:${accent[0]};--bg:color-mix(in oklab,${accent[1]} 13%,#fdfcfe);--surface:#fff;--ink:#16141c;--dim:#5b5766;--line:rgba(20,16,30,.12);--panel:0 0 0 1px rgba(20,16,30,.09),0 6px 24px rgba(40,26,80,.06);--wash:color-mix(in oklab,${accent[1]} 28%,#fff);--display:${font ? `"Newsreader",Georgia,serif` : `system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`}}
@media (prefers-color-scheme:dark){:root{--accent:${accent[1]};--bg:#0a0a0f;--surface:#17171d;--ink:#f5f5f7;--dim:#a3a3ad;--line:rgba(255,255,255,.12);--panel:0 0 0 1px rgba(255,255,255,.09);--wash:color-mix(in oklab,var(--accent) 14%,#17171d)}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Khmer",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:46rem;margin:0 auto;padding:12px 16px 40px}a{color:var(--accent);text-underline-offset:.15em}a:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
.crumb{display:flex;align-items:center;min-height:56px;margin:0 0 20px;padding:8px 20px;border-radius:28px;background:var(--surface);box-shadow:var(--panel);font-size:16px;font-weight:600}
.crumb a{color:var(--ink);text-decoration:none}.crumb img{width:24px;height:24px;margin-right:10px;vertical-align:-6px}
.draft-band{background:var(--wash);border-radius:18px;padding:14px 18px;font-size:14px;margin:0 0 10px;text-wrap:pretty}.ai-line{color:var(--dim);font-size:14px;margin:0 0 16px;padding:0 4px}
.legal-text{padding:28px 22px;border-radius:24px;background:var(--surface);box-shadow:var(--panel);overflow-wrap:break-word}.legal-text>:first-child{margin-top:0}.legal-text>:last-child{margin-bottom:0}
h1,h2,h3{font-family:var(--display);font-weight:600;letter-spacing:-.012em;text-wrap:balance}h1{font-size:28px;line-height:1.15;margin:0 0 8px}h2{font-size:20px;line-height:1.3;margin:32px 0 8px}h3{font-size:16px;line-height:1.4;margin:24px 0 6px}
p,ul,ol{margin:0 0 12px;text-wrap:pretty}ul,ol{padding-left:22px}li{margin:5px 0}
table{width:100%;border-collapse:collapse;margin:16px 0;font-size:14px}th,td{border-bottom:1px solid var(--line);padding:10px 12px 10px 0;text-align:left;vertical-align:top}th{color:var(--dim)}
@media (max-width:560px){table,thead,tbody,tr,th,td{display:block}thead{display:none}td{border:0;padding:4px 0}tr{border-top:1px solid var(--line);padding:10px 0}}
code{font-size:.92em;overflow-wrap:anywhere}.legal-versions{margin:18px 0 0;padding:0 4px;font-size:14px}
.crumb a,.legal-versions a{display:inline-block;min-height:24px;line-height:24px}
@media (min-width:1024px){main{padding-top:16px}.crumb{padding:8px 24px}.legal-text{padding:44px 52px}h1{font-size:40px}}
`;
export const CSS = cssFor();

/** A standalone page around the fragment. */
export function page({ host, doc, md, clauses, css, scripts = [], beacon = null, accent, font = null, icon = null }) {
    const title = titleOf(md) || doc;
    const style = css ? `<link rel="stylesheet" href="${esc(css)}">` : `<style>\n${cssFor({ accent, font })}</style>`;
    const counts = scripts.map((s) => `<script src="${esc(s)}" defer></script>\n`).join("")
        + (beacon ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${esc(beacon)}"}'></script>\n` : "");
    return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n`
        + `<title>${esc(title)} · ${esc(host)}</title>\n<meta name="description" content="${esc(`${title} for ${host}. ${clauseOf(clauses, "draft-banner/en", host)}`)}">\n`
        + `<link rel="canonical" href="https://${esc(host)}/${esc(doc)}/">\n${font ? `<link rel="preload" href="${esc(font)}" as="font" type="font/woff2" crossorigin>\n` : ""}${icon ? `<link rel="icon" href="${esc(icon)}">\n` : ""}${style}\n${counts}</head>\n<body>\n<main class="legal">\n`
        + `<p class="crumb"><a href="/">${icon ? `<img src="${esc(icon)}" alt="" width="24" height="24">` : ""}${esc(host)}</a></p>\n${fragment({ host, doc, md, clauses })}</main>\n</body>\n</html>\n`;
}

/** The self-check: nothing of the markdown missing from what was rendered, and a planted change seen (else the check sees nothing). */
export function selfCheck(md, html) {
    const missing = missingFromServed(md, html);
    const pieces = docPieces(md).map((x) => x.trim()).filter((x) => /[a-z]{4,}/i.test(x));
    const target = pieces.find((p) => / [a-z]{4,} /i.test(p)) ?? pieces[0];
    const word = target ? / ([a-z]{4,}) /i.exec(target)?.[1] : null;
    const planted = word ? md.replace(target, target.replace(` ${word} `, ` ${word}x `)) : md;
    const seen = planted !== md && missingFromServed(planted, html).length > 0;
    return { missing, controlSeen: seen };
}

// ── the command ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Run as a command, compared by REAL path: through a symlinked path (macOS /var → /private/var) a plain comparison failed and the
// command did nothing and exited 0 (found by the L90 server leg, 2026-11-28).
const isMain = (() => { try { return !!process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
    const host = argOf("--host"), pagesDir = argOf("--pages"), moduleFile = argOf("--module"), css = argOf("--css"), beacon = argOf("--beacon"), font = argOf("--font"), icon = argOf("--icon");
    const accent = argOf("--accent")?.split(",").map((c) => (c.startsWith("#") ? c : `#${c}`));
    const scripts = args.flatMap((a, i) => (a === "--script" && args[i + 1] ? [args[i + 1]] : []));
    if (beacon && !/^[0-9a-f]{32}$/.test(beacon)) die("--beacon <token> is a Cloudflare Web Analytics token: 32 hex characters");
    if (scripts.some((s) => !/^\/[A-Za-z0-9._\/-]+\.js$/.test(s))) die("--script <src> is the site's own script, a path such as /analytics.js");
    if (accent && !(accent.length === 2 && accent.every((c) => /^#[0-9a-f]{6}$/i.test(c)))) die('--accent <light>,<dark> is two colors, such as 0369a1,7fb2d4');
    if (font && !/^\/[A-Za-z0-9._\/-]+\.woff2$/.test(font)) die("--font <href> is the site's own file, such as /fonts/newsreader-latin-600.woff2");
    if (icon && !/^\/[A-Za-z0-9._\/-]+\.(svg|png)(\?v=[0-9]+)?$/.test(icon)) die("--icon <href> is the site's own picture, such as /favicon.svg");
    const docs = (argOf("--docs") ?? "terms,privacy").split(",").filter(Boolean), check = args.includes("--check");
    if (!host || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) die("--host <host> is required (for example sign.333.eco)");
    if (!pagesDir === !moduleFile) die("give exactly one of --pages <dir> or --module <file.mjs>");
    const root = resolve(HERE, "..");
    const clausesPath = join(root, "legal", "clauses.json");
    if (!existsSync(clausesPath)) die("legal/clauses.json is missing: vendor it first (legal.333.eco: node scripts/vendor-clauses.mjs <this repo>)");
    const clauses = JSON.parse(readFileSync(clausesPath, "utf8"));
    const outs = [], problems = [];
    const mods = {};
    for (const doc of docs) {
        const mdPath = join(root, "legal", `${doc}.md`);
        if (!existsSync(mdPath)) die(`legal/${doc}.md is missing`);
        const md = readFileSync(mdPath, "utf8");
        if (!/^# .+\n\n(Draft|Version) of \d{1,2} [A-Z][a-z]+ \d{4}\.\n/.test(md)) problems.push(`legal/${doc}.md: line 1 "# <Title>", line 2 blank, line 3 "Draft of D Month YYYY."`);
        const html = pagesDir ? page({ host, doc, md, clauses, css, scripts, beacon, accent, font, icon }) : fragment({ host, doc, md, clauses });
        const { missing, controlSeen } = selfCheck(md, html);
        if (missing.length) problems.push(`${doc}: ${missing.length} piece(s) of the text not on the page, first: ${missing[0].slice(0, 90)}`);
        if (!controlSeen) problems.push(`${doc}: the control failed (a planted change was not seen), so this check sees nothing`);
        if (pagesDir) outs.push([join(root, pagesDir, doc, "index.html"), html]);
        else mods[doc] = { title: titleOf(md), html };
    }
    if (pagesDir && css && css.endsWith("/legal-pages.css")) outs.push([join(root, pagesDir, "legal-pages.css"), cssFor({ accent, font })]);
    if (moduleFile) outs.push([join(root, moduleFile), `// Generated by scripts/legal-pages.mjs from legal/. ⛔ Do not edit: change the markdown and run it again.\nexport const LEGAL = ${JSON.stringify(mods, null, 1)};\n`]);
    for (const [path, body] of outs) {
        if (check) { if (!existsSync(path) || readFileSync(path, "utf8") !== body) problems.push(`${path.slice(root.length + 1)} has drifted from legal/: run node scripts/legal-pages.mjs without --check`); }
        else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, body); console.log(`wrote ${path.slice(root.length + 1)}`); }
    }
    if (problems.length) { for (const p of problems) console.error(`✗ ${p}`); process.exit(1); }
    console.log(`✓ ${host}: ${docs.join(", ")} — every piece of the text is on its page; the planted change was seen${check ? "; nothing drifted" : ""}`);
}
