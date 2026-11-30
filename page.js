// humankind.333.eco: fetch the day's file, check it may be drawn, draw the scene for this screen and this viewer's moment.
// ⛔ Nothing is stored: no earlier day's file is kept anywhere (a diff of two days would follow a family), and the only thing this
// page writes to the browser is the language choice (lang.js) and the theme (theme.js).
import { scene, usable, moment, facts } from "./scene.js";

/** Until launch the page reads its own sample; at launch, login.333.eco's daily file (login SPEC §11.7). */
const DATA_URL = "/forest.sample.json";

const box = document.getElementById("scene"), sample = document.getElementById("sample"), said = document.getElementById("facts");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let file = null, drawnFor = "";

function draw(force) {
    const W = Math.max(320, Math.round(box.clientWidth || innerWidth)), m = moment(new Date());
    const key = `${W}|${m.key}|${Math.floor(m.hour * 4)}|${still.matches}|${file ? file.day : ""}`;
    if (!force && key === drawnFor) return;
    drawnFor = key;
    box.innerHTML = scene(file, m, W, { still: still.matches });
}
function words() {
    const lang = document.documentElement.getAttribute("data-lang") === "km" ? "km" : "en";
    said.textContent = facts(file, lang);
    sample.hidden = !(file && file.sample);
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

// Share (/build Default 8): the native sheet, or copy the link. No count, no tracking.
document.getElementById("share").addEventListener("click", async (e) => {
    const b = e.currentTarget, url = "https://humankind.333.eco/";
    try {
        if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url);
        b.classList.add("done"); setTimeout(() => b.classList.remove("done"), 1600);
    } catch { /* the person closed the sheet */ }
});
