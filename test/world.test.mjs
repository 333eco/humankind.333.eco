// The 3D forest's rules, held on its pure model (world.js); the renderer (3d/main.js) only draws what this returns.
// Each guard was seen failing first: the sabotage is named per test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { world, sky, cells, backdrop, crownShape, humanityScale, tonsayHops, tonsayAt, elfRing, TONSAY_BAND, CROWN, CELL, LIGHT_R, LIGHTS_PER_TREE } from "../world.js";

const SAMPLE = JSON.parse(readFileSync(new URL("../forest.sample.json", import.meta.url), "utf8"));
const NOON = { key: "2026-11-29", hour: 12, jan7: false, christmas: false, drizzle: false };
const file = (trees, extra = {}) => ({ v: 1, day: "2026-11-29", sample: true, trees, undergrowth: 140, families: 170, links: 6070, ...extra });
const T = (size, gen) => ({ size, gen });

test("a tree's place never depends on its size: the same count on the same day puts trees in the same places, whatever their bands (sabotage: the biggest trees placed in the middle → caught)", () => {
    const small = file(Array.from({ length: 27 }, () => T("10-24", "2"))), mixed = SAMPLE, big = file(Array.from({ length: 27 }, () => T("1000+", "5+")));
    const at = (f) => world(f, NOON).trees.map((t) => [t.x, t.z]);
    assert.deepEqual(at(small), at(mixed));
    assert.deepEqual(at(big), at(mixed));
    // and another day moves them (the day's seed), so a family cannot be found by its place
    assert.notDeepEqual(at(mixed), at({ ...mixed, day: "2026-11-30" }));
});

test("no two trees touch, even when every family is in the largest band, and every tree stands inside the clearing (sabotage: cells at the largest crown's radius → caught)", () => {
    for (const f of [SAMPLE, file(Array.from({ length: 61 }, () => T("1000+", "5+"))), file([T("100+", "4+"), T("1000+", "2")])]) {
        const w = world(f, NOON);
        for (let i = 0; i < w.trees.length; i++) {
            const a = w.trees[i];
            assert.ok(Math.hypot(a.x, a.z) + a.crown <= w.clearing, "inside the clearing");
            for (let j = 0; j < i; j++) { const b = w.trees[j]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.crown + b.crown, `trees ${i} and ${j} touch`); }
        }
    }
    assert.ok(CELL >= 2 * Math.max(...Object.values(CROWN)));
    assert.equal(new Set(cells(37).map((c) => c.join())).size, 37, "every cell distinct");
});

test("the sky never reads the data: the same over any forest, any size, and over none (sabotage: more clouds over a bigger forest → caught)", () => {
    const moments = [NOON, { ...NOON, hour: 6.5 }, { ...NOON, hour: 22, christmas: true }, { ...NOON, key: "2027-01-07", jan7: true, christmas: true }, { ...NOON, drizzle: true }];
    for (const m of moments) {
        const s = world(file([T("10-24", "2")]), m).sky;
        for (const f of [SAMPLE, file(Array.from({ length: 90 }, () => T("1000+", "5+")), { undergrowth: 990 }), null]) assert.deepEqual(world(f, m).sky, s);
        assert.deepEqual(sky(m), s);
    }
});

test("the painted sky and the rain are never given the file, and the rain is even over every quarter of the screen (sabotage: rain on one half → caught)", () => {
    assert.equal(backdrop.length, 5, "backdrop(m, W, H, top, bottom): no file argument, so it cannot read the data");
    for (const m of [{ ...NOON, jan7: true }, { ...NOON, drizzle: true }]) for (const [W, H] of [[390, 740], [1280, 800]]) {
        const b = backdrop(m, W, H, 180, 130), q = [0, 0, 0, 0];
        for (const [x, y] of b.rain.drops) q[(x >= W / 2 ? 1 : 0) + (y >= H / 2 ? 2 : 0)]++;
        const mean = b.rain.drops.length / 4;
        for (const n of q) assert.ok(Math.abs(n - mean) / mean < 0.15, JSON.stringify(q));
    }
    assert.equal(backdrop(NOON, 390, 740, 180, 130).rain, null);
});

test("the sun, the moon with Tonsay and the B-Elves sit in the sky band, below the page's words and above the forest", () => {
    for (const [W, H, top, bottom] of [[375, 553, 180, 140], [390, 740, 180, 130], [1280, 800, 175, 120]]) {
        const day = backdrop({ ...NOON, hour: 9 }, W, H, top, bottom), night = backdrop({ ...NOON, hour: 22, christmas: true }, W, H, top, bottom);
        assert.ok(day.sun.y - day.sun.r >= top && day.sun.y + day.sun.r <= day.horizon, `${W}x${H}: the sun in the band`);
        assert.ok(night.moon.y - night.moon.r * 1.95 >= top && night.moon.y + night.moon.r <= night.horizon, `${W}x${H}: the moon and Tonsay's stars in the band`);
        assert.equal(night.elves, true);
        assert.ok(night.horizon <= H - bottom - 110, `${W}x${H}: room for the forest below the sky`);
    }
});

test("the Christmas lights: the same number on every family's tree, each ON its crown and facing out (sabotage: one light per generation → caught)", () => {
    const w = world(SAMPLE, { ...NOON, christmas: true });
    assert.equal(w.christmas, true);
    assert.equal(LIGHTS_PER_TREE, 12);
    for (const t of w.trees) {
        assert.equal(t.lights.length, LIGHTS_PER_TREE);
        for (const [x, y, z, nx, ny, nz] of t.lights) {
            assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-6, "a unit normal");
            assert.ok(nx * x + nz * z > 0, "facing out from the trunk");
            if (t.shape.tiers) {
                // on the drawn octagonal cone of some tier: between the facet's middle and its corner at that height
                const ok = t.shape.tiers.some((T) => { const u = (y - (T.cy - T.h / 2)) / T.h; if (u < -0.02 || u > 1.02) return false; const r = T.r * (1 - u), d = Math.hypot(x, z); return d >= r * Math.cos(Math.PI / 8) - 0.01 && d <= r + 0.05; });
                assert.ok(ok, `a light off its crown at ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`);
            } else {
                const R = t.shape.round, q = Math.hypot(x / R.r, (y - R.cy) / R.ry, z / R.r);
                assert.ok(q > 0.94 && q < 1.02, "a light off its round crown");
            }
        }
    }
    assert.equal(typeof LIGHT_R, "number");
    assert.equal(world(SAMPLE, NOON).christmas, false);
    assert.deepEqual(crownShape(1, 3, 3).tiers.length, 3);
});

test("the undergrowth grows outside the trees and the B-Bots walk a path outside it: they tend the ground, never a tree", () => {
    const w = world(SAMPLE, NOON);
    const outer = Math.max(...w.trees.map((t) => Math.hypot(t.x, t.z) + t.crown));
    for (const b of w.bushes) assert.ok(Math.hypot(b.x, b.z) - b.s > outer, "a bush among the trees");
    for (const b of w.bots) assert.ok(b.ring > Math.max(...w.bushes.map((x) => Math.hypot(x.x, x.z) + x.s)), "a robot in the forest");
    assert.equal(w.bushes.length, Math.round(Math.sqrt(SAMPLE.undergrowth) * 3.2), "the undergrowth as the flat drawing counts it");
});

test("a refused or missing file draws no family: no tree and no undergrowth, the sky and the robots only", () => {
    const w = world(null, NOON);
    assert.equal(w.trees.length, 0);
    assert.equal(w.bushes.length, 0);
    assert.equal(w.bots.length, 4);
    assert.ok(w.sky.sun);
});

test("night has the moon with Tonsay and, in the season, the B-Elves; day has the sun; both by the clock alone", () => {
    assert.ok(sky({ ...NOON, hour: 22 }).moon && !sky({ ...NOON, hour: 22 }).sun);
    assert.equal(sky({ ...NOON, hour: 22, christmas: true }).elves, true);
    assert.equal(sky({ ...NOON, hour: 22 }).elves, false);
    assert.equal(sky(NOON).elves, false, "the elves look down from the moon, at night");
    const east = sky({ ...NOON, hour: 7 }).sun.az, west = sky({ ...NOON, hour: 17 }).sun.az;
    assert.ok(east > west, "the sun crosses the sky with the viewer's hours");
});

test("the Tree of Humanity grows with the published total of families alone (never a family's bands), with no top, and never touches a family's tree (sabotage: sized by the trees' bands → caught)", () => {
    const H = (f) => { const h = world(f, NOON).humanity; return [h.x, h.z, h.crown, h.height, h.lights.length]; };
    // the same total, any trees: the same tree
    const ref = H(file([T("10-24", "2")]));
    for (const f of [SAMPLE, file(Array.from({ length: 40 }, () => T("1000+", "5+"))), file([])]) assert.deepEqual(H({ ...f, families: 170 }), ref);
    // more families, a bigger tree and more lights; on a log scale with no top
    const sizes = [0, 10, 100, 1000, 1e6, 1e9].map((n) => H(file([], { families: n })));
    for (let i = 1; i < sizes.length; i++) { assert.ok(sizes[i][2] > sizes[i - 1][2], "it grows"); assert.ok(sizes[i][4] >= sizes[i - 1][4], "its lights do not fall"); }
    assert.ok(humanityScale(1e12) > humanityScale(1e9), "no top");
    assert.deepEqual(H(null).slice(0, 2), [0, 0]);
    // never touching, even at a billion families among the largest family trees
    for (const n of [0, 170, 1e9]) {
        const w = world(file(Array.from({ length: 61 }, () => T("1000+", "5+")), { families: n }), NOON);
        for (const t of w.trees) assert.ok(Math.hypot(t.x, t.z) >= w.humanity.crown + t.crown, `families ${n}: a family's tree touches the Tree of Humanity`);
        for (const t of w.trees) assert.ok(Math.hypot(t.x, t.z) + t.crown <= w.clearing, "inside the clearing");
    }
    // its lights sit on its crowns' outer faces, never inside another crown
    const w = world(SAMPLE, { ...NOON, christmas: true });
    for (const [x, y, z] of w.humanity.lights) {
        const on = w.humanity.crowns.some(([cx, cy, cz, r]) => Math.abs(Math.hypot(x - cx, y - cy, z - cz) - r * 0.97) < 0.02);
        const inside = w.humanity.crowns.some(([cx, cy, cz, r]) => Math.hypot(x - cx, y - cy, z - cz) < r * 0.96);
        assert.ok(on && !inside, "a light of the Tree of Humanity off its crowns");
    }
});

test("Tonsay by day: one rabbit, by day only, its hops from the date alone (never the data), on the path or the meadow, never among the families or the bushes (sabotage: hops seeded by the file → caught)", () => {
    const night = { ...NOON, hour: 22 }, none = world(null, NOON), full = world(SAMPLE, NOON);
    assert.equal(world(SAMPLE, night).tonsay, null, "at night Tonsay is the seven stars");
    assert.ok(full.tonsay && none.tonsay, "by day, one rabbit with or without families");
    assert.deepEqual(full.tonsay.hops, none.tonsay.hops, "the same hops whatever the families");
    assert.deepEqual({ a0: full.tonsay.a0, hops: full.tonsay.hops }, tonsayHops(NOON), "the date's own hops");
    assert.equal(full.tonsay.a0, none.tonsay.a0, "the same start");
    assert.notDeepEqual(tonsayHops(NOON), tonsayHops({ ...NOON, key: "2026-11-30" }), "a new walk each day");
    assert.equal(full.tonsay.ring, full.path, "its ring is the B-Bots' path");
    for (const w of [full, none]) {
        const maxBush = Math.max(0, ...w.bushes.map((b) => Math.hypot(b.x, b.z) + b.s)), maxTree = Math.max(0, ...w.trees.map((t) => Math.hypot(t.x, t.z) + t.crown));
        for (const [, off] of w.tonsay.hops) {
            const r = w.tonsay.ring + off;
            assert.ok(off >= TONSAY_BAND[0] && off <= TONSAY_BAND[1], "inside its band");
            assert.ok(r - 0.5 > Math.max(maxBush, maxTree, w.clearing), `a hop at ${r.toFixed(2)} reaches the bushes or the trees`);
            assert.ok(r + 0.5 < w.path + 8, "inside the field");
        }
    }
    for (const w of [full, none]) for (let i = 1; i < w.tonsay.hops.length; i++) {
        const [x0, z0] = tonsayAt(w.tonsay, w.tonsay.ring, i - 1), [x1, z1] = tonsayAt(w.tonsay, w.tonsay.ring, i), d = Math.hypot(x1 - x0, z1 - z0);
        assert.ok(d > 0.3 && d < 2.4, `hop ${i} is ${d.toFixed(2)} long: a rabbit hops, it does not jump across the forest`);
    }
});

test("the B-Elves come down only on Christmas nights, to the meadow outside the path, never among the families or the bushes", () => {
    const xmas = { ...NOON, hour: 22, christmas: true };
    assert.equal(world(SAMPLE, { ...NOON, christmas: true }).elves, null, "not by day");
    assert.equal(world(SAMPLE, { ...NOON, hour: 22 }).elves, null, "not outside the season");
    for (const f of [SAMPLE, null]) {
        const w = world(f, xmas), maxBush = Math.max(0, ...w.bushes.map((b) => Math.hypot(b.x, b.z) + b.s)), maxTree = Math.max(0, ...w.trees.map((t) => Math.hypot(t.x, t.z) + t.crown));
        assert.equal(w.elves.n, 3);
        assert.equal(w.elves.ring, elfRing(w.path));
        assert.ok(w.elves.ring - 0.5 > Math.max(maxBush, maxTree, w.path + 0.5), "outside the bushes, the trees and the path's own width");
        assert.ok(w.elves.ring + 0.5 < w.path + 8, "inside the field");
    }
});
