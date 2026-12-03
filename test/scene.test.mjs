// The forest's guards (login SPEC §11.3, §11.5, §11.7; MA A763). Each was seen failing first: the sabotage is named per test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scene, usable, moment, facts, layout, TONSAY, moonX } from "../scene.js";

const file = (trees, extra = {}) => ({ v: 1, day: "2026-11-29", sample: true, trees, undergrowth: 140, families: 170, links: 6070, ...extra });
const T = (size, gen) => ({ size, gen });
const SAMPLE = JSON.parse(readFileSync(new URL("../forest.sample.json", import.meta.url), "utf8"));
const NOON = { key: "2026-11-29", hour: 12, jan7: false, christmas: false, drizzle: false };

/** Each drawn tree: its trunk (x, width, base) and its crown's horizontal extent, in drawing order. */
function trees(svg) {
    return [...svg.matchAll(/<g class="tree"[^>]*>(.*?)<\/g>/g)].map(([, g]) => {
        const [, x, y, w, h] = g.match(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/).map(Number);
        const cx = x + w / 2;
        const half = Math.max(...[...g.matchAll(/<ellipse cx="([\d.-]+)" cy="[\d.-]+" rx="([\d.-]+)"/g)].map(([, ex, rx]) => Math.abs(Number(ex) - cx) + Number(rx)));
        const crown = Math.min(...[...g.matchAll(/<ellipse cx="[\d.-]+" cy="([\d.-]+)" rx="[\d.-]+" ry="([\d.-]+)"/g)].map(([, cy, ry]) => Number(cy) - Number(ry)));
        return { cx, base: y + h, crown, half, lights: [...g.matchAll(/class="lt/g)].length, lightR: [...g.matchAll(/class="lt[^"]*"[^>]*scale\(([\d.]+)\)/g)].map((m) => m[1]) };
    });
}

test("a sample stays drawable on 7 January 2027 and after (founder 2026-12-01, \"Keep it, Imagined first\"); which mode draws it is the page's (control: the 11/29 date refusal put back → caught)", () => {
    const f = file([T("10-24", "2")]);
    assert.ok(usable(f), "a sample is a well-formed file on any day");
    assert.ok(usable({ ...f, sample: false }), "so is a real one");
    assert.doesNotMatch(readFileSync(new URL("../scene.js", import.meta.url), "utf8"), /file\.sample && nowMs >= SAMPLE_UNTIL/, "the date no longer refuses a sample");
    // A refused or missing file: the page draws only the scene, no tree, no undergrowth, and the words say nothing about families.
    const svg = scene(null, NOON, 1280);
    assert.equal(trees(svg).length, 0);
    assert.doesNotMatch(facts(null, "en"), /famil/i);
});

test("a malformed file is refused whole (an unknown band, a missing count, a non-boolean sample)", () => {
    for (const bad of [file([T("5-9", "2")]), file([T("10-24", "1")]), { ...file([]), links: undefined }, { ...file([]), sample: "yes" }, { ...file([]), v: 2 }, null])
        assert.equal(usable(bad, 0), null, JSON.stringify(bad));
});

test("trees are drawn in the file's order, never re-ordered by size (sabotage: a sort by size in scene() → caught)", () => {
    const order = [T("10-24", "2"), T("1000+", "5+"), T("25-99", "3"), T("100-999", "4"), T("10-24", "3"), T("1000+", "2"), T("25-99", "4")];
    for (const trs of [order, order.slice().reverse()]) {
        const drawn = trees(scene(file(trs), NOON, 1280));
        const widthRank = (t) => ["10-24", "25-99", "10-99", "100-999", "100+", "1000+"].indexOf(t.size);
        // Within one row, a bigger size band is always a wider crown, so the drawn widths must follow the FILE's order of bands.
        const pairs = drawn.slice(1).map((d, i) => [Math.sign(d.half - drawn[i].half), Math.sign(widthRank(trs[i + 1]) - widthRank(trs[i]))]);
        for (const [a, b] of pairs) if (b !== 0) assert.equal(a, b, JSON.stringify(pairs));
    }
});

test("no two trees overlap, and none leaves the frame, at a phone's width and a desktop's (sabotage: crowns at 1.2 of their room → caught)", () => {
    for (const W of [320, 390, 768, 1280, 1920]) {
        const drawn = trees(scene(SAMPLE, NOON, W)), rows = new Map();
        for (const t of drawn) (rows.get(t.base) ?? rows.set(t.base, []).get(t.base)).push(t);
        for (const row of rows.values()) {
            row.sort((a, b) => a.cx - b.cx);
            for (let i = 0; i < row.length; i++) {
                assert.ok(row[i].cx - row[i].half >= 0 && row[i].cx + row[i].half <= W, `W=${W}: a tree leaves the frame`);
                if (i) assert.ok(row[i - 1].cx + row[i - 1].half <= row[i].cx - row[i].half + 0.2, `W=${W}: two trees overlap`);
            }
        }
        assert.equal(drawn.length, SAMPLE.trees.length, `W=${W}: one tree per family`);
    }
});

test("the weather and the sky never depend on the data (sabotage: clouds counted from the trees → caught)", () => {
    const a = file([T("10-24", "2"), T("10-24", "2"), T("10-24", "2")]), b = file([T("1000+", "5+"), T("100-999", "4"), T("1000+", "5+")], { undergrowth: 990, links: 99990 });
    const sky = (svg) => svg.slice(0, svg.indexOf("<path d=\"M0 ")).replace(/viewBox="[^"]*" width="\d+" height="\d+"|translateY\(\d+px\)/g, "");
    const rain = (svg) => (svg.match(/<g class="rain[\s\S]*?<\/g>/) || [""])[0];
    for (const m of [NOON, { ...NOON, hour: 22 }, { ...NOON, key: "2027-01-07", jan7: true, christmas: true }, { ...NOON, drizzle: true }]) {
        // The sky (sun, moon, stars, clouds) is the same over ANY forest, of any size or count, and over none.
        for (const other of [b, SAMPLE, file([T("25-99", "3"), T("25-99", "3"), T("25-99", "3"), T("25-99", "3"), T("25-99", "3")]), null])
            assert.equal(sky(scene(a, m, 1280)), sky(scene(other, m, 1280)), "sky, sun, moon, clouds");
        // Rain over a scene of the same height is the same rain, whatever its trees.
        assert.equal(rain(scene(a, m, 1280)), rain(scene(b, m, 1280)), "rain");
    }
});

test("the rain is even over the whole scene: every quarter of the width gets the same rain (sabotage: rain only over the left half → caught)", () => {
    for (const heavy of [true, false]) {
        const svg = scene(SAMPLE, { ...NOON, jan7: heavy, drizzle: !heavy, christmas: heavy }, 1280);
        const xs = [...(svg.match(/<g class="rain[\s\S]*?<\/g>/) || [""])[0].matchAll(/<line x1="([\d.-]+)"/g)].map((m) => Number(m[1]));
        assert.ok(xs.length > 50);
        const q = [0, 0, 0, 0];
        for (const x of xs) q[Math.min(3, Math.max(0, Math.floor(x / 320)))]++;
        const mean = xs.length / 4;
        for (const n of q) assert.ok(Math.abs(n - mean) / mean < 0.15, JSON.stringify(q));
    }
});

test("the Christmas lights: the same seven on every tree, the same size, whatever the family (sabotage: one light per generation → caught)", () => {
    const drawn = trees(scene(SAMPLE, { ...NOON, christmas: true }, 1280));
    assert.ok(drawn.length > 5);
    for (const t of drawn) { assert.equal(t.lights, 7); assert.equal(new Set(t.lightR).size, 1); assert.deepEqual(new Set(t.lightR), new Set(drawn[0].lightR)); }
    assert.ok(trees(scene(SAMPLE, NOON, 1280)).every((t) => t.lights === 0), "no lights outside the season");
});

test("the calendar: a downpour on 7 January, lights from 1 December through 7 January, a drizzle about one day in five", () => {
    const at = (s) => moment(new Date(`${s}T12:00:00`));
    assert.equal(at("2027-01-07").jan7, true);
    assert.equal(at("2027-01-07").christmas, true);
    assert.equal(at("2026-12-01").christmas, true);
    assert.equal(at("2026-11-30").christmas, false);
    assert.equal(at("2027-01-08").christmas, false);
    let wet = 0;
    for (let d = 0; d < 365; d++) wet += moment(new Date(2026, 0, 1 + d, 12)).drizzle ? 1 : 0;
    assert.ok(wet > 40 && wet < 110, `drizzle days in a year: ${wet}`);
    assert.match(scene(SAMPLE, at("2027-01-07"), 1280), /<g class="rain"/, "the 7 January downpour");
});

test("a still frame has no motion at all (reduced motion, and the drawings)", () => {
    const svg = scene(SAMPLE, { ...NOON, jan7: true, christmas: true, hour: 22 }, 1280, { still: true });
    assert.doesNotMatch(svg, /<style|animation|@keyframes/);
    assert.match(scene(SAMPLE, NOON, 1280), /prefers-reduced-motion:reduce/);
});

test("the words never state a share, a goal, a countdown or 8 billion; the picture holds no text", () => {
    for (const f of [SAMPLE, file([]), null]) for (const l of ["en", "km"]) {
        const s = facts(f, l);
        assert.doesNotMatch(s, /%|billion|goal|left|remaining|until|countdown|of humanity|ranking|largest|biggest/i, s);
    }
    assert.doesNotMatch(scene(SAMPLE, NOON, 1280), /<text/);
    assert.equal(layout(27, 390).perRow < layout(27, 1280).perRow, true);
});

test("the page keeps no earlier day's file: no storage of the file anywhere (sabotage: localStorage.setItem of the file → caught)", () => {
    const page = readFileSync(new URL("../page.js", import.meta.url), "utf8"), lang = readFileSync(new URL("../lang.js", import.meta.url), "utf8");
    const code = (s) => s.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(code(page), /localStorage|sessionStorage|indexedDB|caches\.|document\.cookie/);
    assert.deepEqual([...code(lang).matchAll(/localStorage\.(?:get|set)Item\("([^"]+)"/g)].map((m) => m[1]).sort(), ["lang", "lang"]);
});

// ── full screen (the page): the scene fills the screen, the words keep their bands, and no tree is ever dropped to fit ──
const SCREENS = [[375, 553, 190, 90], [390, 740, 200, 100], [430, 860, 230, 110], [768, 1000, 220, 100], [1280, 800, 210, 100], [1920, 1000, 220, 110], [320, 420, 200, 100]];
const svgH = (svg) => Number(svg.match(/viewBox="0 0 [\d.]+ ([\d.]+)"/)[1]);

test("full screen: every tree is drawn, none overlaps or leaves the frame, every crown clears the words at the top and every trunk the note at the bottom (sabotage: the top band or the bottom note ignored → caught)", () => {
    for (const [W, H, top, bottom] of SCREENS) for (const f of [SAMPLE, file([T("1000+", "5+"), T("1000+", "5+"), T("1000+", "5+"), T("100-999", "5+"), T("100-999", "5+"), T("100-999", "5+")])]) {
        const svg = scene(f, NOON, W, { H, top, bottom }), Hs = svgH(svg), drawn = trees(svg), rows = new Map();
        assert.equal(drawn.length, f.trees.length, `${W}x${H}: one tree per family`);
        assert.ok(Hs >= H, `${W}x${H}: the scene fills the screen`);
        for (const t of drawn) {
            assert.ok(t.crown >= top, `${W}x${H}: a crown under the words (${t.crown} < ${top})`);
            assert.ok(t.base <= Hs - bottom, `${W}x${H}: a trunk under the bottom note`);
            (rows.get(t.base) ?? rows.set(t.base, []).get(t.base)).push(t);
        }
        for (const row of rows.values()) {
            row.sort((a, b) => a.cx - b.cx);
            for (let i = 0; i < row.length; i++) {
                assert.ok(row[i].cx - row[i].half >= 0 && row[i].cx + row[i].half <= W, `${W}x${H}: a tree leaves the frame`);
                if (i) assert.ok(row[i - 1].cx + row[i - 1].half <= row[i].cx - row[i].half + 0.2, `${W}x${H}: two trees overlap`);
            }
        }
    }
});

test("full screen: a screen too small for the forest makes the scene taller, never the forest smaller than one tree per family", () => {
    const big = file(Array.from({ length: 60 }, (_, i) => T(["10-24", "25-99", "100-999"][i % 3], ["2", "3", "4"][i % 3])));
    const svg = scene(big, NOON, 320, { H: 420, top: 200, bottom: 100 });
    assert.ok(svgH(svg) > 420);
    assert.equal(trees(svg).length, 60);
});

test("full screen: the sun, the moon and Tonsay's stars stay clear of the words, and the sky still never knows the data", () => {
    for (const [W, H, top, bottom] of SCREENS) {
        const day = scene(SAMPLE, NOON, W, { H, top, bottom }), night = scene(SAMPLE, { ...NOON, hour: 22, christmas: true }, W, { H, top, bottom });
        const sun = day.match(/<circle cx="[\d.-]+" cy="([\d.-]+)" r="([\d.-]+)" fill="#ffe28a"/);
        assert.ok(Number(sun[1]) - Number(sun[2]) >= top, `${W}x${H}: the sun under the words`);
        const tonsay = [...night.matchAll(/<circle (?:class="[^"]*" )?cx="[\d.-]+" cy="([\d.-]+)" r="[\d.-]+" fill="#[0-9a-f]{6}" style="filter:drop-shadow/g)];
        assert.equal(tonsay.length, 7, `${W}x${H}: the probe sees all seven of Tonsay's stars`); // a class attribute once hid every star from this test
        for (const [, cy] of tonsay) assert.ok(Number(cy) >= top, `${W}x${H}: a star under the words`);
        const sky = (svg) => svg.slice(0, svg.indexOf('<path d="M0 ')).replace(/viewBox="[^"]*" width="\d+" height="\d+"|translateY\(\d+px\)/g, "");
        assert.equal(sky(scene(SAMPLE, NOON, W, { H, top, bottom })), sky(scene(null, NOON, W, { H, top, bottom })), `${W}x${H}: sky`);
    }
});

test("Tonsay: all seven stars left of the moon, clear of its bowl and behind it, wholly in the sky and on the screen, each twinkling (control: the old place, its paws over the bowl, fails)", () => {
    const clear = (pts) => pts.every(([a, b]) => a < -1 && (b < 0 || Math.hypot(a, b) > 1.15)); // the bowl is the moon's lower half (y down)
    assert.equal(clear([[-0.95, -1.75], [-0.45, -1.85], [-0.72, -0.72], [-1.5, -0.3], [-1.38, 0.62], [-0.22, 0.38], [0.48, 0.5]]), false, "control: the old place");
    assert.ok(clear(TONSAY.stars), "every star left of the moon and clear of its bowl");
    for (const [W, H, top, bottom] of SCREENS) {
        const night = scene(SAMPLE, { ...NOON, hour: 22, christmas: true }, W, { H, top, bottom });
        const ground = Number(night.match(/<path d="M0 ([\d.]+) Q/)[1]);
        const stars = [...night.match(/<g data-kind="tonsay">(.*?)<\/g>/)[1].matchAll(/<circle class="tw([1-4])" cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"/g)].map((m) => m.slice(2).map(Number));
        assert.equal(stars.length, 7, `${W}x${H}: seven stars, each with a twinkle`);
        for (const [x, y, r] of stars) {
            assert.ok(x - r >= 0 && x + r <= W, `${W}x${H}: a star off the screen at x ${x}`);
            assert.ok(y - r >= top && y + r <= ground - 14, `${W}x${H}: a star outside the sky at y ${y}`);
        }
        assert.ok(night.indexOf('<g data-kind="tonsay">') < night.indexOf('<g data-kind="moon">'), `${W}x${H}: drawn behind the moon's bowl`);
    }
});

test("flat: the Tree of Humanity's crown never covers the moon or Tonsay, on any screen, with or without families; the moon's place never reads the data (founder 2026-12-01: \"fix flat drawing\"; sabotage: the crown uncapped → caught)", () => {
    for (const f of [SAMPLE, null]) for (const [W, H, top, bottom] of SCREENS) {
        const svg = scene(f, { ...NOON, hour: 22, christmas: true }, W, { H, top, bottom });
        const blobs = [...svg.match(/<g class="humanity" data-kind="humanity">(.*?)<\/g>/)[1].matchAll(/<ellipse cx="([\d.-]+)" cy="([\d.-]+)" rx="([\d.-]+)" ry="([\d.-]+)"/g)].map((m) => m.slice(1).map(Number));
        const crown = { l: Math.min(...blobs.map(([x, , rx]) => x - rx)), r: Math.max(...blobs.map(([x, , rx]) => x + rx)), t: Math.min(...blobs.map(([, y, , ry]) => y - ry)) };
        const stars = [...svg.match(/<g data-kind="tonsay">(.*?)<\/g>/)[1].matchAll(/cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"/g)].map((m) => m.slice(1).map(Number));
        const [bx, by, bR] = svg.match(/<g data-kind="moon"><path d="M([\d.-]+) ([\d.-]+) A ([\d.-]+)/).slice(1).map(Number);
        const sky = { l: Math.min(...stars.map(([x, , r]) => x - r)), r: bx + 2 * bR, b: Math.max(by + bR, ...stars.map(([, y, r]) => y + r)) };
        assert.ok(sky.r < crown.l || sky.l > crown.r || sky.b < crown.t, `${f ? "families" : "none"} ${W}x${H}: the crown (${crown.l.toFixed(0)}..${crown.r.toFixed(0)}, top ${crown.t.toFixed(0)}) covers the moon or Tonsay (${sky.l.toFixed(0)}..${sky.r.toFixed(0)}, bottom ${sky.b.toFixed(0)})`);
        assert.ok(crown.r - crown.l > 40, `${W}x${H}: the Tree of Humanity is still a tree`);
    }
});

test("the moon's place: on a desktop at 0.76 of the width (founder 2026-12-01: \"on desktop, move the moon more to the left\"), on a phone or tablet near the right edge, by the screen alone", () => {
    for (const W of [1024, 1280, 1920]) assert.equal(moonX(W, 40), W * 0.76, `${W}: a desktop`);
    for (const W of [375, 768, 1023]) assert.ok(moonX(W, 30) > W * 0.8, `${W}: near the right edge`);
});

test("flat: Tonsay sits between two trees of a row by day only, one rabbit, its place from the date and the number of trees, never their sizes (founder 2026-12-01: \"appear randomly inside the forest\"; sabotage: placed by the file → caught)", () => {
    const r = (svg) => svg.match(/<g transform="translate\([^)]*\) scale\([^)]*\)"><g data-kind="tonsayDay">.*?<\/g><\/g>/g) || [];
    const big = { ...SAMPLE, trees: SAMPLE.trees.map(() => ({ size: "1000+", gen: "5+" })) }, small = { ...SAMPLE, trees: SAMPLE.trees.map(() => ({ size: "10-24", gen: "2" })) };
    for (const [W, H, top, bottom] of SCREENS) {
        const fit = { H, top, bottom };
        assert.equal(r(scene(SAMPLE, NOON, W, fit)).length, 1, `${W}x${H}: one rabbit by day`);
        assert.equal(r(scene(SAMPLE, { ...NOON, hour: 22 }, W, fit)).length, 0, `${W}x${H}: none at night (the seven stars instead)`);
        // across ten dates: one date's few gaps can coincide by chance (a sabotage seeded by the file once passed on a single date)
        for (let d = 1; d <= 10; d++) {
            const mm = { ...NOON, key: `2026-12-${String(d).padStart(2, "0")}` }, a = r(scene(big, mm, W, fit))[0];
            assert.equal(a, r(scene(small, mm, W, fit))[0], `${W}x${H} ${mm.key}: the same place whatever the trees' sizes`);
            assert.equal(a, r(scene(SAMPLE, mm, W, fit))[0], `${W}x${H} ${mm.key}: and for the sample's mix`);
            const [x] = a.match(/translate\(([\d.-]+) /).slice(1).map(Number);
            assert.ok(x > 0 && x < W, `${W}x${H}: on the screen`);
        }
    }
});

test("flat: on Christmas nights the tree elf stands on the Tree of Humanity's top and the moon keeps two; by day it is back on the moon (founder 2026-12-01)", () => {
    assert.equal((scene(SAMPLE, { ...NOON, christmas: true }, 1280, { H: 800, top: 210, bottom: 100 }).match(/data-kind="elf"/g) || []).length, 0, "not by day");
    for (const hour of [22, 3]) {
        const svg = scene(SAMPLE, { ...NOON, hour, christmas: true }, 1280, { H: 800, top: 210, bottom: 100 });
        assert.equal((svg.match(/<g data-kind="elf"><path/g) || []).length, 1, "one tree elf");
        const blobs = [...svg.match(/<g class="humanity" data-kind="humanity">(.*?)<\/g>/)[1].matchAll(/<ellipse cx="([\d.-]+)" cy="([\d.-]+)" rx="[\d.-]+" ry="([\d.-]+)"/g)].map((m) => m.slice(1).map(Number));
        const top = Math.min(...blobs.map(([, y, ry]) => y - ry)), [fx, fy] = svg.match(/<g data-kind="elf"><path d="M([\d.-]+) ([\d.-]+)/).slice(1).map(Number);
        assert.ok(Math.abs(fy - top) <= 2, `its feet on the crown's top (${fy} vs ${top})`);
        assert.ok(Math.abs(fx + 0 - 640) < 60, "over the middle");
    }
    assert.equal((scene(SAMPLE, NOON, 1280, { H: 800, top: 210, bottom: 100 }).match(/data-kind="elf"/g) || []).length, 0, "not outside the season");
    const night = scene(SAMPLE, { ...NOON, hour: 22, christmas: true }, 1280, { H: 800, top: 210, bottom: 100 });
    const moonGroup = night.match(/<g data-kind="tonsay">.*?<\/g><g data-kind="elf">(.*?)<\/g><g data-kind="moon">/)[1];
    assert.equal((moonGroup.match(/<g transform="rotate\(/g) || []).length, 2, "the moon keeps two; the third is on the tree");
});

test("every light is the B-Emblem, the same path as the page's wordmark (/build Default 5)", async () => {
    const { EMBLEM } = await import("../scene.js");
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    assert.ok(html.includes(`d="${EMBLEM}"`), "the wordmark's emblem and the lights' emblem are one path");
    const svg = scene(SAMPLE, { ...NOON, christmas: true }, 1280);
    assert.ok(svg.includes(`d="${EMBLEM}"`));
    assert.doesNotMatch(svg, /<circle class="lt/, "no round lights left");
});

test("today's real file, all zero (login's first scheduled file, 2026-12-03), draws only the Tree of Humanity at its smallest, and its words name no goal (MA A763; sabotage: usable() refusing a real file with no tree → caught)", async () => {
    const zero = { v: 1, day: "2026-12-03", sample: false, trees: [], undergrowth: 0, families: 0, links: 0 };
    const f = usable(zero);
    assert.ok(f, "an all-zero real file is a well-formed file, drawn under Real");
    const svg = scene(f, NOON, 1280);
    assert.equal(trees(svg).length, 0, "no family tree is drawn for no family");
    assert.equal([...svg.matchAll(/<g class="humanity"/g)].length, 1, "the symbolic Tree of Humanity is still there");
    const { world, humanityScale } = await import("../world.js");
    assert.equal(world(f, NOON).trees.length, 0, "the 3D forest has no family tree either");
    assert.equal(humanityScale(0), 1, "and the Tree of Humanity at its smallest");
    for (const lang of ["en", "km"]) {
        const words = facts(f, lang);
        assert.doesNotMatch(words, /Imagined|ស្រមៃ/, "a real file is never labeled imagined");
        assert.doesNotMatch(words, /billion|%|goal|until|left|remaining|ពាន់លាន/i, "never 8 billion, a share, a goal or a countdown"); // sig-ok: this line asserts the absence of a countdown
    }
});
