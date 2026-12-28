// The Imagined / Real switch (founder 2026-11-30: "show a toggle to switch to made-up data (default is made-up data)").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../page.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the switch: Imagined first on every day, 7 January included (founder 2026-12-01: \"Keep it, Imagined first\"), Real beside it (sabotage: default Real → caught)", () => {
    assert.match(page, /let source = "imagined";/, "Imagined first, before and after the real forest's first day");
    assert.doesNotMatch(page, /\$\("source"\)\.hidden =/, "the switch never leaves");
    const notes = [...html.matchAll(/<p class="sample" id="(?:sample|real-note)"[^>]*>.*?<\/p>/g)].map((m) => m[0]).join("");
    assert.equal(notes.match(/<p class="sample"/g)?.length, 2, "the probe sees both notes");
    assert.doesNotMatch(notes, /January|មករា/, "no launch date in the notes (founder 2026-12-01: \"Drop the date wording now\"); the calendar's 7 January stays in the explanations");
    assert.doesNotMatch(page, /beforeReal|SAMPLE_UNTIL/, "and no date in the code that shows them");
    const sw = html.match(/<span class="seg ctl-seg" role="group" id="source">(.*?)<\/span>\n/)[1];
    assert.match(sw, /data-source="imagined" aria-pressed="true"/);
    assert.match(sw, /data-source="real" aria-pressed="false"/);
    assert.doesNotMatch(sw, /class="lbl/, "its words stay on a phone (the other controls' .lbl words are hidden there)");
});

test("each mode draws only its own kind of file: a sample never as Real, a real file never as Imagined", () => {
    assert.match(page, /if \(today && \(want === "real"\) === !!today\.sample\) \{ file = null;/);
    assert.match(page, /REAL_URL = "https:\/\/login\.333\.eco\/forest\.json"/, "Real reads login's published file (login SPEC §11.1)");
});

test("Real with no file yet says how the real forest grows, once, with no date, and never counts what is missing", () => {
    assert.match(html, /id="real-note" role="note" hidden><span data-l="en">The real forest grows as relatives confirm to one another how they are related\.<\/span>/);
    assert.match(page, /realNote\.hidden = !\(source === "real" && !file\);/);
});

test("open to search (founder 2026-12-01: \"lift it\"), and the two switches on a line of their own (founder 2026-12-01)", () => {
    assert.doesNotMatch(html, /<meta name="[a-z]+" content="noindex/i, "no crawler is told to stay out");
    assert.match(html, /<div class="first-ctl ctl-line">\n<span[^\n]*id="source">[^\n]*\n<span[^\n]*id="daynight">[^\n]*\n<\/div>\n<div class="first-ctl">\n<button[^>]*data-weather="drizzle"/,
        "Imagined/Real and Day/Night alone on one line, the weather and the rest on the next");
});

test("About this forest glides, and only when motion is welcome (founder 2026-12-01)", () => {
    const css = readFileSync(new URL("../forest.css", import.meta.url), "utf8");
    assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{ html \{ scroll-behavior: smooth; \} \}/);
    assert.doesNotMatch(css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[^}]*\}[^}]*\}/, ""), /scroll-behavior: smooth/, "never smooth outside that query");
});

test("the title's ink follows the sky's hour, never the device's theme (sabotage: color: var(--ink) on the band → caught)", () => {
    const css = readFileSync(new URL("../forest.css", import.meta.url), "utf8"), js = readFileSync(new URL("../page.js", import.meta.url), "utf8");
    const band = css.match(/\.first-top \{([^}]*)\}/)[1];
    assert.match(band, /color: #[0-9a-f]{6}/); assert.match(band, /pointer-events: none/);
    assert.match(css, /\.forest-first\[data-phase=night\] \.first-top \{ color: #fff; \}/);
    assert.match(css, /\.first-top header \{[^}]*color: var\(--ink\)/, "the bar keeps the theme's ink");
    assert.match(js, /first\.dataset\.phase = phaseOf\(m\.hour\)/);
});

test("the six cards hold a drawing each, with no text and no number in it, and every file the page asks for is published (sabotage: fonts left out of pages.yml → caught)", () => {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8"), yml = readFileSync(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
    const cards = [...html.matchAll(/<section class="room"><!--(\w+)-->(.*?)<!--\/\1-->/gs)];
    assert.deepEqual(cards.map((c) => c[1]), ["family", "undergrowth", "humanity", "sky", "tonsay", "bot"]);
    for (const [, k, svg] of cards) { assert.match(svg, /^<svg viewBox="0 0 380 230" aria-hidden="true">/, k); assert.doesNotMatch(svg, /<text|<title/, k); }
    assert.match(yml, /cp -r terms privacy fonts _site\//);
});
