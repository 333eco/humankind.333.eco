#!/usr/bin/env node
// The deploy refuses a sample file from 7 January 2027 00:00 UTC (login SPEC §11.5 + §11.7): the FIRST step of the Pages workflow,
// so nothing is deployed after that date while forest.sample.json still says "sample": true. FOH_NOW (ISO or ms) stands in for the
// clock in tests only.
import { existsSync, readFileSync } from "node:fs";
import { SAMPLE_UNTIL } from "../scene.js";

const raw = process.env.FOH_NOW, now = raw ? (/^\d+$/.test(raw) ? Number(raw) : Date.parse(raw)) : Date.now();
if (!Number.isFinite(now)) { console.error("check-sample: FOH_NOW is not a time"); process.exit(2); }
// The day's sample AND the imagined history (the timeline's days): every file marked a sample is refused from the date.
let samples = 0;
for (const name of ["forest.sample.json", "forest.history.sample.json"]) {
    const path = new URL(`../${name}`, import.meta.url);
    if (!existsSync(path)) continue;
    const data = JSON.parse(readFileSync(path, "utf8"));
    for (const file of Array.isArray(data) ? data : [data]) if (file && file.sample === true) samples++;
    if (samples && now >= SAMPLE_UNTIL) {
        console.error(`check-sample: REFUSED. ${name} holds a sample and it is on or after 7 January 2027 (UTC): delete the sample files and point page.js at login.333.eco.`);
        process.exit(1);
    }
}
console.log(`check-sample: ok (${samples ? `${samples} sample file(s), before 7 January 2027` : "no sample"})`);
