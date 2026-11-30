#!/usr/bin/env node
// The link-preview card (/build Default 8): 1200×630, drawn by the scene itself (an ordinary night, Tonsay™ and the moon; nothing seasonal) with the page's
// title. ⛔ It shows NO family data, sample or real: its trees are a fixed illustration (the card is cached by Facebook for the host's
// life, so it must stay true after 7 January). Rendered with headless Chrome; run from the repo root.
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scene } from "../scene.js";

const trees = ["10-24|3", "25-99|4", "100-999|5+", "10-24|2", "25-99|3", "1000+|5+", "10-24|3", "25-99|4", "100-999|4", "10-24|2", "25-99|3"].map((s) => { const [size, gen] = s.split("|"); return { size, gen }; });
const art = { v: 1, day: "2026-12-24", sample: true, trees, undergrowth: 90, families: 0, links: 0 };
const svg = scene(art, { key: "2026-11-29", hour: 21, jan7: false, christmas: false, drizzle: false }, 1200, { still: true });
const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0b1030}
.s{position:absolute;left:0;bottom:0;width:1200px;line-height:0}.s svg{width:1200px;height:auto;display:block}
.t{position:absolute;left:56px;top:48px;color:#f5f5f7;font:600 64px/1.1 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:-.01em;text-shadow:0 2px 18px #0b1030}
.u{position:absolute;left:58px;top:132px;color:#c9cfe8;font:400 28px/1.3 "IBM Plex Sans",system-ui,sans-serif}</style>
<div class="s">${svg}</div><div class="t">Forest of Humankind</div><div class="u">humankind.333.eco</div>`;
const dir = mkdtempSync(join(tmpdir(), "foh-og-")), page = join(dir, "og.html");
writeFileSync(page, html);
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
execFileSync(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630", "--force-device-scale-factor=1", "--virtual-time-budget=3000", `--screenshot=${new URL("../og.png", import.meta.url).pathname}`, `file://${page}`], { stdio: "ignore" });
console.log("og.png written");
