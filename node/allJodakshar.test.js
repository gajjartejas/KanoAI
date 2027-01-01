const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { ALL_FONTS, OUT, readIndex } = require("./allJodakshar");

const CONSONANTS = [..."કખગઘઙચછજઝઞટઠડઢણતથદધનપફબભમયરલવશષસહળ"];

test("the index has every pair of consonants, and each letter once", () => {
  const letters = readIndex();
  const clusters = new Set(letters.map((letter) => letter.cluster));
  for (const first of CONSONANTS) {
    for (const second of CONSONANTS) assert.ok(clusters.has(`${first}્${second}`), `${first}્${second} is missing`);
  }
  for (const key of ["id", "cluster", "file"]) {
    assert.equal(new Set(letters.map((letter) => String(letter[key]).toLowerCase())).size, letters.length, `${key} repeats`);
  }
  for (const { cluster, word } of letters) if (word) assert.ok(word.includes(cluster), `${word} has no ${cluster}`);
});

for (const font of ALL_FONTS) {
  test(`${font.id} has an SVG that Kano can read for every letter`, () => {
    const files = readIndex().map((letter) => letter.file);
    const folder = path.join(OUT, font.id);
    assert.deepEqual(fs.readdirSync(folder).filter((file) => file.endsWith(".svg")).sort(), [...files].sort());
    for (const file of files) {
      const groups = [...fs.readFileSync(path.join(folder, file), "utf8").matchAll(/<g\b[^>]*>([\s\S]*?)<\/g>/g)];
      assert.ok(groups.length, `${file} has no group`);
      groups.forEach(([, body], g) => {
        const labels = [...body.matchAll(/inkscape:label="([^"]+)"/g)].map(([, label]) => label);
        const expected = labels.map((_, i) => (i ? `g${g}s${i - 1}` : `g${g}p0`));
        assert.ok(labels.length > 1, `${file} group ${g} has no stroke`);
        assert.deepEqual(labels, expected, file);
        assert.doesNotMatch(body, /NaN|undefined/, file);
      });
    }
  });
}
