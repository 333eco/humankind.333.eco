// humankind.333.eco: fetch the day's file, check it may be drawn, draw the scene for this screen and this viewer's moment.
// ⛔ Nothing is stored: no earlier day's file is kept anywhere (a diff of two days would follow a family), and the only thing this
// page writes to the browser is the language choice (lang.js) and the theme (theme.js).
import { scene, usable, moment, facts } from "./scene.js";

/** Until launch the page reads its own sample; at launch, login.333.eco's daily file (login SPEC §11.7). */
const DATA_URL = "/forest.sample.json";

const box = document.getElementById("scene"), sample = document.getElementById("sample"), said = document.getElementById("facts");
const first = document.getElementById("first"), top = document.getElementById("first-top"), bot = document.getElementById("first-bot");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let file = null, drawnFor = "";

/** The scene fills the first screen: its height, and the two bands the words keep (the top band, and the note at the bottom). */
function draw(force) {
    const W = Math.max(320, Math.round(box.clientWidth || innerWidth)), m = moment(new Date());
    first.style.minHeight = "";
    const H = Math.round(first.clientHeight || innerHeight);
    const t = top.offsetParent ? Math.ceil(top.offsetHeight) + 10 : 0, b = Math.ceil(bot.offsetHeight) + 6;
    const key = `${W}|${H}|${t}|${b}|${m.key}|${Math.floor(m.hour * 4)}|${still.matches}|${file ? file.day : ""}`;
    if (!force && key === drawnFor) { first.style.minHeight = box.dataset.h ? `${box.dataset.h}px` : ""; return; }
    drawnFor = key;
    box.innerHTML = scene(file, m, W, { still: still.matches, H, top: t, bottom: b });
    // If the trees need more room than the screen, the scene is taller: the first screen grows with it (no tree is ever hidden).
    const h = Number(box.querySelector("svg")?.getAttribute("height")) || H;
    box.dataset.h = h > H ? String(h) : "";
    first.style.minHeight = h > H ? `${h}px` : "";
}
function words() {
    const lang = document.documentElement.getAttribute("data-lang") === "km" ? "km" : "en";
    said.textContent = facts(file, lang);
    sample.hidden = !(file && file.sample);
    draw(false); // the bands change height with the language and the note
}

async function load() {
    try {
        const r = await fetch(DATA_URL, { cache: "no-cache" });
        file = r.ok ? usable(await r.json(), Date.now()) : null;
    } catch { file = null; }
    words();
    draw(true);
}

let t = 0;
addEventListener("resize", () => { cancelAnimationFrame(t); t = requestAnimationFrame(() => draw(false)); });
still.addEventListener("change", () => draw(true));
document.addEventListener("langchange", words);
setInterval(() => draw(false), 5 * 60 * 1000); // the sun and the moon move with the viewer's clock
draw(true); // the scene first, then the families when the file arrives
load();

// Full screen. Where the browser lets an element go full screen (desktop, Android, iPad), it does; where it claims to but cannot
// (iPhone Safari), or refuses, the scene fills the window itself within 0.4 s, with the same button to come back. Escape leaves both.
const full = document.getElementById("full"), fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
let pseudo = false;
function sync() { first.classList.toggle("is-full", pseudo || fsEl() === first); draw(true); }
function setPseudo(on) { pseudo = on; first.classList.toggle("is-pseudo", on); document.documentElement.classList.toggle("no-scroll", on); sync(); }
full.hidden = false;
full.addEventListener("click", () => {
    if (pseudo) return setPseudo(false);
    if (fsEl()) return void (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    const req = first.requestFullscreen || first.webkitRequestFullscreen;
    try { const p = req && req.call(first); if (p && p.catch) p.catch(() => {}); } catch { /* the fallback below */ }
    setTimeout(() => { if (!fsEl()) setPseudo(true); }, 400);
});
document.addEventListener("fullscreenchange", sync);
document.addEventListener("webkitfullscreenchange", sync);
addEventListener("keydown", (e) => { if (e.key === "Escape" && pseudo) setPseudo(false); });

// Share (/build Default 8): the native sheet, or copy the link. No count, no tracking.
document.getElementById("share").addEventListener("click", async (e) => {
    const b = e.currentTarget, url = "https://humankind.333.eco/";
    try {
        if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url);
        b.classList.add("done"); setTimeout(() => b.classList.remove("done"), 1600);
    } catch { /* the person closed the sheet */ }
});
