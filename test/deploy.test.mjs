// The deploy's own guards: the sample refused after the date (seen failing by FOH_NOW), the shared files pinned to login's copies.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

const run = (now) => spawnSync(process.execPath, [new URL("../scripts/check-sample.mjs", import.meta.url).pathname], { env: { ...process.env, FOH_NOW: now }, encoding: "utf8" });

test("the deploy refuses a sample from 7 January 2027 00:00 UTC, and only then", () => {
    assert.equal(run("2027-01-06T23:59:59Z").status, 0);
    const r = run("2027-01-07T00:00:00Z");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /REFUSED/);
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

test("the imagined history is refused from the date too (sabotage: the history skipped → caught)", () => {
    const src = readFileSync(new URL("../scripts/check-sample.mjs", import.meta.url), "utf8");
    assert.match(src, /forest\.history\.sample\.json/);
    const days = JSON.parse(readFileSync(new URL("../forest.history.sample.json", import.meta.url), "utf8"));
    assert.ok(days.length > 1 && days.every((d) => d.sample === true), "every imagined day is marked a sample");
    assert.equal(run("2027-01-07T00:00:00Z").status, 1);
});
