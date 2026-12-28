// humankind.333.eco: fetch the day's file, check it may be drawn, draw the scene for this screen and this viewer's moment.
// ⛔ Nothing is stored: no earlier day's file is kept by the page (a diff of two days would follow a family); the timeline reads the
// days the server publishes, each its own file, freshly shuffled. The page writes only the language (lang.js) and the theme (theme.js).
import { scene, usable, moment, facts, phaseOf } from "./scene.js";

/** Until launch the page reads its own sample and imagined history; at launch, login.333.eco's daily files (login SPEC §11.7). */
const DATA_URL = "/forest.sample.json", HISTORY_URL = "/forest.history.sample.json", REAL_URL = "https://login.333.eco/forest.json";
/** Imagined or Real (founder 2026-11-30: "show a toggle to switch to made-up data (default is made-up data)"), Imagined first on every day
 *  (founder 2026-12-01, "Keep it, Imagined first", amending 11/29's refusal of the sample from a date). ⛔ A sample is drawn only as Imagined and always under its note; a real file only as Real. */
let source = "imagined";

const $ = (id) => document.getElementById(id), root = document.documentElement;
const box = $("scene"), sample = $("sample"), realNote = $("real-note"), said = $("facts"), card = $("card"), what = $("what"), whatText = $("what-text");
const first = $("first"), top = $("first-top"), bot = $("first-bot");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let file = null, days = [], dayAt = -1, drawnFor = "", picked = null;
// The viewer's own choices for this visit (never stored): the weather buttons and the Christmas button override the calendar.
const choice = { weather: null, christmas: null };
// The flat drawing has its own layer, so redrawing it never touches the 3D canvas beside it.
const flat = document.createElement("div"); flat.className = "flat"; box.appendChild(flat);
const lang = () => (root.getAttribute("data-lang") === "km" ? "km" : "en");

/** The viewer's moment: their clock and the calendar, then the page's theme (Light = day, Dark = night, Auto = the clock; founder
 *  2026-11-30), then the weather and season buttons. ⛔ Never the data. */
function now() {
    const m = moment(new Date()), theme = root.getAttribute("data-theme"), dark = m.hour < 6 || m.hour >= 18;
    const out = { ...m, hour: theme === "light" && dark ? 11 : theme === "dark" && !dark ? 22 : m.hour };
    if (choice.weather) { out.drizzle = choice.weather === "drizzle"; out.jan7 = choice.weather === "downpour"; }
    if (choice.christmas !== null) out.christmas = choice.christmas;
    return out;
}
const mkey = (m) => `${m.key}|${Math.floor(m.hour * 4)}|${m.drizzle}|${m.jan7}|${m.christmas}`;

const ROOM = 220;
/** The two bands the words keep, in px: the top band (absent in full screen) and the bottom card with its controls. */
const bands = () => {
    const t = top.offsetParent ? Math.ceil(top.offsetHeight) + 10 : 0, b = Math.ceil(bot.offsetHeight) + 6, said = $("what").offsetParent ? $("what").offsetHeight + 17 : 0;
    // The forest always keeps ROOM px. On a phone too short for that, an open explanation lies over the forest's foot for as long as it is open …
    return { t, b: Math.max(b - said, Math.min(b, (first.clientHeight || innerHeight) - t - ROOM)), least: t + b - said + ROOM };
};
/** Fit the 3D view to the box as it is now (its size can change without the flat drawing's key changing). */
const refit = () => { if (three) { const { t, b } = bands(); three.api.resize(t, b); } };

/** The scene fills the first screen: its height, and the two bands the words keep. */
function draw(force) {
    const W = Math.max(320, Math.round(box.clientWidth || innerWidth)), m = now();
    first.style.minHeight = "";
    const least = bands().least, short = !first.classList.contains("is-full") && first.clientHeight < least ? `${least}px` : ""; // … and the first screen itself is taller than the phone
    first.style.minHeight = short;
    const H = Math.round(first.clientHeight || innerHeight), { t, b } = bands();
    const key = `${W}|${H}|${t}|${b}|${mkey(m)}|${still.matches}|${file ? `${file.day}|${file.trees.length}` : ""}`;
    paintControls(m);
    first.dataset.phase = phaseOf(m.hour); // the title stands on the sky, so its ink follows the sky (the clock), never the device's theme
    if (!force && key === drawnFor) { if (!is3d() && box.dataset.h) first.style.minHeight = `${box.dataset.h}px`; return; }
    drawnFor = key;
    flat.innerHTML = scene(file, m, W, { still: still.matches, H, top: t, bottom: b });
    // If the trees need more room than the screen, the flat scene is taller: the first screen grows with it (no tree is ever hidden).
    // The 3D camera fits the whole forest between the bands instead, so in 3D the first screen is the screen.
    const h = Number(flat.querySelector("svg")?.getAttribute("height")) || H;
    box.dataset.h = h > H ? String(h) : "";
    first.style.minHeight = !is3d() && h > H ? `${h}px` : short;
    sync3d(m, t, b);
}

// ── 3D (founder 2026-11-30): three.js draws world.js's model after the flat drawing has painted; without WebGL, under reduced motion,
// or if anything fails, the flat drawing stays. ONE WebGL context: later changes (the quarter-hour, a timeline day, the theme, the
// weather and season buttons) update it in place, keeping the viewer's turn and zoom. ──
let three = null, threeMod = null, building = false;
const is3d = () => box.classList.contains("three");
function can3d() {
    if (still.matches) return false;
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}
async function sync3d(m, t, b) {
    if (!can3d()) { if (three) { three.api.dispose(); three = null; } box.classList.remove("three"); $("zoom").hidden = true; return; }
    const k = `${mkey(m)}|${file ? `${file.day}|${file.trees.length}` : "none"}`;
    if (three) { if (three.key === k) three.api.resize(t, b); else { three.key = k; three.api.update(file, m, t, b); } return; }
    if (building) return;
    building = true;
    try {
        threeMod ||= import("./dist/forest3d.js");
        const mod = await threeMod;
        const api = mod.mount(box, file, m, { top: t, bottom: b }, () => { box.classList.add("three"); $("zoom").hidden = false; draw(true); requestAnimationFrame(refit); }, show);
        if (api) { three = { key: k, api }; drawnFor = ""; draw(false); }
    } catch { /* the flat drawing stays */ }
    building = false;
}

// ── the card: what was tapped, explained (founder 2026-11-30), above the sample line, which never leaves while it is set ──
const PEOPLE = { "10-24": ["10 to 24 people", "១០ ដល់ ២៤ នាក់"], "25-99": ["25 to 99 people", "២៥ ដល់ ៩៩ នាក់"], "10-99": ["10 to 99 people", "១០ ដល់ ៩៩ នាក់"], "100-999": ["100 to 999 people", "១០០ ដល់ ៩៩៩ នាក់"], "100+": ["100 people or more", "១០០ នាក់ ឬច្រើនជាងនេះ"], "1000+": ["1,000 people or more", "១.០០០ នាក់ ឬច្រើនជាងនេះ"] };
const GENS = { "2": ["2 generations", "២ ជំនាន់"], "3": ["3 generations", "៣ ជំនាន់"], "4": ["4 generations", "៤ ជំនាន់"], "5+": ["5 generations or more", "៥ ជំនាន់ ឬច្រើនជាងនេះ"], "2-3": ["2 or 3 generations", "២ ឬ ៣ ជំនាន់"], "4+": ["4 generations or more", "៤ ជំនាន់ ឬច្រើនជាងនេះ"] };
// Khmer: our draft, until a native reader approves it.
const WHAT = {
    tree: [(d) => `A family. Its relatives have confirmed to one another how they are related. Its width shows how many they are (${PEOPLE[d.size]?.[0] ?? ""}), its layers how many generations (${GENS[d.gen]?.[0] ?? ""}).`,
        (d) => `គ្រួសារមួយ។ សាច់ញាតិបានបញ្ជាក់ទៅគ្នាទៅវិញទៅមកថា ពួកគេទាក់ទងគ្នាយ៉ាងដូចម្តេច។ ទំហំរបស់វាបង្ហាញចំនួនមនុស្ស (${PEOPLE[d.size]?.[1] ?? ""}) ហើយស្រទាប់របស់វាបង្ហាញចំនួនជំនាន់ (${GENS[d.gen]?.[1] ?? ""})។`],
    humanity: ["The Tree of Humanity. It is no one family: it stands for all the families here together, one human family. It grows as more families join.", "ដើមឈើនៃមនុស្សជាតិ។ វាមិនមែនជាគ្រួសារណាមួយទេ៖ វាតំណាងឱ្យគ្រួសារទាំងអស់នៅទីនេះរួមគ្នា ជាគ្រួសារមនុស្សតែមួយ។ វាធំឡើង នៅពេលគ្រួសារកាន់តែច្រើនចូលរួម។"],
    undergrowth: ["The undergrowth: families still too small to be a tree of their own, growing here together.", "គុម្ពោតព្រៃ៖ គ្រួសារដែលនៅតូចពេកដើម្បីក្លាយជាដើមឈើផ្ទាល់ខ្លួន ដុះនៅទីនេះជាមួយគ្នា។"],
    lights: ["Christmas lights, from 1 December to 7 January: B-Emblems, the same number on every family's tree, each twinkling at its own pace. Only the Tree of Humanity's grow, as more families join.", "ភ្លើងបុណ្យណូអែល ពីថ្ងៃទី ១ ធ្នូ ដល់ថ្ងៃទី ៧ មករា៖ ជារូប B-Emblem ចំនួនដូចគ្នានៅលើដើមឈើគ្រួសារនីមួយៗ ហើយនីមួយៗភ្លឹបភ្លែតតាមចង្វាក់ផ្ទាល់ខ្លួន។ មានតែភ្លើងនៃដើមឈើនៃមនុស្សជាតិប៉ុណ្ណោះដែលកើនឡើង នៅពេលគ្រួសារកាន់តែច្រើនចូលរួម។"],
    bot: ["A B-Bot™, one of the little caretakers. It sweeps the path by day and carries a lamp by night. It never plants or changes a tree: only relatives confirming their links do that.", "B-Bot™ ជាអ្នកថែទាំតូចម្នាក់។ វាបោសផ្លូវនៅពេលថ្ងៃ ហើយកាន់ចង្កៀងនៅពេលយប់។ វាមិនដែលដាំ ឬផ្លាស់ប្តូរដើមឈើទេ៖ មានតែសាច់ញាតិដែលបញ្ជាក់ទំនាក់ទំនងរបស់ខ្លួនប៉ុណ្ណោះដែលធ្វើបាន។"],
    moon: ["The moon, a bowl held up by Tonsay™. It comes out at night by your own clock.", "ព្រះចន្ទ ជាចានដែល Tonsay™ កាន់។ វាលេចឡើងនៅពេលយប់ តាមនាឡិការបស់អ្នក។"],
    tonsay: ["Tonsay™, the rabbit in the stars, holding the moon. Seven stars, one for each way a thank-you can be given. At dawn Tonsay comes down to hop in the forest.", "Tonsay™ ទន្សាយក្នុងផ្កាយ កាន់ព្រះចន្ទ។ ផ្កាយប្រាំពីរ មួយសម្រាប់របៀបនីមួយៗនៃការអរគុណ។ ពេលព្រឹកព្រលឹម Tonsay ចុះមកលោតក្នុងព្រៃ។"],
    tonsayDay: ["Tonsay™ by day: the seven stars of the night sky, come down as a rabbit hiding in the forest. Tonsay pops up somewhere new every few seconds; look among the trees. At dusk Tonsay goes back up to the stars.", "Tonsay™ ពេលថ្ងៃ៖ ផ្កាយទាំងប្រាំពីរនៃមេឃពេលយប់ ចុះមកជាទន្សាយលាក់ខ្លួនក្នុងព្រៃ។ Tonsay លេចឡើងនៅកន្លែងថ្មីរៀងរាល់ពីរបីវិនាទី៖ រកមើលក្នុងចំណោមដើមឈើ។ ពេលល្ងាច Tonsay ឡើងទៅផ្កាយវិញ។"],
    elf: ["A B-Elf™ from the Workshop. On Christmas nights one comes down from the moon at dusk to the very top of the Tree of Humanity, watches over the whole forest through the night, and goes back up at dawn; the others peek over the moon.", "B-Elf™ មកពីរោងជាង។ នៅយប់បុណ្យណូអែល B-Elf មួយចុះពីព្រះចន្ទពេលល្ងាចមកកំពូលនៃដើមឈើនៃមនុស្សជាតិ មើលថែព្រៃទាំងមូលពេញមួយយប់ ហើយឡើងទៅវិញពេលព្រឹកព្រលឹម ហើយ B-Elf ផ្សេងទៀតលួចមើលពីលើព្រះចន្ទ។"],
    sun: ["The sun, crossing the sky with your own clock.", "ព្រះអាទិត្យ ធ្វើដំណើរឆ្លងមេឃតាមនាឡិការបស់អ្នក។"],
    cloud: ["A cloud. Clouds and drizzle come and go through the year; on 7 January they empty in a downpour.", "ពពក។ ពពក និងភ្លៀងរលឹមមក ហើយទៅពេញមួយឆ្នាំ។ នៅថ្ងៃទី ៧ មករា វាបង្អុរជាភ្លៀងធំ។"],
    star: ["The stars, out at night by your own clock.", "ផ្កាយ ចេញមកនៅពេលយប់ តាមនាឡិការបស់អ្នក។"],
    sky: ["The sky follows your clock and the calendar, never the families.", "មេឃដើរតាមនាឡិការបស់អ្នក និងប្រតិទិន មិនដែលតាមគ្រួសារទេ។"],
    clearing: ["The clearing where the families grow. Every tree has room of its own, and none is placed by its size.", "វាលចំហដែលគ្រួសារដុះលូតលាស់។ ដើមឈើនីមួយៗមានកន្លែងផ្ទាល់ខ្លួន ហើយគ្មានដើមណាត្រូវបានដាក់តាមទំហំរបស់វាទេ។"],
    path: ["The path the B-Bots™ walk around the forest.", "ផ្លូវដែល B-Bots™ ដើរជុំវិញព្រៃ។"],
    // the buttons explain themselves too (founder 2026-11-30)
    drizzle: ["Drizzle: on about one day in five, chosen by the calendar, a light rain falls evenly over the whole forest. This button shows it any day.", "ភ្លៀងរលឹម៖ ប្រហែលមួយថ្ងៃក្នុងប្រាំថ្ងៃ តាមប្រតិទិន ភ្លៀងស្រាលធ្លាក់ស្មើៗលើព្រៃទាំងមូល។ ប៊ូតុងនេះបង្ហាញវានៅថ្ងៃណាក៏បាន។"],
    downpour: ["The downpour: every 7 January the clouds empty at once, raining evenly over the whole forest. This button shows it any day.", "ភ្លៀងធំ៖ រៀងរាល់ថ្ងៃទី ៧ មករា ពពកបង្អុរភ្លៀងទាំងអស់ក្នុងពេលតែមួយ ធ្លាក់ស្មើៗលើព្រៃទាំងមូល។ ប៊ូតុងនេះបង្ហាញវានៅថ្ងៃណាក៏បាន។"],
    christmas: ["The Christmas season, 1 December to 7 January: the same lights on every family's tree, B-Emblems that twinkle, at night a B-Elf™ watches over the forest from the top of the Tree of Humanity while the others peek over the moon. The Tree of Humanity's lights grow as more families join.", "រដូវបុណ្យណូអែល ពីថ្ងៃទី ១ ធ្នូ ដល់ថ្ងៃទី ៧ មករា៖ ភ្លើងដូចគ្នានៅលើដើមឈើគ្រួសារនីមួយៗ ជារូប B-Emblem ដែលភ្លឹបភ្លែត នៅពេលយប់ B-Elf™ មួយមើលថែព្រៃពីកំពូលនៃដើមឈើនៃមនុស្សជាតិ ខណៈ B-Elves™ ផ្សេងទៀតលួចមើលពីលើព្រះចន្ទ។ ភ្លើងនៃដើមឈើនៃមនុស្សជាតិកើនឡើង នៅពេលគ្រួសារកាន់តែច្រើនចូលរួម។"],
};
function show(info) { picked = info && WHAT[info.kind] ? info : null; words(); }
function words() {
    const l = lang(), i = l === "km" ? 1 : 0;
    said.textContent = facts(file, l);
    sample.hidden = !(file && file.sample);
    // the real forest before it grows: the fact once, over an empty clearing (never a count of what is missing)
    // no date (founder 2026-12-01: "Drop the date wording now" (option 3), "it's being built as we speak"): the real forest grows as relatives confirm, the fact once
    realNote.hidden = !(source === "real" && !file);
    what.hidden = !picked;
    if (picked) { const t = WHAT[picked.kind][i]; whatText.textContent = typeof t === "function" ? t(picked) : t; }
    card.hidden = sample.hidden && what.hidden && realNote.hidden;
    dayLabel();
    draw(false); // the bands change height with the language, the note and the card
}
$("what-x").addEventListener("click", () => show(null));
// The flat drawing answers a tap too (when it is the one showing).
flat.addEventListener("click", (e) => { const g = e.target.closest?.("[data-kind]"); if (g) show({ kind: g.dataset.kind, size: g.dataset.size, gen: g.dataset.gen }); });

// ── the controls: day and night (the page's theme too), the weather and the season, zoom ──
function paintControls(m) {
    const night = m.hour < 6 || m.hour >= 18;
    for (const b of document.querySelectorAll("[data-sky]")) b.setAttribute("aria-pressed", String((b.dataset.sky === "night") === night));
    for (const b of document.querySelectorAll("[data-weather]")) b.setAttribute("aria-pressed", String(b.dataset.weather === "drizzle" ? !!m.drizzle : !!m.jan7));
    $("xmas").setAttribute("aria-pressed", String(!!m.christmas));
    for (const b of document.querySelectorAll("[data-source]")) b.setAttribute("aria-pressed", String(b.dataset.source === source));
}
for (const b of document.querySelectorAll("[data-source]")) b.addEventListener("click", () => {
    // the note under the scene says what each one is (the sample line, or the real forest's first day), so no card opens: the fact once
    if (b.dataset.source !== source) { source = b.dataset.source; stop(); picked = null; load(); }
});
// Day / Night set the page's theme through the footer's own toggle (theme.js keeps it), so the two can never disagree.
for (const b of document.querySelectorAll("[data-sky]")) b.addEventListener("click", () => document.querySelector(`[data-theme-choice="${b.dataset.sky === "night" ? "dark" : "light"}"]`)?.click());
new MutationObserver(() => draw(false)).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
for (const b of document.querySelectorAll("[data-weather]")) b.addEventListener("click", () => { choice.weather = b.getAttribute("aria-pressed") === "true" ? "clear" : b.dataset.weather; show({ kind: b.dataset.weather }); });
$("xmas").addEventListener("click", (e) => { choice.christmas = e.currentTarget.getAttribute("aria-pressed") !== "true"; show({ kind: "christmas" }); });
$("zoom-in").addEventListener("click", () => three?.api.zoomBy(1.25));
$("zoom-out").addEventListener("click", () => three?.api.zoomBy(0.8));

// ── the timeline (founder 2026-11-30: "Day by day, drawn fresh"): each day is its own file, shuffled afresh, so no tree can be
// followed from one day to the next; nothing morphs between days. ──
const range = $("day"), play = $("play");
const kmDigits = (s) => s.replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[d]);
function dayLabel() {
    if (!days.length) return;
    const f = days[dayAt], n = dayAt + 1;
    const text = f.sample ? (lang() === "km" ? `ថ្ងៃទី ${kmDigits(String(n))}` : `Day ${n}`) : new Date(`${f.day}T12:00:00Z`).toLocaleDateString(lang() === "km" ? "km-KH" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    $("day-label").textContent = text;
    range.setAttribute("aria-valuetext", text);
    range.setAttribute("aria-label", lang() === "km" ? "ថ្ងៃ" : "Days");
}
function goDay(i) { dayAt = Math.max(0, Math.min(days.length - 1, i)); range.value = String(dayAt); file = days[dayAt]; words(); draw(false); }
range.addEventListener("input", () => { stop(); goDay(Number(range.value)); });
let timer = 0;
function stop() { clearInterval(timer); timer = 0; play.classList.remove("on"); }
play.addEventListener("click", () => {
    if (timer) return stop();
    if (dayAt >= days.length - 1) goDay(0);
    play.classList.add("on");
    timer = setInterval(() => { if (dayAt >= days.length - 1) stop(); else goDay(dayAt + 1); }, 700);
});

async function load() {
    const get = async (url) => { try { const r = await fetch(url, { cache: "no-cache" }); return r.ok ? await r.json() : null; } catch { return null; } };
    const want = source;
    days = []; dayAt = -1; $("timeline").hidden = true;
    const [today, history] = want === "imagined" ? await Promise.all([get(DATA_URL), get(HISTORY_URL)]) : [await get(REAL_URL), null];
    if (want !== source) return; // the viewer switched again while this was loading
    // ⛔ a real file is drawn only if it says it is real; a sample is drawn only as Imagined
    if (today && (want === "real") === !!today.sample) { file = null; words(); draw(true); return; }
    file = usable(today);
    const list = Array.isArray(history) ? history.map((f) => usable(f)) : [];
    if (file && list.length > 1 && list.every(Boolean)) {
        days = list; dayAt = days.length - 1; file = days[dayAt];
        range.max = String(days.length - 1); range.value = String(dayAt);
        $("timeline").hidden = false;
    }
    words();
    draw(true);
}

let t = 0;
addEventListener("resize", () => { cancelAnimationFrame(t); t = requestAnimationFrame(() => draw(false)); });
// The two bands can change height after the first measure (the fonts settle, the card opens, the language changes): measure again then,
// or the sky and the forest are fitted to bands that no longer exist. And the scene box itself: on a short phone the flat drawing makes
// the first screen taller, the 3D view takes over and the screen shrinks back, so a 3D frame fitted to the taller box was squeezed
// (found in real Safari at iOS 17 on an iPhone SE, 2026-11-30: Tonsay's stars under the title).
if ("ResizeObserver" in window) { const ro = new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(() => { draw(false); refit(); }); }); ro.observe(top); ro.observe(bot); ro.observe(box); }
still.addEventListener("change", () => draw(true));
document.addEventListener("langchange", words);
setInterval(() => draw(false), 5 * 60 * 1000); // the sun and the moon move with the viewer's clock
draw(true); // the scene first, then the families when the file arrives
load();

// Full screen. Where the browser lets an element go full screen (desktop, Android, iPad), it does; where it claims to but cannot
// (iPhone Safari), or refuses, the scene fills the window itself within 0.4 s, with the same button to come back. Escape leaves both.
const full = $("full"), fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
let pseudo = false;
function sync() { first.classList.toggle("is-full", pseudo || fsEl() === first); draw(true); }
function setPseudo(on) { pseudo = on; first.classList.toggle("is-pseudo", on); root.classList.toggle("no-scroll", on); sync(); }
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
$("share").addEventListener("click", async (e) => {
    const b = e.currentTarget, url = "https://humankind.333.eco/";
    try {
        if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url);
        b.classList.add("done"); setTimeout(() => b.classList.remove("done"), 1600);
    } catch { /* the person closed the sheet */ }
});
