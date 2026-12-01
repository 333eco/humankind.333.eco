#!/usr/bin/env node
// The deploy refuses an IMAGINED file that is not marked a sample (login SPEC §11.5, as amended 2026-12-01): the FIRST step of the Pages
// workflow. Since the founder's "Keep it, Imagined first" (2026-12-01) the imagined forest is shipped on every day, 7 January 2027
// included, and the page draws a file marked "sample" only as Imagined, under its note: so every imagined day must say it is one, or it
// could be drawn as Real. (Until 2026-12-01 this step refused any sample from 7 January 2027.) Paths may be given for tests.
import { existsSync, readFileSync } from "node:fs";

const names = process.argv.slice(2).length ? process.argv.slice(2) : ["forest.sample.json", "forest.history.sample.json"].map((n) => new URL(`../${n}`, import.meta.url).pathname);
let samples = 0;
for (const path of names) {
    if (!existsSync(path)) continue;
    const data = JSON.parse(readFileSync(path, "utf8"));
    for (const file of Array.isArray(data) ? data : [data]) {
        if (!file || file.sample !== true) {
            console.error(`check-sample: REFUSED. ${path} holds an imagined day not marked "sample": true; it could be drawn as the real forest.`);
            process.exit(1);
        }
        samples++;
    }
}
console.log(`check-sample: ok (${samples} imagined day(s), each marked a sample)`);
