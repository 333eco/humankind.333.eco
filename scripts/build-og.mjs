#!/usr/bin/env node
// The link-preview card (/build Default 8): 1200×630, drawn by the 3D view itself, dist/forest3d.js (an ordinary night, Tonsay™ and the moon; nothing seasonal) with the page's
// title. ⛔ It shows NO family data, sample or real: its trees are a fixed illustration (the card is cached by Facebook for the host's
// life, so it must stay true after 7 January). Rendered with headless Chrome on a Mac (Metal); run from the repo root, look at the picture,
// then label the file again.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EMBLEM } from "../scene.js";

const trees = ["10-24|3", "25-99|4", "100-999|5+", "10-24|2", "25-99|3", "1000+|5+", "10-24|3", "25-99|4", "100-999|4", "10-24|2", "25-99|3"].map((s) => { const [size, gen] = s.split("|"); return { size, gen }; });
const art = { v: 1, day: "2026-12-24", sample: true, trees, undergrowth: 90, families: 170, links: 0 };
const m = { key: "2026-11-27", hour: 21, jan7: false, christmas: false, drizzle: false };
const bundle = readFileSync(new URL("../dist/forest3d.js", import.meta.url), "base64");
const font = readFileSync(new URL("../fonts/newsreader-latin-600.woff2", import.meta.url), "base64");
const html = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:N;font-weight:600;src:url(data:font/woff2;base64,${font})}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0a1136}#s{position:absolute;inset:0}canvas{display:block;width:100%;height:100%}
.t{position:absolute;inset:26px 0 auto;text-align:center;color:#fff;font:600 82px/1.05 N;letter-spacing:-.02em}
.w{font-size:34px;letter-spacing:-.01em;margin-bottom:8px}.w svg{width:33.5px;height:33.5px;color:#7da1dd;margin:-3.1px -4.1px -5.1px}.w sup{font-size:.8em;vertical-align:.157em;line-height:0}</style>
<div id="s"></div><div class="t"><div class="w">Heart<svg viewBox="0 0 24 24"><path fill="currentColor" d="${EMBLEM}"/></svg>ank<sup>®</sup></div>Forest of Humankind</div>
<script type="module">const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return g.call(this, t, { ...o, preserveDrawingBuffer: true }); };
const mod = await import("data:text/javascript;base64,${bundle}"); mod.mount(document.getElementById("s"), ${JSON.stringify(art)}, ${JSON.stringify(m)}, { top: 160, bottom: 0 }, () => {}, () => {});</script>`;
const dir = mkdtempSync(join(tmpdir(), "foh-og-")), page = join(dir, "og.html");
writeFileSync(page, html);
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
execFileSync(chrome, ["--headless=new", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars", "--window-size=1200,630", "--force-device-scale-factor=1", "--timeout=5000", `--screenshot=${new URL("../og.png", import.meta.url).pathname}`, `file://${page}`], { stdio: "ignore" });
console.log("og.png written");
