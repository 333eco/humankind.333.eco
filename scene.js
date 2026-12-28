// The Forest of Humankind's scene: ONE pure function from (the day's file, the viewer's moment, a size) to an SVG string. The page,
// the drawings on demo.333.eco and the tests all run this same code. It reads nothing else: no clock of its own, no storage, no
// network. Everything in the picture that is not a tree or the undergrowth follows the CALENDAR and the viewer's own clock, never
// the data (a cloud sized by anything would publish a figure).
//
// What it will not draw, whatever the file says: a person, a name, a number, a map, a ranking (trees take their place from the
// file's shuffled order, never their size), a countdown, a goal, a share of anything, a shrinking tree, a pond or a puddle. (sig-ok: a negation in a comment, never rendered)

/** The B-Emblem, the brand's bistable heart (brand.333.eco emblem.path.txt; the same path as the page's wordmark, a test holds them
 *  equal). Every heart drawn here is this mark (/build Default 5): the Christmas lights are B-Emblems. Its ink box in the 24 × 24 frame is
 *  centered at (12.72, 11.28) and 18 wide (brand.json mark.geometry). */
export const EMBLEM = "M3.9743 20.0257L3.8824 18.0670C3.5430 11.1232 3.3167 6.5411 5.9896 3.8683C8.1675 1.6904 11.5899 1.6904 13.7678 3.8683C14.9981 5.0986 15.6062 6.8523 15.4719 8.5281C17.1477 8.3938 18.9014 9.0019 20.1317 10.2322C22.3096 12.4101 22.3096 15.8325 20.1317 18.0104C17.4589 20.6833 12.8768 20.4570 5.9260 20.1247L3.9743 20.0257Z";
export const EMBLEM_CENTER = [12.72, 11.28], EMBLEM_SIZE = 18;
/** The Tree of Humanity's size, from the published count of families alone: log-scaled, no top (founder 2026-11-30). */
export const humanityScale = (families) => 1 + 0.35 * Math.log10(1 + Math.max(0, families) / 10);
/** THE LOOK, one palette for the flat drawing and the 3D view, by the hour alone: the sky (top, middle, at the horizon), the hills (far,
 *  middle, near), the meadow (at the horizon, at the front), the glade the families stand in, the path, and the ink of words over the sky. */
export const LOOK = {
    night: { sky: ["#0a1136", "#1d2760", "#4a5596"], hills: ["#2f3d78", "#25406a", "#1f4f49"], meadow: ["#1f4f49", "#0e2a28"], glade: "#3f8067", path: "#8a7f63", sun: "#f6e7b8" },
    dawn: { sky: ["#a9cbef", "#f7d6c4", "#ffeac2"], hills: ["#c3b4cf", "#a9b7bd", "#a9cf8c"], meadow: ["#a9cf8c", "#5f9f68"], glade: "#dbe7a0", path: "#eed9aa", sun: "#ffcf7a" },
    day: { sky: ["#9ddcec", "#d2efe9", "#fdf3d3"], hills: ["#a7cdd4", "#8fc4b0", "#98d07f"], meadow: ["#98d07f", "#4f9e5e"], glade: "#c9e88f", path: "#f0dcab", sun: "#ffe28a" },
    dusk: { sky: ["#b7b4ea", "#f6bfae", "#ffdf9f"], hills: ["#b08fc0", "#9a8cb4", "#a3bb78"], meadow: ["#a3bb78", "#55905f"], glade: "#e6d98c", path: "#f0cf9c", sun: "#ffbf66" },
};
export const phaseOf = (hour) => (hour < 6 || hour >= 18 ? "night" : hour < 8.5 ? "dawn" : hour >= 16 ? "dusk" : "day");
/** A star is drawn only where no word is: below the title's band, or well to either side of it. By the screen alone. */
export const clearOfWords = (x, y, W, top) => y > top - 6 || Math.abs(x - W / 2) > Math.min(400, W * 0.62);
/** Three hills behind the meadow, each a list of [x, y] from left to right: the same hills on every day and over any forest (they read
 *  the screen alone), low on the right, where the moon rises. Far, middle, near. */
export function hills(W, horizon, span) {
    const bump = (u, at, w) => Math.exp(-(((u - at) / w) ** 2));
    const H = [(u) => 0.1 + 0.17 * bump(u, 0.17, 0.15) + 0.14 * bump(u, 0.5, 0.13) + 0.05 * bump(u, 0.93, 0.2), (u) => 0.05 + 0.1 * bump(u, 0.34, 0.14) + 0.07 * bump(u, 0.01, 0.12) + 0.05 * bump(u, 0.8, 0.16), (u) => 0.012 + 0.05 * bump(u, 0.66, 0.2) + 0.05 * bump(u, 0.12, 0.2)];
    const n = 48;
    return H.map((f) => Array.from({ length: n + 1 }, (_, i) => [(i / n) * W, horizon - span * f(i / n)]));
}
/** A B-Emblem light centered at (x, y), w px across. */
const emblemAt = (x, y, w, attrs) => { const k = w / EMBLEM_SIZE; return `<path ${attrs} d="${EMBLEM}" transform="translate(${f1(x - EMBLEM_CENTER[0] * k)} ${f1(y - EMBLEM_CENTER[1] * k)}) scale(${k.toFixed(4)})"/>`; };

// ⛔ No launch date lives here any more (2026-12-01, "Drop the date wording now"): a sample is drawn on any day, but only as Imagined and
// always under its note; page.js holds which mode draws which file.

/** Where the moon rises (founder 2026-12-01: "fix flat drawing"): near the sky's right edge, so Tonsay (left of it) and the Tree of Humanity
 *  (in the middle) keep apart; on a desktop (1024 px and up) further in, at 0.76 of the width (same day: "on desktop, move the moon more to
 *  the left"; the leftmost place measured where the imagined forest's tree keeps its full size at 1280 x 800). By the screen alone, never
 *  the data: the sky never knows the forest. world.js's backdrop takes the same x. */
export const moonX = (W, R) => (W >= 1024 ? W * 0.76 : W - R * 1.05 - Math.max(12, W * 0.04));

/** Tonsay™'s seven stars and the lines between them, in moon radii from the moon's center (y down): ears, head, back, haunch, paws. Left of
 *  the moon and clear of its bowl, drawn behind it, so the whole rabbit shows (founder 2026-11-30: "Move tonsay constellation behind the
 *  moon and to the left so that it's completely visible"; it hugged the bowl, its paws over it). One list for both renderers. */
export const TONSAY = {
    stars: [[-2.55, -1.15], [-2.05, -1.25], [-2.32, -0.12], [-3.1, 0.3], [-2.98, 1.22], [-1.82, 0.98], [-1.12, 1.1]],
    lines: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [2, 5], [5, 6]],
};

const SIZES = { "10-24": 0.5, "25-99": 0.64, "10-99": 0.57, "100-999": 0.8, "100+": 0.84, "1000+": 0.94 };
const GENS = { "2": 2, "3": 3, "4": 4, "5+": 5, "2-3": 0, "4+": 0 }; // 0 = a coarse band: a round crown, no layers to count
const COARSE_H = { "2-3": 2.5, "4+": 4.5 };
/** The seven stream colors, ruby to diamond (brand.333.eco `dist/tokens.json` gems; Tonsay's stars). */
const GEMS = ["#c8102e", "#e85d04", "#f0b429", "#00a36c", "#0f52ba", "#9966cc", "#f4f7ff"];

/** The file, or null if it may not be drawn: malformed. Nothing of an earlier day is kept. Whether a sample or a real file may be drawn
 *  is the mode's (page.js: a sample only as Imagined, a real file only as Real), never the date's since 2026-12-01. */
export function usable(file) {
    if (!file || file.v !== 1 || !Array.isArray(file.trees) || typeof file.sample !== "boolean") return null;
    for (const t of file.trees) if (!t || !(t.size in SIZES) || !(t.gen in GENS)) return null;
    for (const k of ["undergrowth", "families", "links"]) if (!Number.isInteger(file[k]) || file[k] < 0) return null;
    return file;
}

/** The viewer's moment, from their own local date and clock. Weather is chosen from the date alone. */
export function moment(d) {
    const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(), hour = d.getHours() + d.getMinutes() / 60;
    const jan7 = m === 1 && day === 7;
    return {
        key: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        hour,
        jan7,
        christmas: m === 12 || (m === 1 && day <= 7),
        drizzle: !jan7 && hash(`${y}-${m}-${day}`) % 5 === 0,
    };
}

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let h = hash(seed) || 1; return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 2 ** 32; }; }
const f1 = (n) => Math.round(n * 10) / 10;

/** How the forest is laid out: rows, trees per row, the horizon and the scene's height.
 *  Without `fit` (the drawings, the card): a height of its own for this width (a phone gets more, shorter rows).
 *  With `fit` = { H, top, bottom } (the page, full screen): the scene fills H; `top` and `bottom` are kept for the page's words, the sun,
 *  the moon and every tree stay clear of them, and the forest takes the trees-per-row that best fills the room it has. ⭐ If the trees
 *  need more room than the screen gives, the scene grows taller than H: a tree is never dropped or hidden to fit a screen. */
export function layout(n, W, fit) {
    if (!fit) {
        const perRow = Math.max(3, Math.min(n || 1, Math.floor(W / (W < 600 ? 76 : 112))));
        const rows = Math.max(1, Math.ceil(n / perRow));
        const sky = W < 600 ? 250 : Math.round(Math.min(300, W * 0.23));
        const room = Math.min(150, W / (perRow + 0.5));
        const rowH = Math.round(Math.max(72, Math.min(128, room * 0.9)));
        const H = sky + rows * rowH + 100;
        return { perRow, rows, sky, top: 0, rowH, room, H, forestTop: sky + 26, floor: H - 70, bots: H - 26 };
    }
    const top = Math.max(0, Math.round(fit.top || 0)), bottom = Math.max(0, Math.round(fit.bottom || 0)), Hs = Math.round(fit.H);
    const band = Math.round(Math.min(220, Math.max(120, Hs * 0.2))), sky = top + band, strip = 78;
    const area = Math.max(0, Hs - bottom - strip - sky - 26);
    let best = null;
    for (let per = 3; per <= Math.max(3, Math.min(n || 1, Math.floor(W / 44))); per++) {
        const rows = Math.max(1, Math.ceil(n / per)), room = Math.min(150, W / (per + 0.5));
        const score = Math.abs(Math.log(Math.max(1, area) / (rows * room * 0.8)));
        if (!best || score < best.score) best = { per, rows, room, score };
    }
    const { per: perRow, rows, room } = best;
    const rowH = Math.round(Math.max(room * 0.5, Math.min(room * 1.1, area / rows)));
    const H = Math.max(Hs, sky + 26 + rows * rowH + strip + bottom);
    const forestTop = H - bottom - strip - rows * rowH; // the forest sits on the ground; any spare ground is open meadow behind it
    return { perRow, rows, sky, top, rowH, room, H, forestTop, floor: H - bottom - 70, bots: H - bottom - 26 };
}

/** The scene. `m` = moment(), `still` = no motion (reduced motion, and the drawings). */
export function scene(file, m, W, o = {}) {
    const still = !!o.still;
    const trees = file ? file.trees : [];
    const L = layout(trees.length, W, o.H ? { H: o.H, top: o.top, bottom: o.bottom } : null), H = L.H, horizon = L.sky, span = horizon - L.top;
    const night = m.hour < 6 || m.hour >= 18, dawn = m.hour >= 6 && m.hour < 8.5, dusk = m.hour >= 16 && m.hour < 18;
    const grey = m.jan7 ? 0.55 : m.drizzle ? 0.28 : 0;
    const r = rng(`sky|${m.key}`);
    const out = [];
    const id = (s) => `foh-${s}`;

    // ── the sky ──
    const look = LOOK[phaseOf(m.hour)], sky = look.sky;
    out.push(`<defs><linearGradient id="${id("sky")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".7" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>`
        + `<linearGradient id="${id("ground")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${look.meadow[0]}"/><stop offset="1" stop-color="${look.meadow[1]}"/></linearGradient>`
        + `<linearGradient id="${id("mist")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[2]}" stop-opacity="0"/><stop offset="1" stop-color="${sky[2]}" stop-opacity="${night ? 0.3 : 0.6}"/></linearGradient>`
        + `<radialGradient id="${id("glow")}"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>`
        + `<radialGradient id="${id("lamp")}"><stop offset="0" stop-color="#ffd27a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`);
    out.push(`<rect data-kind="sky" width="${W}" height="${horizon + 40}" fill="url(#${id("sky")})"/>`); // the ground covers below; the sky never knows the forest's size

    if (night) {
        // Stars: the date's own, never data.
        const n = Math.round(W / 9);
        const s = [];
        for (let i = 0; i < n; i++) {
            const x = r() * W, y = r() * horizon * 0.92, sr = 0.6 + r() * 1.1, so = 0.45 + r() * 0.5;
            if (clearOfWords(x, y, W, L.top)) s.push(`<circle class="tw${i % 3}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(sr)}" fill="#fff" opacity="${f1(so)}"/>`);
        }
        out.push(`<g data-kind="star">${s.join("")}</g>`);
    } else {
        // The sun, awakening: on its arc by the viewer's hour, rising in the morning.
        const t = (m.hour - 6) / 12, sx = W * (0.08 + 0.84 * t), sy = L.top + span * (0.95 - 0.78 * Math.sin(Math.PI * t)), sr = Math.min(34, W * 0.045, span * 0.14);
        out.push(`<g data-kind="sun"><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr * 3.2)}" fill="url(#${id("glow")})"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr)}" fill="${look.sun}"/>`
            + (dawn ? Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<line x1="${f1(sx + Math.cos(a) * sr * 1.35)}" y1="${f1(sy + Math.sin(a) * sr * 1.35)}" x2="${f1(sx + Math.cos(a) * sr * 1.85)}" y2="${f1(sy + Math.sin(a) * sr * 1.85)}" stroke="#ffc46b" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`; }).join("") : "")
            + `</g>`);
    }
    // the hills, the same on every day and over any forest, a little mist at their feet
    hills(W, horizon + 6, span).forEach((pts, i) => out.push(`<path data-kind="sky" d="M-2 ${horizon + 40} L${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" ")} L${W + 2} ${horizon + 40} Z" fill="${look.hills[i]}"/>`));
    out.push(`<rect data-kind="sky" y="${f1(horizon - span * 0.2)}" width="${W}" height="${f1(span * 0.2 + 14)}" fill="url(#${id("mist")})"/>`);
    if (grey) out.push(`<rect width="${W}" height="${horizon + 24}" fill="#4a5568" opacity="${grey}"/>`);

    // Clouds: a few by the date, more and greyer on a wet day; they drift, and rain falls evenly from the whole sky.
    const clouds = m.jan7 ? 7 : m.drizzle ? 5 : 3;
    const cs = [];
    for (let i = 0; i < clouds; i++) {
        const cx = r() * W, at = r(), k = 0.7 + r() * 0.7, size = 44 * k * Math.max(0.8, W / 900), cy = L.top + Math.max(size + 4, span * (0.2 + at * 0.4)); // never over the words
        const tone = night ? (grey ? "#3b4160" : "#5d6aa8") : grey ? (m.jan7 ? "#a3aebd" : "#d3dbe4") : "#ffffff";
        cs.push(`<g class="drift d${i % 3}" data-kind="cloud" opacity="${night ? 0.75 : 0.92}">${cloud(cx, cy, size, tone)}</g>`);
    }
    out.push(`<g>${cs.join("")}</g>`);
    const moonR = Math.min(W < 600 ? 30 : 50, span * 0.2), mo = { cx: moonX(W, moonR), cy: L.top + span * 0.44, R: moonR };
    if (night) out.push(moon(mo.cx, mo.cy, mo.R, m.christmas));

    // ── the ground ──
    out.push(`<path d="M0 ${horizon + 14} Q ${W * 0.25} ${horizon - 6} ${W * 0.5} ${horizon + 6} T ${W} ${horizon + 2} V ${H} H 0 Z" data-kind="clearing" fill="url(#${id("ground")})"/>`);

    // ── the Tree of Humanity (founder 2026-11-30): in the middle, behind the families' rows; no family, the same over any forest ──
    const hs = humanityScale(file ? file.families : 0), hBase = L.forestTop + Math.min(L.rowH, 90) * 0.55, hW = Math.max(0, Math.min(humanityWidth(W, hBase, hs, mo, m.christmas), (hBase - L.top - (m.christmas ? 34 : 8)) / 0.97)); // and its crown never reaches the words
    out.push(humanityTree(W / 2, hBase, hW, night, m.christmas, Math.min(40, 7 + Math.round(7 * Math.log2(1 + (file ? file.families : 0) / 10)))));
    if (night && m.christmas) out.push(elfFlat(W / 2, hBase - hW * 0.95 * 1.02 + 1, Math.max(9, hW * 0.07))); // on its highest point, Christmas nights (the crown leaves it room all season, so the tree never changes size at dusk)

    // ── the forest: each tree in its own room, rows staggered, order from the file (never size) ──
    const rt = rng(`trees|${file ? file.day : ""}`);
    const lights = m.christmas;
    const rowsOut = [], gaps = [];
    for (let row = 0; row < L.rows; row++) {
        const items = trees.slice(row * L.perRow, (row + 1) * L.perRow);
        if (!items.length) continue;
        const depth = L.rows === 1 ? 1 : 0.72 + 0.28 * (row / (L.rows - 1));
        // Every room the same width, half a room of stagger on odd rows, so a tree (at most .92 of its room) never leaves the frame.
        const room = L.room, pad = (W - room * (L.perRow + 0.5)) / 2;
        const offset = pad + (row % 2 ? room * 0.5 : 0) + (L.perRow - items.length) * room / 2;
        const base = L.forestTop + (row + 1) * L.rowH - L.rowH * 0.18;
        const g = [];
        items.forEach((t, i) => g.push(tree(offset + (i + 0.5) * room, base, room * depth, t, rt, night, lights, still, i)));
        rowsOut.push(`<g>${g.join("")}</g>`);
        for (let i = 0; i + 1 < items.length; i++) gaps.push({ at: rowsOut.length, x: offset + (i + 1) * room, y: base, k: depth });
    }
    // Tonsay™ by day (founder 2026-12-01: "appear randomly inside the forest"): one still rabbit between two trees of a row, the rows in front
    // hiding it a little; which gap, from the date alone (the gaps follow how many trees there are, never their sizes). At night: the stars.
    if (!night && gaps.length) {
        const gp = gaps[Math.floor(rng(`tonsay|${m.key}`)() * gaps.length)];
        rowsOut.splice(gp.at, 0, rabbitFlat(gp.x, gp.y, gp.k));
    }
    out.push(rowsOut.join(""));

    // ── the undergrowth: the small families together, along the forest floor ──
    const u = file ? file.undergrowth : 0;
    const shrubs = Math.min(Math.round(W / 11), Math.round(Math.sqrt(u) * 3.2));
    const ru = rng(`under|${file ? file.day : ""}`), floor = L.floor;
    const ug = [];
    for (let i = 0; i < shrubs; i++) {
        const x = (i + 0.5) * (W / Math.max(1, shrubs)) + (ru() - 0.5) * 8, y = floor - 6 + ru() * 22, s = 7 + ru() * 7;
        ug.push(bush(x, y, s, night, ru()));
    }
    out.push(`<g data-kind="undergrowth">${ug.join("")}</g>`);

    // ── the B-Bots™: they tend the ground (a broom by day, a lantern by night), never a tree ──
    {
        const y = L.bots + 4, wave = (d) => `${f1(y + d)} C${f1(W * 0.25)} ${f1(y + d - 9)} ${f1(W * 0.3)} ${f1(y + d + 6)} ${f1(W * 0.5)} ${f1(y + d)} S${f1(W * 0.8)} ${f1(y + d - 7)} ${W + 12} ${f1(y + d + 2)}`;
        out.push(`<path data-kind="clearing" d="M-12 ${wave(0)}" fill="none" stroke="${look.path}" stroke-width="15" opacity="${night ? 0.45 : 0.85}"/>`);
        const rf = rng("flowers"), n = Math.round(W / 9), hues = ["#fff6e6", "#ffd05e", "#f58fae", "#c9a7f0", "#ff9a6b"], fl = [];
        for (let i = 0; i < n; i++) fl.push(`<circle cx="${f1((i + rf()) * (W / n))}" cy="${f1(y + (i % 2 ? 15 + rf() * 16 : -15 - rf() * 10))}" r="${f1(1.4 + rf() * 1.2)}" fill="${hues[i % 5]}"/>`);
        out.push(`<g data-kind="clearing" opacity="${night ? 0.5 : 1}">${fl.join("")}</g>`);
    }
    const bots = W < 600 ? 3 : 5, bg = [];
    for (let i = 0; i < bots; i++) bg.push(`<g class="walk w${i % 3}" data-kind="bot">${bot((i + 0.5) * (W / bots), L.bots, night)}</g>`);

    out.push(`<g>${bg.join("")}</g>`);

    // ── the rain: even over the whole scene, never heavier anywhere; it falls and is gone ──
    if (m.jan7 || m.drizzle) out.push(rain(W, H, m.jan7, r));

    const css = still ? "" : `<style>`
        + `.drift{animation:foh-drift 90s linear infinite alternate}.d1{animation-duration:120s}.d2{animation-duration:150s}`
        + `@keyframes foh-drift{to{transform:translateX(60px)}}`
        + `.walk{animation:foh-walk 26s ease-in-out infinite alternate}.w1{animation-duration:34s}.w2{animation-duration:41s}`
        + `@keyframes foh-walk{to{transform:translateX(70px)}}`
        + `.tw1{animation:foh-tw 3.2s ease-in-out infinite alternate}.tw2{animation:foh-tw 4.6s ease-in-out infinite alternate}`
        + `.tw3{animation:foh-tw 2.7s ease-in-out infinite alternate}.tw4{animation:foh-tw 3.9s ease-in-out infinite alternate}` // Tonsay's stars too (founder 2026-11-30)
        + `.lt{animation:foh-tw 2.4s ease-in-out infinite alternate}.lt.b{animation-delay:-1.2s}`
        + `@keyframes foh-tw{to{opacity:.35}}`
        + `.rain{animation:foh-rain 1.1s linear infinite}.rain.slow{animation-duration:2.6s}`
        + `@keyframes foh-rain{to{transform:translateY(${H}px)}}`
        + `@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${css}${out.join("")}</svg>`;
}

/** The Tree of Humanity's width: it grows with the families (humanityScale) up to the screen's cap, and its crown gives way where it
 *  would cover the moon and Tonsay (founder 2026-12-01: "fix flat drawing"; it rose over them on most screens), by day too, so it never
 *  changes size at dusk. The moon's place is the screen's (moonX), so this reads the data only through the tree, never the sky. The crown
 *  reaches 0.6 w left of center, 0.62 w right and 0.97 w above its base (humanityTree's blobs). */
function humanityWidth(W, base, hs, mo, elf) {
    const w = Math.min(W * 0.55, Math.min(W * 0.3, 250) * hs), gap = 8 + (elf ? 24 : 0), star = Math.max(3.2, mo.R * 0.1); // the tree elf's height too, in the season
    const left = mo.cx + Math.min(...TONSAY.stars.map(([a]) => a)) * mo.R - star;
    const bottom = mo.cy + Math.max(mo.R, ...TONSAY.stars.map(([, b]) => b * mo.R + star));
    return Math.max(0, Math.min(w, Math.max((left - gap - W / 2) / 0.62, (base - bottom - gap) / 0.97)));
}

/** The Tree of Humanity: a broad, many-crowned tree that stands for all the families together. Its size never reads the data. */
function humanityTree(cx, base, w, night, lights, nLights = 7) {
    const h = w * 0.95, trunk = night ? "#6b5243" : "#8a5f42", c1 = night ? "#33614c" : "#6d9e42", c2 = night ? "#42755a" : "#86b44d", c3 = night ? "#548a68" : "#a5cc5f";
    const blobs = [[0, 0.62, 0.5, 0.3, c1], [-0.3, 0.55, 0.3, 0.22, c1], [0.32, 0.56, 0.3, 0.22, c1], [-0.16, 0.74, 0.3, 0.2, c2], [0.18, 0.76, 0.28, 0.2, c2], [0, 0.86, 0.26, 0.16, c3]];
    let g = `<path d="M${f1(cx - w * 0.07)} ${f1(base)} C ${f1(cx - w * 0.05)} ${f1(base - h * 0.3)}, ${f1(cx - w * 0.03)} ${f1(base - h * 0.45)}, ${f1(cx)} ${f1(base - h * 0.55)} C ${f1(cx + w * 0.03)} ${f1(base - h * 0.45)}, ${f1(cx + w * 0.05)} ${f1(base - h * 0.3)}, ${f1(cx + w * 0.07)} ${f1(base)} Z" fill="${trunk}"/>`
        + `<path d="M${f1(cx)} ${f1(base - h * 0.28)} L${f1(cx - w * 0.2)} ${f1(base - h * 0.55)} M${f1(cx)} ${f1(base - h * 0.24)} L${f1(cx + w * 0.22)} ${f1(base - h * 0.55)}" stroke="${trunk}" stroke-width="${f1(w * 0.045)}" stroke-linecap="round" fill="none"/>`;
    g = shade(cx, base, w * 0.5, night) + g;
    for (const [dx, dy, rx, ry, c] of blobs) g += `<ellipse cx="${f1(cx + dx * w)}" cy="${f1(base - dy * h)}" rx="${f1(rx * w)}" ry="${f1(ry * h)}" fill="${c}"/>`;
    // its lights: more as more families join, on its crowns (each blob's ellipse), B-Emblems like every light
    if (lights) for (let k = 0; k < nLights; k++) {
        const [dx, dy, rx, ry] = blobs[k % blobs.length], a = k * 2.39996, f = 0.35 + ((k * 0.618) % 1) * 0.55;
        g += emblemAt(cx + (dx + Math.cos(a) * rx * f) * w, base - (dy + Math.sin(a) * ry * f) * h, 6, `class="lt${k % 2 ? " b" : ""}" fill="${["#ffd27a", "#ff8a8a", "#9fd3ff", "#ffe9a8"][k % 4]}"`);
    }
    return `<g class="humanity" data-kind="humanity">${g}</g>`;
}

/** A soft shade on the ground under a tree. */
const shade = (cx, base, r, night) => `<path d="M${f1(cx - r)} ${f1(base)} a${f1(r)} ${f1(r * 0.2)} 0 1 0 ${f1(r * 2)} 0 a${f1(r)} ${f1(r * 0.2)} 0 1 0 ${f1(-r * 2)} 0 Z" fill="${night ? "#06191c" : "#1d5a3c"}" opacity="${night ? 0.4 : 0.22}"/>`;
/** A cloud: overlapping circles on a flat base. */
function cloud(cx, cy, s, fill) {
    return `<g fill="${fill}"><ellipse cx="${f1(cx)}" cy="${f1(cy + s * 0.25)}" rx="${f1(s * 1.6)}" ry="${f1(s * 0.42)}"/><circle cx="${f1(cx - s * 0.6)}" cy="${f1(cy)}" r="${f1(s * 0.55)}"/><circle cx="${f1(cx + s * 0.1)}" cy="${f1(cy - s * 0.25)}" r="${f1(s * 0.75)}"/><circle cx="${f1(cx + s * 0.8)}" cy="${f1(cy + s * 0.05)}" r="${f1(s * 0.5)}"/></g>`;
}

/** One family's tree in its room: width from the size band, one layer of crown per generation (a coarse band: a round crown). */
function tree(cx, base, room, t, rt, night, lights, still, i) {
    const w = room * SIZES[t.size], layers = GENS[t.gen], hue = 104 + Math.round(rt() * 48), lit = night ? 0.78 : 1.12;
    const leaf = (k) => `hsl(${hue} ${Math.round(40 + k * 2)}% ${Math.round((34 + k * 6) * lit)}%)`;
    const th = w * 0.36, trunkH = th * 0.9, trunkW = Math.max(3, w * 0.1);
    const g = [shade(cx, base, w * 0.5, night) + `<rect x="${f1(cx - trunkW / 2)}" y="${f1(base - trunkH)}" width="${f1(trunkW)}" height="${f1(trunkH)}" rx="${f1(trunkW / 3)}" fill="${night ? "#6b5243" : "#8a5f42"}"/>`];
    const spots = [];
    if (layers) {
        for (let k = 0; k < layers; k++) {
            const lw = w * (1 - k * 0.14), y = base - trunkH - k * th * 0.72;
            g.push(`<ellipse cx="${f1(cx)}" cy="${f1(y - th * 0.3)}" rx="${f1(lw / 2)}" ry="${f1(th * 0.56)}" fill="${leaf(k)}"/>`);
            spots.push([cx - lw * 0.3, y - th * 0.18], [cx + lw * 0.28, y - th * 0.26]);
        }
    } else {
        const h = th * 0.72 * COARSE_H[t.gen] + th * 0.5, cy = base - trunkH - h / 2 + th * 0.2;
        g.push(`<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(w / 2)}" ry="${f1(h / 2)}" fill="${leaf(1)}"/><ellipse cx="${f1(cx - w * 0.12)}" cy="${f1(cy - h * 0.12)}" rx="${f1(w * 0.3)}" ry="${f1(h * 0.3)}" fill="${leaf(2)}"/>`);
        spots.push([cx - w * 0.3, cy], [cx + w * 0.25, cy - h * 0.2], [cx - w * 0.05, cy + h * 0.25], [cx + w * 0.2, cy + h * 0.15]);
    }
    // Christmas: the same seven lights on every tree, the same size and brightness, whatever the tree.
    if (lights) {
        const pick = spots.length >= 7 ? spots.slice(0, 7) : spots.concat(spots.map(([x, y]) => [x + w * 0.12, y + th * 0.12])).slice(0, 7);
        while (pick.length < 7) pick.push([cx + (pick.length - 3) * w * 0.08, base - trunkH - th * 0.2]);
        pick.forEach(([x, y], k) => g.push(emblemAt(x, y, 5.5, `class="lt${k % 2 ? " b" : ""}" fill="${["#ffd27a", "#ff8a8a", "#9fd3ff", "#ffe9a8"][k % 4]}"${night ? ` style="filter:drop-shadow(0 0 3px #ffd27a)"` : ""}`)));
    }
    return `<g class="tree" data-kind="tree" data-size="${t.size}" data-gen="${t.gen}">${g.join("")}</g>`;
}

function bush(x, y, s, night, v) {
    const c = night ? (v > 0.5 ? "#3a7a60" : "#316a54") : v > 0.5 ? "#79bf62" : "#5fae5a";
    return `<g fill="${c}"><circle cx="${f1(x - s * 0.5)}" cy="${f1(y)}" r="${f1(s * 0.6)}"/><circle cx="${f1(x + s * 0.4)}" cy="${f1(y + 1)}" r="${f1(s * 0.55)}"/><circle cx="${f1(x)}" cy="${f1(y - s * 0.35)}" r="${f1(s * 0.65)}"/></g>`;
}

/** A small round caretaker robot: a broom by day, a lantern by night. No heart is drawn on it. */
function bot(x, y, night) {
    const body = night ? "#c9cfdc" : "#eef1f7", trim = "#0f52ba";
    const tool = night
        ? `<circle cx="${f1(x + 15)}" cy="${f1(y - 14)}" r="22" fill="url(#foh-lamp)"/><line x1="${f1(x + 9)}" y1="${f1(y - 14)}" x2="${f1(x + 15)}" y2="${f1(y - 20)}" stroke="${trim}" stroke-width="2"/><rect x="${f1(x + 12)}" y="${f1(y - 20)}" width="7" height="9" rx="2" fill="#ffd27a"/>`
        : `<line x1="${f1(x + 9)}" y1="${f1(y - 12)}" x2="${f1(x + 20)}" y2="${f1(y + 7)}" stroke="#8a6a44" stroke-width="2.2" stroke-linecap="round"/><path d="M${f1(x + 16)} ${f1(y + 5)} l9 4 l-2 4 l-10 -3 z" fill="#c9a36a"/>`;
    return `<g>${tool}<rect x="${f1(x - 9)}" y="${f1(y - 14)}" width="18" height="16" rx="6" fill="${body}" stroke="${trim}" stroke-width="1.5"/>`
        + `<circle cx="${f1(x)}" cy="${f1(y - 20)}" r="8" fill="${body}" stroke="${trim}" stroke-width="1.5"/><circle cx="${f1(x - 3)}" cy="${f1(y - 21)}" r="1.4" fill="#16141c"/><circle cx="${f1(x + 3)}" cy="${f1(y - 21)}" r="1.4" fill="#16141c"/>`
        + `<line x1="${f1(x)}" y1="${f1(y - 28)}" x2="${f1(x)}" y2="${f1(y - 33)}" stroke="${trim}" stroke-width="1.5"/><circle cx="${f1(x)}" cy="${f1(y - 34)}" r="2" fill="#ffd27a"/>`
        + `<circle cx="${f1(x - 5)}" cy="${f1(y + 3)}" r="3" fill="#5b5766"/><circle cx="${f1(x + 5)}" cy="${f1(y + 3)}" r="3" fill="#5b5766"/></g>`;
}

/** The night moon: a mortar-shaped half-moon bowl, Tonsay™'s seven stars hugging it (mute, the sky form), and in the Christmas
 *  season the B-Elves™ peeking over its rim, ears bistable (an elf's to some, a rabbit's to others). */
function moon(cx, cy, R, christmas) {
    const bowl = `<path d="M${f1(cx - R)} ${f1(cy)} A ${f1(R)} ${f1(R)} 0 0 0 ${f1(cx + R)} ${f1(cy)} Z" fill="#f6e7b8"/><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(R)}" ry="${f1(R * 0.16)}" fill="#e9d293"/>`;
    const elves = christmas ? [-0.45, 0.45].map((k, i) => { // two: the third watches over the forest from the Tree of Humanity's top
        const ex = cx + k * R, ey = cy - R * 0.08, s = R * 0.17, tilt = (i - 1) * 8;
        return `<g transform="rotate(${tilt} ${f1(ex)} ${f1(ey)})"><ellipse cx="${f1(ex - s * 0.45)}" cy="${f1(ey - s * 1.7)}" rx="${f1(s * 0.26)}" ry="${f1(s * 0.95)}" fill="#dfe4ee" transform="rotate(-14 ${f1(ex - s * 0.45)} ${f1(ey - s * 1.7)})"/><ellipse cx="${f1(ex + s * 0.45)}" cy="${f1(ey - s * 1.7)}" rx="${f1(s * 0.26)}" ry="${f1(s * 0.95)}" fill="#dfe4ee" transform="rotate(14 ${f1(ex + s * 0.45)} ${f1(ey - s * 1.7)})"/>`
            + `<circle cx="${f1(ex)}" cy="${f1(ey - s * 0.5)}" r="${f1(s * 0.75)}" fill="#eef1f7"/><circle cx="${f1(ex - s * 0.26)}" cy="${f1(ey - s * 0.35)}" r="${f1(s * 0.13)}" fill="#16141c"/><circle cx="${f1(ex + s * 0.26)}" cy="${f1(ey - s * 0.35)}" r="${f1(s * 0.13)}" fill="#16141c"/></g>`;
    }).join("") : "";
    // Tonsay's stars (TONSAY): left of the moon, behind it, each twinkling at its own pace like the sky's. Ruby to diamond.
    const P = TONSAY.stars.map(([a, b]) => [cx + a * R, cy + b * R]);
    const lines = TONSAY.lines.map(([a, b]) => `<line x1="${f1(P[a][0])}" y1="${f1(P[a][1])}" x2="${f1(P[b][0])}" y2="${f1(P[b][1])}" stroke="#dfe4ff" stroke-width="1.3" opacity=".6"/>`).join("");
    const stars = P.map(([x, y], i) => `<circle class="tw${1 + (i % 4)}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(3.2, R * 0.1))}" fill="${GEMS[i]}" style="filter:drop-shadow(0 0 3px ${GEMS[i]})"/>`).join("");
    return `<g><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 2.1)}" fill="url(#foh-glow)" opacity=".35" data-kind="moon"/><g data-kind="tonsay">${lines}${stars}</g><g data-kind="elf">${elves}</g><g data-kind="moon">${bowl}</g></g>`;
}

/** The tree elf, flat (founder 2026-12-01: "B-Elf to appear at the topmost point of the tree of humanity, a tree elf watching over the
 *  entire forest"): a ruby coat, the moon elves' pale head and bistable ears, standing with its feet at (x, y); s = its size. */
function elfFlat(x, y, s) {
    const P = (n) => f1(n), ear = (dx, rot) => `<ellipse cx="${P(x + dx * s)}" cy="${P(y - s * 1.78)}" rx="${P(s * 0.11)}" ry="${P(s * 0.4)}" fill="#dfe4ee" transform="rotate(${rot} ${P(x + dx * s)} ${P(y - s * 1.45)})"/>`;
    return `<g data-kind="elf"><path d="M${P(x - s * 0.45)} ${P(y)} L${P(x)} ${P(y - s)} L${P(x + s * 0.45)} ${P(y)} Z" fill="#c8102e"/>`
        + ear(-0.2, -14) + ear(0.2, 14) + `<circle cx="${P(x)}" cy="${P(y - s * 1.15)}" r="${P(s * 0.38)}" fill="#eef1f7"/>`
        + `<circle cx="${P(x - s * 0.13)}" cy="${P(y - s * 1.17)}" r="${P(s * 0.05)}" fill="#16141c"/><circle cx="${P(x + s * 0.13)}" cy="${P(y - s * 1.17)}" r="${P(s * 0.05)}" fill="#16141c"/></g>`;
}

/** Tonsay™ on the ground, flat: the brand's fur form in a few shapes (pearl fur, pink inner ears, 3|3 whiskers), facing right, sitting at
 *  (x, y), scaled by the row's depth k. */
function rabbitFlat(x, y, k = 1) {
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k * 100) / 100})">${rabbitAt(0, 0)}</g>`;
}
function rabbitAt(x, y) {
    const fur = "#f4efe4", edge = "#cfc8bb", pink = "#f2b8c6", P = (n) => f1(n);
    const ear = (dx, rot) => `<ellipse cx="${P(x + dx)}" cy="${P(y - 27)}" rx="2.6" ry="7.5" fill="${fur}" stroke="${edge}" transform="rotate(${rot} ${P(x + dx)} ${P(y - 21)})"/><ellipse cx="${P(x + dx)}" cy="${P(y - 27)}" rx="1.2" ry="5.5" fill="${pink}" transform="rotate(${rot} ${P(x + dx)} ${P(y - 21)})"/>`;
    const whiskers = [-2, 0, 2].map((d) => `<line x1="${P(x + 13)}" y1="${P(y - 14)}" x2="${P(x + 20)}" y2="${P(y - 14 + d * 1.4)}" stroke="${edge}" stroke-width=".7"/>`).join("");
    return `<g data-kind="tonsayDay"><circle cx="${P(x - 13)}" cy="${P(y - 9)}" r="3.2" fill="${fur}" stroke="${edge}"/><ellipse cx="${P(x - 3)}" cy="${P(y - 8)}" rx="11" ry="8" fill="${fur}" stroke="${edge}"/>`
        + ear(5, -14) + ear(9, 6) + `<circle cx="${P(x + 7)}" cy="${P(y - 15)}" r="6.4" fill="${fur}" stroke="${edge}"/>`
        + `<circle cx="${P(x + 9.5)}" cy="${P(y - 16.5)}" r="1.1" fill="#16141c"/><circle cx="${P(x + 13)}" cy="${P(y - 14)}" r="1" fill="${pink}"/>${whiskers}</g>`;
}

/** Rain over the whole scene: a uniform grid, jittered, so no part of the forest gets more than another. */
function rain(W, H, heavy, r) {
    const gap = heavy ? 20 : 42, len = heavy ? 15 : 9, drops = [];
    for (let y = 0; y < H; y += gap) for (let x = (y / gap) % 2 ? gap / 2 : 0; x < W; x += gap) {
        const jx = x + (r() - 0.5) * gap * 0.6, jy = y + (r() - 0.5) * gap * 0.6;
        for (const dy of [0, -H]) drops.push(`<line x1="${f1(jx)}" y1="${f1(jy + dy)}" x2="${f1(jx - 2)}" y2="${f1(jy + dy + len)}"/>`);
    }
    return `<g class="rain${heavy ? "" : " slow"}" pointer-events="none" stroke="#dbe7f5" stroke-width="${heavy ? 1.6 : 1.1}" stroke-linecap="round" opacity="${heavy ? 0.7 : 0.55}">${drops.join("")}</g>`;
}

/** The day's facts in one sentence, for screen readers (the scene is decorative). Never a share, a goal or a countdown (sig-ok: a negation, never rendered). */
export function facts(file, lang) {
    if (!file) return lang === "km" ? "ព្រៃនៅថ្ងៃនេះ៖ មានតែមេឃ និងដី។" : "Today's forest: only the sky and the ground so far.";
    const km = lang === "km", n = (x) => (km ? kmDigits(x.toLocaleString("en-US")) : x.toLocaleString("en-US"));
    const few = (x) => (x === 0 ? (km ? "តិចជាងដប់" : "fewer than ten") : (km ? `ប្រហែល ${n(x)}` : `about ${n(x)}`));
    const pre = file.sample ? (km ? "គ្រួសារស្រមៃ៖ " : "Imagined: ") : "";
    return km
        ? `${pre}ព្រៃមានដើមឈើ ${n(file.trees.length)} ដើម និងគុម្ពោតព្រៃនៃគ្រួសារតូចៗ ${few(file.undergrowth)}។ តំណភ្ជាប់គ្រួសារដែលបានបញ្ជាក់ ${few(file.links)}។`
        : `${pre}The forest has ${n(file.trees.length)} ${file.trees.length === 1 ? "tree" : "trees"} and an undergrowth of ${few(file.undergrowth)} smaller families, from ${few(file.links)} confirmed family links.`;
}
const kmDigits = (s) => s.replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[d]);
