// The Forest of Humankind in 3D: ONE pure function from (the day's file, the viewer's moment) to the world the WebGL renderer draws
// (3d/main.js). No clock, storage, network or GPU here, so every rule is a test (test/world.test.mjs) that runs without a browser.
//
// The rules, as properties of this model:
//  · each tree has its own room: the forest is a hex grid of equal cells, each wider than the LARGEST crown, so no two trees can touch
//    whatever their bands; a tree's cell comes from the day's seed and its place in the file, never from its size (positions depend
//    only on how many trees there are and the day);
//  · the sky (sun, moon, Tonsay's stars, the B-Elves, stars, clouds) and the weather follow the calendar and the viewer's clock; they
//    never read the data, and they sit on a dome of a fixed size, so a bigger forest changes nothing above it;
//  · the rain is even over the whole screen (backdrop(), which is never given the file); the Christmas lights are the same seven on every tree;
//  · the B-Bots walk a path outside the forest: they tend the ground, never a tree;
//  · the Tree of Humanity stands in the middle cell (founder 2026-11-30: "A symbolic tree, no family"): it stands for all the families
//    together, is no one family, and is the same tree over any forest; it never grows with the numbers.
import { moment } from "./scene.js";

export { moment };
/** Crown radius by size band (coarse bands between their two). */
export const CROWN = { "10-24": 0.95, "25-99": 1.3, "10-99": 1.12, "100-999": 1.75, "100+": 1.9, "1000+": 2.3 };
/** Layers of crown by generation band (0 = a coarse band: one round crown, no layers to count). */
export const LAYERS = { "2": 2, "3": 3, "4": 4, "5+": 5, "2-3": 0, "4+": 0 };
const COARSE_H = { "2-3": 2.5, "4+": 4.5 };
/** The cell: the largest crown's diameter and a gap. */
export const CELL = 2 * 2.3 + 0.9;
export const DOME = 400;
export const LIGHT_R = 0.24;
/** The Tree of Humanity: one size always (crown + the largest family crown fits inside one cell, so it touches no tree around it). */
export const HUMANITY = { x: 0, z: 0, crown: 3.1, height: 13 };
/** The seven stream colors, ruby to diamond (brand.333.eco gems): Tonsay's stars. */
export const GEMS = ["#c8102e", "#e85d04", "#f0b429", "#00a36c", "#0f52ba", "#9966cc", "#f4f7ff"];

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let h = hash(seed) || 1; return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 2 ** 32; }; }

/** The centers of the `n` hex cells nearest the middle (a round clearing), spacing CELL. Depends on n alone. */
export function cells(n) {
    const out = [];
    for (let ring = 0; out.length < n; ring++) {
        if (ring === 0) { out.push([0, 0]); continue; }
        // the six corners of the ring, then the cells along each side
        const dirs = [[1, 0], [0.5, Math.sqrt(3) / 2], [-0.5, Math.sqrt(3) / 2], [-1, 0], [-0.5, -Math.sqrt(3) / 2], [0.5, -Math.sqrt(3) / 2]];
        for (let side = 0; side < 6; side++) {
            const [ax, az] = dirs[side], [bx, bz] = dirs[(side + 2) % 6];
            for (let k = 0; k < ring; k++) out.push([(ax * ring + bx * k) * CELL, (az * ring + bz * k) * CELL]);
        }
    }
    return out.slice(0, n);
}

/** The world for this file and moment. `file` = usable(...) or null (a refused or missing file: the scene, and nothing about families). */
export function world(file, m) {
    const trees = file ? file.trees : [], day = file ? file.day : "";
    // Which cell each tree takes: the day's seeded order of the cells, then the file's (already shuffled) order. Never its size.
    const grid = cells(trees.length + 1).slice(1), r = rng(`cells|${day}|${trees.length}`); // the middle cell is the Tree of Humanity's
    const order = grid.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const rh = rng(`hue|${day}`);
    const T = trees.map((t, i) => {
        const [x, z] = grid[order[i]], crown = CROWN[t.size], layers = LAYERS[t.gen];
        const height = layers ? 1.1 + layers * crown * 0.62 : 1.1 + COARSE_H[t.gen] * crown * 0.62;
        // seven lights, the same on every tree: around the crown at fixed fractions of its height and radius
        const lights = Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2 + 0.4, f = 0.25 + (k % 3) * 0.22; return [Math.cos(a) * crown * (1 - f * 0.55), 1.1 + (height - 1.1) * f, Math.sin(a) * crown * (1 - f * 0.55)]; });
        return { x, z, crown, layers, coarse: !layers, height, hue: 105 + Math.round(rh() * 34), lights };
    });
    const forestR = Math.max(HUMANITY.crown + 1.2, trees.length ? Math.max(...grid.map(([x, z]) => Math.hypot(x, z))) + CELL / 2 : 0);
    const clearing = forestR + 1.5;

    // The undergrowth: the small families together, in a ring just outside the trees (the same count rule as the flat drawing).
    const u = file ? file.undergrowth : 0, shrubs = Math.min(220, Math.round(Math.sqrt(u) * 3.2)), ru = rng(`under|${day}`);
    const bushes = Array.from({ length: shrubs }, (_, i) => { const a = ((i + 0.5) / Math.max(1, shrubs)) * Math.PI * 2 + (ru() - 0.5) * 0.05, rad = clearing + 0.6 + ru() * 2.4; return { x: Math.cos(a) * rad, z: Math.sin(a) * rad, s: 0.35 + ru() * 0.35, tone: ru() }; });
    const path = clearing + 4.6;
    const bots = Array.from({ length: 4 }, (_, i) => ({ ring: path, a0: (i / 4) * Math.PI * 2, speed: 0.018 + (i % 2) * 0.006 }));

    const humanity = { ...HUMANITY, lights: Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2 + 0.4, f = 0.3 + (k % 3) * 0.2; return [Math.cos(a) * HUMANITY.crown * 0.92, 2.4 + (HUMANITY.height - 2.4) * f, Math.sin(a) * HUMANITY.crown * 0.92]; }) };
    return { clearing, path, trees: T, humanity, bushes, bots, sky: sky(m), christmas: m.christmas };
}

/** Everything above the ground. Reads the moment alone. */
export function sky(m) {
    const h = m.hour, night = h < 6 || h >= 18, phase = night ? "night" : h < 8.5 ? "dawn" : h >= 16 ? "dusk" : "day";
    const r = rng(`sky|${m.key}`);
    const t = (h - 6) / 12;
    const sun = night ? null : { az: Math.PI * (0.92 - 0.84 * t), el: Math.max(0.06, Math.sin(Math.PI * t) * 1.05) };
    const moon = night ? { az: Math.PI * 0.32, el: 0.42 } : null;
    const stars = night ? Array.from({ length: 420 }, () => [r() * Math.PI * 2, 0.05 + Math.asin(r()) * 0.95, 0.6 + r() * 1.4]) : [];
    const grey = m.jan7 ? 0.55 : m.drizzle ? 0.28 : 0;
    const clouds = Array.from({ length: m.jan7 ? 12 : m.drizzle ? 8 : 5 }, () => ({ az: r() * Math.PI * 2, el: 0.18 + r() * 0.3, scale: 0.8 + r() * 0.8, dark: !!grey }));
    return { phase, night, sun, moon, stars, clouds, grey, elves: night && m.christmas, dome: DOME };
}

/** The painted layer behind and in front of the 3D forest, in screen pixels: the sky band (sun, moon with Tonsay, B-Elves, clouds,
 *  stars) and the rain over the whole screen. ⭐ It is never given the file, so it cannot depend on the data: it reads the moment, the
 *  screen and the page's two bands. The sky band ends at `horizon`; the renderer fits the forest below it. */
export function backdrop(m, W, H, top, bottom) {
    const s = sky(m), free = Math.max(1, H - top - bottom), horizon = Math.round(top + Math.max(110, Math.min(230, free * 0.36))), span = horizon - top;
    const r = rng(`sky|${m.key}`);
    const t = (m.hour - 6) / 12;
    const sun = s.sun ? { x: W * (0.08 + 0.84 * t), y: top + span * (0.92 - 0.72 * Math.sin(Math.PI * t)), r: Math.min(34, W * 0.045, span * 0.14) } : null;
    const moonR = Math.min(W < 600 ? 30 : 46, span * 0.2);
    const moon = s.moon ? { x: W * (W < 600 ? 0.68 : 0.72), y: top + span * 0.5, r: moonR } : null;
    const stars = s.night ? Array.from({ length: Math.round(W / 6) }, () => [r() * W, r() * horizon, 0.6 + r() * 1.2]) : [];
    const clouds = s.clouds.map(() => ({ x: r() * W, y: top + span * (0.12 + r() * 0.5), k: (0.7 + r() * 0.7) * Math.max(0.8, W / 900) }));
    let rain = null;
    if (m.jan7 || m.drizzle) {
        const gap = m.jan7 ? 20 : 42, rr = rng(`rain|${m.key}`), drops = [];
        for (let y = 0; y < H; y += gap) for (let x = (y / gap) % 2 ? gap / 2 : 0; x < W; x += gap) drops.push([x + (rr() - 0.5) * gap * 0.6, y + (rr() - 0.5) * gap * 0.6]);
        rain = { heavy: m.jan7, drops, len: m.jan7 ? 15 : 9 };
    }
    return { horizon, sun, moon, elves: s.elves, stars, clouds, rain, phase: s.phase, grey: s.grey, night: s.night };
}
