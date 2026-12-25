'use strict';
// Guards the short project page and the notes it points to (split on December 24, 2026): the page stays short, the
// rules stay on it word for word, and the moved text is unchanged. Reads notes only, never app code.
// The page is a proposal until Jack says yes: then docs/claude/proposed-page.md becomes CLAUDE.md, and this test guards that.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const DIR = 'docs/claude';
const PROPOSED = DIR + '/proposed-page.md';
const page = read(fs.existsSync(path.join(root, PROPOSED)) ? PROPOSED : 'CLAUDE.md');
const notes = fs.readdirSync(path.join(root, DIR)).filter((f) => f.endsWith('.md') && f !== 'proposed-page.md');
const BUDGET = 25000;
const RULES = [
  "**Always merge to `main` when the work is done**",
  "**UPDATING THIS FILE IS PART OF THE CHANGE, NOT A FOLLOW-UP**",
  "**Each `id` applies exactly once, ever.**",
  "*Live changes go through new `coach-feed.json` entries, not through `seed()`.*",
  "**Never send a `round` entry for a round he logged live.**",
  "**A feed entry never overwrites a live card.**",
  "**His typed number is never overwritten**",
  "**Notes are CARRIED, never PARSED (standing rule, Aug 20 2026).**",
  "Restoring code never means clearing localStorage.",
  "Never commit player files, device tokens or pairing codes.",
  "Keep raw coordinates out of the iframe.",
  "**Mishit rule (Jack, Nov 4 + Nov 17 2026):**",
  "Missing values stay null, never zero.",
  "**Do not park a cleaned indoor number on the live ladder.**",
  "**A measured push never silently overwrites a carry he calibrated**",
  "**NEVER WRITE A `play` CALL FOR A HOLE WHOSE PAR YOU DO NOT KNOW**",
  "**Never let the textbook silently overwrite him.**",
  "**Never write a `font-size`",
  "Never ask for a position on your own initiative",
  "never `toISOString()`**"
];

test('the page every chat loads stays short', () => {
  assert.ok(page.length <= BUDGET, `it is ${page.length} characters, the limit is ${BUDGET}. Put release notes and reference text in ${DIR}/.`);
});

test('the rules are on it, word for word', () => {
  const flat = page.replace(/^\s*(?:>\s?)+/gm, '').replace(/\s+/g, ' ');
  for (const r of RULES) assert.ok(flat.includes(r), 'missing rule: ' + r);
});

test('it sends you to every notes file, and every file it names exists', () => {
  const named = new Set((page.match(new RegExp(DIR + '/[a-z-]+\\.md', 'g')) || []).map((x) => x.slice(DIR.length + 1)));
  for (const f of named) assert.ok(notes.includes(f), `it names ${DIR}/${f}, which does not exist`);
  for (const f of notes) assert.ok(page.includes(f), `it does not mention ${f}`);
  for (const f of notes) assert.match(read(`${DIR}/${f}`), /ARCHIVE \/ REFERENCE — not default context/, f);
});

test('the moved text is unchanged: every block in MIGRATION.json still has its hash', () => {
  const m = JSON.parse(read(`${DIR}/MIGRATION.json`));
  let next = 1;
  for (const b of m.blocks) {
    assert.equal(b.origLines[0], next, 'blocks cover the original in order, with no gap and no overlap');
    assert.equal(b.origLines[1] - b.origLines[0] + 1, b.lines);
    next = b.origLines[1] + 1;
    if (b.edited) continue;                                    // changed on purpose in that release
    const lines = read(b.file).split('\n'), at = lines.indexOf(`<!-- original lines ${b.origLines.join('-')} -->`) + 1;
    assert.ok(at > 0, `${b.file}: the marker for original lines ${b.origLines.join('-')} is gone`);
    const hash = crypto.createHash('sha256').update(lines.slice(at, at + b.lines).join('\n')).digest('hex');
    assert.equal(hash, b.sha256, `${b.file}: original lines ${b.origLines.join('-')} changed. If that was on purpose, add "edited": "<release>" to this block in ${DIR}/MIGRATION.json`);
  }
  assert.equal(next, m.sourceLines + 1, 'blocks cover every original line');
});
