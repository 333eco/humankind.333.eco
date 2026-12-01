// The deploy's own guards: every imagined day marked a sample (since 2026-12-01; until then a sample was refused from 7 January 2027),
// the shared files pinned to login's copies.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = (...paths) => spawnSync(process.execPath, [new URL("../scripts/check-sample.mjs", import.meta.url).pathname, ...paths], { encoding: "utf8" });

test("the deploy ships the imagined files on any day, and refuses an imagined day not marked a sample (founder 2026-12-01: \"Keep it, Imagined first\")", () => {
    assert.equal(run().status, 0, "today's files pass, with no clock in the check");
    const d = mkdtempSync(join(tmpdir(), "foh-")), bad = join(d, "forest.sample.json");
    writeFileSync(bad, JSON.stringify({ v: 1, day: "2026-12-01", sample: false, trees: [], undergrowth: 0, families: 0, links: 0 }));
    const r = run(bad);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /REFUSED/);
    writeFileSync(bad, JSON.stringify({ v: 1, day: "2026-12-01", sample: true, trees: [], undergrowth: 0, families: 0, links: 0 }));
    assert.equal(run(bad).status, 0, "CONTROL: the same day marked a sample passes");
});

test("the workflow runs the check BEFORE anything is uploaded", () => {
    const wf = readFileSync(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
    const check = wf.indexOf("scripts/check-sample.mjs"), upload = wf.indexOf("upload-pages-artifact");
    assert.ok(check > 0 && upload > check, "check-sample must come first");
});

// hb.css and theme.js are login.333.eco's, byte-identical (/build Default 20). Pinned here; compared with the sibling when it is there.
const PINS = { "hb.css": "3c0600989505e1614156dbe2c946ecd74be1746a0563cf7706fc9d41e8bfbf39", "theme.js": "b670fc65fee7cba52c01e0f4387e68e0985d68eba69d44ec25a449ef1e5749fe" };
test("the shared stylesheet and theme script are login's, byte for byte", () => {
    for (const [f, pin] of Object.entries(PINS)) {
        const ours = readFileSync(new URL(`../${f}`, import.meta.url));
        assert.equal(createHash("sha256").update(ours).digest("hex"), pin, `${f} drifted from its pin`);
        const sib = new URL(`../../login.333.eco/public/${f}`, import.meta.url);
        if (existsSync(sib)) assert.ok(ours.equals(readFileSync(sib)), `${f} differs from login.333.eco's; copy it and move the pin`);
    }
});

test("the imagined history is checked too (sabotage: the history skipped → caught)", () => {
    const src = readFileSync(new URL("../scripts/check-sample.mjs", import.meta.url), "utf8");
    assert.match(src, /forest\.history\.sample\.json/);
    const days = JSON.parse(readFileSync(new URL("../forest.history.sample.json", import.meta.url), "utf8"));
    assert.ok(days.length > 1 && days.every((d) => d.sample === true), "every imagined day is marked a sample");
});
