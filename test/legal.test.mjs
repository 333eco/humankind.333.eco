// The terms and privacy texts (/build Default 24): the shared clauses word for word as legal.333.eco rules them (read from the vendored
// legal/clauses.json, never a literal copied here), the shape legal.333.eco's release needs, and the footer linking both.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const clauses = JSON.parse(read("legal/clauses.json")).wordings;
const terms = read("legal/terms.md"), privacy = read("legal/privacy.md");

test("each text has the shape legal.333.eco releases: a title on line 1, the date line on line 3", () => {
    for (const [md, title] of [[terms, "# Terms of use"], [privacy, "# Privacy policy"]]) {
        const lines = md.split("\n");
        assert.equal(lines[0], title);
        assert.match(lines[2], /^Draft of \d{1,2} [A-Z][a-z]+ \d{4}\.$/);
    }
});

test("the shared clauses, word for word: not-a-chartered-bank (terms, then this site's own rail clause) and Changes (both)", () => {
    assert.ok(terms.includes(`${clauses["not-a-chartered-bank/en"].text} Nothing is paid here: this site draws confirmed family links as a forest and moves no money.`));
    for (const md of [terms, privacy]) assert.ok(md.includes(clauses["changes/en"].text));
});

test("never 'the estate' in a legal text, never Miss Aquarius as a party, and the contact named", () => {
    for (const md of [terms, privacy]) {
        assert.doesNotMatch(md, /\bthe estate\b/i);
        assert.doesNotMatch(md, /between you and Miss Aquarius/i);
        assert.doesNotMatch(md, /\ba new version\b/i, 'never "a new version" (withdrawn 2026-11-26: "Reword it everywhere"; the Changes clause says how)');
        assert.match(md, /miss\.aquarius@heartbank\.ceo/);
    }
    // ⛔ the notes for counsel are never in this repo: it is public (they live in login.333.eco's private SPEC §11.8)
    assert.throws(() => read("legal/open-questions.md"));
});

test("the footer links both pages, and says how visits are counted", () => {
    const html = read("index.html");
    assert.match(html, /href="\/terms\/"/);
    assert.match(html, /href="\/privacy\/"/);
    assert.match(html, /counted with a random ID kept in your browser, without cookies/);
});
