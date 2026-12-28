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
//  · the Tree of Humanity stands in the middle (founder 2026-11-30: "A symbolic tree, no family", then "make Tree of Humanity get bigger
//    as more join"): it stands for all the families together and is no one family; it grows with the PUBLISHED total of families only
//    (rounded down to 10), on a log scale with no top, so it is never a goal or a share; the middle rings it needs are kept free, so it
//    never touches a family's tree;
//  · Christmas lights: the same number on every family's tree (never brighter families, 11/29); only the Tree of Humanity's grow with the
//    total. Each light sits ON its crown (the crown's own geometry, below, is the one the renderer draws) and faces outward;
//  · Tonsay™ by day (founder 2026-12-01: "one furry Tonsay rabit that appears only during the day … children might enjoy trying to find it
//    and follow where it will hop to next", and "make Tonsay beam down from his constellation at dawn, and beam up to form his
//    constellation at dusk"; then "I want Tonsay to appear randomly inside the forest"): ONE rabbit, by day only (at night Tonsay is the
//    seven stars), popping up among the trees: its spots are the midpoints between neighboring cells, half a cell from both centers, so
//    clear of the largest crown whatever the bands (`tonsaySpots`: they depend on how many trees there are, never their sizes); which spot,
//    from the date and the clock's slot alone (`tonsaySpot`), never weighted by a family;
//  · the tree elf (same day: "B-Elf to appear at the topmost point of the tree of humanity, a tree elf watching over the entire forest"):
//    in the Christmas season one B-Elf™ stands on the Tree of Humanity's highest point (`world.treeElf`), which is no family; at night only
//    (same day: "make the B-Elf beam down from the moon at dusk and beam up to the moon at dawn": Tonsay's mirror, down at dusk, up at dawn).
import { moment, humanityScale, moonX, hills, clearOfWords } from "./scene.js";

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
/** Lights on every family's tree: the same number on each. */
export const LIGHTS_PER_TREE = 12;
/** The Tree of Humanity at scale 1: its trunk and its crowns ([x, y, z, radius] of each round crown, drawn as an icosahedron). */
export const HUMANITY_TRUNK = { r0: 0.4, r1: 0.66, h: 4.4 };
export const HUMANITY_CROWNS = [[0, 7.5, 0, 2.7], [-2.5, 6.5, 0.7, 2.0], [2.5, 6.6, -0.6, 2.05], [0.7, 6.3, 2.5, 1.95], [-0.8, 6.5, -2.5, 1.95], [-1.9, 7.7, -1.4, 1.7], [1.9, 7.8, 1.5, 1.7], [-1.2, 8.9, 1.0, 1.75], [1.2, 9.1, -0.9, 1.7], [0, 10.1, 0.1, 1.6]];
/** What makes the meadow a place, by the date alone and always the same number: wild flowers beyond the path and fireflies by night, each
 *  [angle, how far, tone], and the lamps beside the path. ⭐ meadow() is never given the file; world() only stands them around the clearing. */
export const LAMPS = 14, FLOWERS = 420, FIREFLIES = 46;
export function meadow(m) {
    const r = rng(`meadow|${m.key.slice(0, 7)}`), pick = (n) => Array.from({ length: n }, () => [r() * Math.PI * 2, r(), r()]);
    return { flowers: pick(FLOWERS), fireflies: pick(FIREFLIES), lamps: Array.from({ length: LAMPS }, (_, i) => ((i + 0.5) / LAMPS) * Math.PI * 2) };
}/** How big the Tree of Humanity is: from the published count of families alone, log-scaled, no top (one formula, in scene.js). */
export { humanityScale };
export const humanityLights = (families) => Math.min(200, LIGHTS_PER_TREE + Math.round(12 * Math.log2(1 + Math.max(0, families) / 10)));
/** A light's radius-on-surface for the octagonal cones the renderer draws (8 sides: a facet's middle is cos(π/8) of its corner). */
const FACET = Math.cos(Math.PI / 8);

/** A family tree's crown, exactly as drawn: layered cones (one per generation) or, for a coarse band, one round crown. */
export function crownShape(crown, layers, height) {
    if (layers) return { tiers: Array.from({ length: layers }, (_, k) => ({ r: crown * (1 - k * 0.14), h: crown * 1.05, cy: 1.1 + k * crown * 0.62 + crown * 0.5 })) };
    return { round: { r: crown, ry: (height - 1.1) / 2, cy: 1.1 + (height - 1.1) / 2 } };
}
/** `n` lights on a crown's surface, each [x, y, z, nx, ny, nz] from the tree's foot, spread round and up the crown; never by family. */
function lightsOn(shape, n) {
    const out = [];
    for (let j = 0; j < n; j++) {
        let u = [0.18, 0.42, 0.3, 0.55][j % 4];
        if (shape.tiers) {
            // below the top tier, the tier above overhangs everything past ~0.55 of its height: lights stay on the part that shows
            const ti = j % shape.tiers.length, T = shape.tiers[ti];
            if (ti < shape.tiers.length - 1) u = [0.06, 0.24, 0.14, 0.32][j % 4];
            const side = ((j * 3) % 8) + 0.5, th = (side / 8) * Math.PI * 2;
            const rr = T.r * (1 - u) * FACET, y = T.cy - T.h / 2 + u * T.h, dx = Math.sin(th), dz = Math.cos(th);
            const nl = Math.hypot(T.h, T.r * FACET), nx = (dx * T.h) / nl, ny = (T.r * FACET) / nl, nz = (dz * T.h) / nl;
            out.push([dx * rr + nx * 0.03, y + ny * 0.03, dz * rr + nz * 0.03, nx, ny, nz]);
        } else {
            const R = shape.round, a = (j / n) * Math.PI * 2 + 0.4, v = -0.55 + u * 1.6, cv = Math.sqrt(Math.max(0, 1 - v * v));
            const x = Math.sin(a) * cv * R.r * 0.97, z = Math.cos(a) * cv * R.r * 0.97, y = R.cy + v * R.ry * 0.97;
            const nx = Math.sin(a) * cv / R.r, ny = v / R.ry, nz = Math.cos(a) * cv / R.r, nl = Math.hypot(nx, ny, nz);
            out.push([x, y, z, nx / nl, ny / nl, nz / nl]);
        }
    }
    return out;
}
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
    // The Tree of Humanity, from the published total of families alone; the middle rings it needs are kept free of families.
    const families = file ? file.families : 0, hs = humanityScale(families);
    const hCrowns = HUMANITY_CROWNS.map(([x, y, z, rr]) => [x * hs, y * hs, z * hs, rr * hs]);
    const hReach = Math.max(...hCrowns.map(([x, , z, rr]) => Math.hypot(x, z) + rr)), hHeight = Math.max(...hCrowns.map(([, y, , rr]) => y + rr));
    const ringMin = (k) => (k === 1 ? CELL : k * CELL * Math.sqrt(3) / 2);
    let rings = 1; while (ringMin(rings) < hReach + 2.3 + 0.1) rings++;
    const reserved = 1 + 3 * rings * (rings - 1);
    // Which cell each tree takes: the day's seeded order of the cells, then the file's (already shuffled) order. Never its size.
    const grid = cells(trees.length + reserved).slice(reserved), r = rng(`cells|${day}|${trees.length}`);
    const order = grid.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const rh = rng(`hue|${day}`);
    const T = trees.map((t, i) => {
        const [x, z] = grid[order[i]], crown = CROWN[t.size], layers = LAYERS[t.gen];
        const height = layers ? 1.1 + layers * crown * 0.62 : 1.1 + COARSE_H[t.gen] * crown * 0.62;
        const shape = crownShape(crown, layers, height);
        return { x, z, crown, layers, coarse: !layers, height, hue: 105 + Math.round(rh() * 34), shape, lights: lightsOn(shape, LIGHTS_PER_TREE) };
    });
    const forestR = Math.max(hReach + 1.2, trees.length ? Math.max(...grid.map(([x, z]) => Math.hypot(x, z))) + CELL / 2 : 0);
    const clearing = forestR + 1.5;

    // The undergrowth: the small families together, in a ring just outside the trees (the same count rule as the flat drawing).
    const u = file ? file.undergrowth : 0, shrubs = Math.min(220, Math.round(Math.sqrt(u) * 3.2)), ru = rng(`under|${day}`);
    const bushes = Array.from({ length: shrubs }, (_, i) => { const a = ((i + 0.5) / Math.max(1, shrubs)) * Math.PI * 2 + (ru() - 0.5) * 0.05, rad = clearing + 0.6 + ru() * 2.4; return { x: Math.cos(a) * rad, z: Math.sin(a) * rad, s: 0.35 + ru() * 0.35, tone: ru() }; });
    const path = clearing + 4.6;
    const bots = Array.from({ length: 4 }, (_, i) => ({ ring: path, a0: (i / 4) * Math.PI * 2, speed: 0.018 + (i % 2) * 0.006 }));

    // Its lights: on the outer faces of its round crowns (never inside another crown), more as more families join.
    const hl = [], want = humanityLights(families);
    for (let i = 0; hl.length < want && i < want * 12; i++) {
        const c = hCrowns[i % hCrowns.length], a = i * 2.39996, v = -0.35 + ((i * 0.618) % 1) * 1.25, cv = Math.sqrt(Math.max(0, 1 - v * v));
        const n = [Math.sin(a) * cv, v, Math.cos(a) * cv], p = [c[0] + n[0] * c[3] * 0.97, c[1] + n[1] * c[3] * 0.97, c[2] + n[2] * c[3] * 0.97];
        if (hCrowns.some((o) => o !== c && Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) < o[3] * 0.98)) continue;
        hl.push([...p, ...n]);
    }
    const humanity = { x: 0, z: 0, scale: hs, crown: hReach, height: hHeight, crowns: hCrowns, trunk: { r0: HUMANITY_TRUNK.r0 * hs, r1: HUMANITY_TRUNK.r1 * hs, h: HUMANITY_TRUNK.h * hs }, lights: hl };
    const s = sky(m);
    const tonsay = s.night ? null : { spots: tonsaySpots(trees.length + reserved, hReach) };
    const top = hCrowns.reduce((a, c) => (c[1] + c[3] > a[1] + a[3] ? c : a));
    const treeElf = s.elves ? { x: top[0], y: top[1] + top[3], z: top[2] } : null; // Christmas nights: down at dusk, up at dawn
    return { clearing, path, trees: T, humanity, bushes, bots, sky: s, christmas: m.christmas, tonsay, treeElf, meadow: meadow(m) };
}

/** Tonsay's spots inside the forest: the midpoint of every two neighboring cells (a tree's or the Tree of Humanity's reserved ones),
 *  CELL / 2 from both centers, so 0.45 clear of the largest crown (2.3) whatever the bands, and outside the Tree of Humanity's reach. With
 *  no family's tree yet, a ring just outside that reach. They depend on how many cells there are, never on any tree's size. */
export function tonsaySpots(nCells, hReach) {
    const grid = cells(nCells), key = (x, z) => `${Math.round(x * 100)}|${Math.round(z * 100)}`, have = new Set(grid.map(([x, z]) => key(x, z)));
    const dirs = [[1, 0], [0.5, Math.sqrt(3) / 2], [-0.5, Math.sqrt(3) / 2]], out = [];
    for (const [x, z] of grid) for (const [dx, dz] of dirs) {
        const nx = x + dx * CELL, nz = z + dz * CELL;
        if (!have.has(key(nx, nz))) continue;
        const mx = (x + nx) / 2, mz = (z + nz) / 2;
        if (Math.hypot(mx, mz) > hReach + 0.6) out.push([mx, mz]);
    }
    if (out.length) return out;
    return Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * (hReach + 1.5), Math.sin(a) * (hReach + 1.5)]; });
}
/** Which of the spots Tonsay sits at in the clock's slot (a slot = TONSAY_SLOT seconds): from the date and the slot alone. */
export const TONSAY_SLOT = 14;
export const tonsaySpot = (m, slot, n) => Math.floor(rng(`tonsay|${m.key}|${slot}`)() * n);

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
    const moon = s.moon ? { x: moonX(W, moonR), y: top + span * 0.5, r: moonR } : null; // the flat drawing's x (scene.js moonX), so the 3D view never moves it
    const stars = s.night ? Array.from({ length: Math.round(W / 6) }, () => [r() * W, r() * horizon, 0.6 + r() * 1.2]).filter(([x, y]) => clearOfWords(x, y, W, top)) : [];
    const clouds = s.clouds.map(() => ({ x: r() * W, y: top + span * (0.3 + r() * 0.4), k: (0.7 + r() * 0.7) * Math.max(0.8, W / 900) }));
    let rain = null;
    if (m.jan7 || m.drizzle) {
        const gap = m.jan7 ? 20 : 42, rr = rng(`rain|${m.key}`), drops = [];
        for (let y = 0; y < H; y += gap) for (let x = (y / gap) % 2 ? gap / 2 : 0; x < W; x += gap) drops.push([x + (rr() - 0.5) * gap * 0.6, y + (rr() - 0.5) * gap * 0.6]);
        rain = { heavy: m.jan7, drops, len: m.jan7 ? 15 : 9 };
    }
    return { horizon, hills: hills(W, horizon, span), sun, moon, elves: s.elves, stars, clouds, rain, phase: s.phase, grey: s.grey, night: s.night };
}
