# Gujarati Language Resource Generator (Node.js)

A Node.js tool to generate static SVG glyphs, interpolated Jodakshar stroke SVGs, CSV tables, and synthesized audio pronunciations for Gujarati **Kakko** (consonants), **Barakhadi** (syllables), **Jodakshar** (conjuncts), and **Numerals** (0–9).

---

## 📁 Directory Layout

```
node/
├── package.json            # Dependencies (harfbuzzjs, text-to-svg, svg-path-properties, node-fetch)
├── package-lock.json       # Locked dependency versions
├── index.js                # Generation entrypoint
├── harfbuzzSvg.js          # HarfBuzz OpenType shaping + SVG path renderer
├── jodaksharInterpolate.js # Interpolate stroke matching/transfer for conjuncts
├── strokeFontSvgs.js       # Kano's character SVGs in the stroke fonts, from hand-drawn letter shapes
├── allJodakshar.js         # All joined letters in the stroke fonts, from the same letter shapes
├── svgGeometry.js          # Affine transform, Bézier path transform, polygon containment
├── *.test.js               # Node unit & asset validation tests (`npm test`)
└── README.md               # Documentation and usage instructions
```

---

## ⚙️ Installation

Navigate to the `node/` directory and install dependencies:

```bash
cd node
npm install
```

---

## 🚀 Usage

Run the generator to produce SVGs and CSVs in `resources/`:

```bash
# Run directly with Node.js
node index.js

# Or from repository root
node node/index.js

# Run validation tests
npm test
```

### Outputs Generated in `resources/`:
- **Kakko (Consonants)**:
  - `resources/kakko/svgs/`: 45 vector SVGs (e.g. `1_ka.svg`, `2_kha.svg`)
  - `resources/kakko/kakko.csv`: Gujarati characters mapped to English transliteration
- **Barakhadi (Syllables)**:
  - `resources/barakhdi/svgs/`: Complete 500+ syllable SVGs across all consonant classes
  - `resources/barakhdi/barakhdi.csv`: Grid matrix of all consonant + vowel combinations
- **Jodakshar (Conjuncts)**:
  - `resources/jodakshar/svgs/`: 62 HarfBuzz-shaped combined vector SVGs (e.g. `1_kra.svg`, `4_sva.svg`)
  - `resources/jodakshar/svgs-interpolate/`: Shaped outlines (`g0p0`) paired with matching interpolated `g0sN` strokes from `interpolate-svg`
  - `resources/jodakshar/jodakshar.csv`: Conjunct metadata, components, patterns, and example words/sentences
- **Numerals (0–100)**:
  - `resources/numerals/svgs/`: Standard numeral SVGs (`0.svg`, `1.svg`, ..., `100.svg`)
  - `resources/numerals/numerals.csv`: Transliteration and English/Gujarati numeral names

---

## ✍️ Stroke Font SVGs

Kano shows its letters in five stroke fonts. Noto Sans lives in `Kano/assets/svgs` and is the reference. The center strokes of the other four are **drawn by hand**, in the same order and direction as the Noto Sans SVGs. No generator or snapping tool is involved.

| Font | Folder | Weight | Letter shapes |
|---|---|---|---|
| Noto Serif | `noto_serif` | Light | 126 |
| Anek | `anek` | 280 | 140 |
| Rasa | `rasa` | Light | 123 |
| Mukta Vaani | `mukta_vaani` | ExtraLight | 162 |

- `interpolate-svg/<folder>/` holds one SVG for each letter shape, named after the font's glyph. Each has the outline (`gNp0`) and its center strokes (`gNs0`, `gNs1`, …). Edit these in Inkscape.
- `strokeFontSvgs.js` places those shapes into the 583 character SVGs in `Kano/assets/svgs/<folder>/`. It never moves a stroke.

```bash
node node/strokeFontSvgs.js outlines anek   # add outline-only files for letter shapes that have none
node node/strokeFontSvgs.js assemble anek   # write the character SVGs into ../Kano
node node/strokeFontSvgs.js check anek      # compare order, direction, centering and coverage with Noto Sans
node node/strokeFontSvgs.js baselines       # write where each character stands on the writing line, for all five fonts
```

Leave out the font to run a command for all four. `check` also writes `output/<folder>/compare.html`, which shows every character beside its Noto Sans version. After `assemble`, run `node post-install.js` in Kano.

**Weight:** the app paints a letter with a 6-unit brush (100 units per em), so its stems must not be wider than that. Anek has no weight that fits: Light is a little too wide and ExtraLight much thinner than the other fonts. Its file is an instance of the variable font:

```bash
fonttools varLib.instancer "AnekGujarati-VariableFont_wdth,wght.ttf" wdth=100 wght=280 -o AnekGujarati-wght280.ttf
```

**Letters with their own form:** some fonts build a letter differently, such as દ્ભુ with a visible ્ in Rasa or ક્ષ with an open hook in Mukta Vaani. Their strokes follow the form of the font. They are listed as `ownForms` in `strokeFontSvgs.js`.

### All joined letters

`resources/jodakshar/all/<font>/` has an SVG for 1,498 joined letters in each of the five stroke fonts: the 62 of Kano's Jodakshar section (ids 1 to 62, copied as they are), every pair of the 34 consonants, and 339 longer ones, from three to five consonants, that occur in Gujarati words, loanwords and names. Most come from a list of about 250,000 words, looked through by hand; joined letters that only came from misspelled words were left out. `index.json` lists them with their id, file and, for the longer ones, a word. Many of the pairs never occur in a word. Kano doesn't use this set yet.

Their letter shapes are in `interpolate-svg/<folder>/` too, drawn by hand in the same way. For Noto Sans the folder is `noto_sans`; its plain letters come from Kano's SVGs.

```bash
node node/allJodakshar.js assemble anek   # write the SVGs from the letter shapes, Noto Sans first when you leave out the font
node node/allJodakshar.js check anek      # measure every finished SVG
```

**Writing order:** first letter, second letter, then ્ર below and the small ર above. Where ન hangs below a shared stem, such as in પ્ન, the first letter goes up its stem, then comes the lower stem, then ન.

---

## 🎙️ Audio Generation (Optional)

`index.js` includes functions to fetch synthesized Gujarati speech (Wavenet) from Google Text-to-Speech:
- `generateBarakhadiAudio()`: Generates MP3 audio for each syllable
- `generateKakkoAudio()`: Generates MP3 audio for consonants
- `generateJodaksharAudio()`: Generates MP3 audio for conjuncts
- `generateNumeralsAudio()`: Generates MP3 audio for numbers

To generate audio files, invoke `generateAudio()` inside `index.js`.
