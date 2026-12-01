// The Imagined / Real switch (founder 2026-11-30: "show a toggle to switch to made-up data (default is made-up data)").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../page.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the switch: Imagined by default, Real beside it, and it leaves with the sample on 7 January (sabotage: default Real → caught)", () => {
    assert.match(page, /let source = offerImagined\(\) \? "imagined" : "real";/, "Imagined first, until the sample is refused");
    assert.match(page, /const offerImagined = \(\) => Date\.now\(\) < SAMPLE_UNTIL;/, "the same date the page refuses a sample");
    assert.match(page, /\$\("source"\)\.hidden = !offerImagined\(\);/, "the switch is hidden once there is no imagined forest to offer");
    const sw = html.match(/<span class="seg ctl-seg" role="group" id="source">(.*?)<\/span>\n/)[1];
    assert.match(sw, /data-source="imagined" aria-pressed="true"/);
    assert.match(sw, /data-source="real" aria-pressed="false"/);
    assert.doesNotMatch(sw, /class="lbl/, "its words stay on a phone (the other controls' .lbl words are hidden there)");
});

test("each mode draws only its own kind of file: a sample never as Real, a real file never as Imagined", () => {
    assert.match(page, /if \(today && \(want === "real"\) === !!today\.sample\) \{ file = null;/);
    assert.match(page, /REAL_URL = "https:\/\/login\.333\.eco\/forest\.json"/, "Real reads login's published file (login SPEC §11.1)");
});

test("Real before 7 January says when the real forest grows, once, and never counts what is missing", () => {
    assert.match(html, /id="real-note" role="note" hidden><span data-l="en">The real forest grows from 7 January\.<\/span>/);
    assert.match(page, /realNote\.hidden = !\(source === "real" && !file && offerImagined\(\)\);/);
});
