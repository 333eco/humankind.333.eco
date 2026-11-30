#!/usr/bin/env node
// The deploy refuses a sample file from 7 January 2027 00:00 UTC (login SPEC §11.5 + §11.7): the FIRST step of the Pages workflow,
// so nothing is deployed after that date while forest.sample.json still says "sample": true. FOH_NOW (ISO or ms) stands in for the
// clock in tests only.
import { existsSync, readFileSync } from "node:fs";
import { SAMPLE_UNTIL } from "../scene.js";

const raw = process.env.FOH_NOW, now = raw ? (/^\d+$/.test(raw) ? Number(raw) : Date.parse(raw)) : Date.now();
if (!Number.isFinite(now)) { console.error("check-sample: FOH_NOW is not a time"); process.exit(2); }
const path = new URL("../forest.sample.json", import.meta.url);
if (!existsSync(path)) { console.log("check-sample: no sample file: ok"); process.exit(0); }
const file = JSON.parse(readFileSync(path, "utf8"));
if (file.sample === true && now >= SAMPLE_UNTIL) {
    console.error("check-sample: REFUSED. forest.sample.json is a sample and it is on or after 7 January 2027 (UTC): delete it and point page.js at login.333.eco/forest.json.");
    process.exit(1);
}
console.log(`check-sample: ok (${file.sample ? "a sample, before 7 January 2027" : "not a sample"})`);
