/**
 * Every joined letter (jodakshar) as an SVG, in all five stroke fonts.
 *
 * resources/jodakshar/all/index.json lists the letters. Their center strokes are drawn by hand in interpolate-svg/<font>,
 * one SVG per letter shape. This script never creates, moves or smooths a stroke inside a shape. It only:
 *   assemble  places the letter shapes into resources/jodakshar/all/<font>
 *   check     measures every finished SVG
 */
const fs = require("fs");
const path = require("path");
const TextToSVG = require("text-to-svg");
const { createHarfBuzzShaper } = require("./harfbuzzSvg");
const { transformSvgPathD } = require("./svgGeometry");
const { FONTS, NOTO_SANS, readSvg, writeSvg, letterFile, regroup, measure } = require("./strokeFontSvgs");

const ROOT = path.resolve(__dirname, "..");
const KANO_SVGS = path.resolve(ROOT, "../Kano/assets/svgs");
const OUT = path.join(ROOT, "resources/jodakshar/all");
const FONT_SIZE = 100;
/** Ids 1 to 62 are the letters of Kano's Jodakshar section. Their SVGs are copied as they are. */
const LAST_KANO_ID = 62;

// Noto Sans comes first, because the other fonts follow its groups.
const ALL_FONTS = [NOTO_SANS, ...Object.entries(FONTS).map(([id, font]) => ({ id, ...font }))];
const readIndex = () => JSON.parse(fs.readFileSync(path.join(OUT, "index.json"), "utf8"));
const kanoFile = (font, file) => path.join(KANO_SVGS, font.id === "noto_sans" ? "" : font.id, "jodakshar", file);

/** Small marks belong to the letter they stand on, as in Kano's ર્મ: same group, written last. */
const isMark = (name) => /reph|uvowelsign|MatraU\b|virama|halant/i.test(name);

/** Rasa places the small ન and ર below a letter before its stem. They are written after it, as in ગ્ન and ગ્ર. */
const writingOrder = (glyphs) => {
  const order = [...glyphs];
  for (let i = 0; i < order.length - 1; i++) {
    if (/^gj[NR]\.post$/.test(order[i].name) && order[i + 1].name === "gjMatraAa.base") {
      [order[i], order[i + 1]] = [order[i + 1], order[i]];
    }
  }
  return order;
};

/**
 * Rasa builds these from a half letter, a loose stem and the small letter below. The plain first letter goes up its stem
 * and then writes the lower stem from the joint, so these do the same. Drawn by hand: how the last stroke of the half
 * letter goes on, and where the lower stem starts.
 */
const RASA_STEMS = {
  ખ્ન: ["L 54.3,20.6 L 54.3,0.4", "54.3,22"],
  ચ્ન: ["L 40.3,0.6", "40.3,26.1"],
  ચ્ર: ["L 40.3,0.6", "40.3,26.1"],
  થ્ન: ["C 34.9,32.3 36.6,31.2 37.9,29.6 L 37.9,0.8", "37.9,29.6"],
  પ્ન: ["L 39.1,25 L 39.1,0.4", "39.1,26.4"],
  બ્ન: ["L 47.5,0.6", "47.5,20.9"],
  ભ્ન: ["L 48.4,26.2 L 48.4,0.6", "48.4,26.2"],
  મ્ન: ["L 38.2,28.4 L 38.2,0.4", "38.2,28.4"],
  ય્ન: ["L 33.8,0.6", "33.8,30.3"],
  ય્ર: ["L 35.4,25.5 L 35.4,0.6", "35.4,26.9"],
  વ્ન: ["L 33.6,22.5 L 33.6,0.4", "33.6,23.8"],
};

const shareStem = (groups, [up, joint]) => {
  const [half, stem] = groups.map((group) => [...group.strokes]);
  half.push(`${half.pop()} ${up}`);
  stem[0] = stem[0].replace(/^M\s*[-\d.]+[, ][-\d.]+/, `M ${joint}`);
  // The app clips each stroke to the outline of its group, so the whole stem has to be in one.
  return [
    {
      outline: groups.map((group) => group.outline).join(""),
      strokes: [...half, ...stem, ...groups.slice(2).flatMap((group) => group.strokes)],
    },
  ];
};

const assemble = async (font) => {
  const fontFile = path.join(ROOT, "fonts", font.file);
  const shaper = createHarfBuzzShaper(fontFile, TextToSVG.loadSync(fontFile).font);
  const shapes = new Map();
  const shape = (name) => {
    if (!shapes.has(name)) shapes.set(name, readSvg(letterFile(font, name)).groups);
    return shapes.get(name);
  };
  const letters = readIndex();
  for (const { id, cluster, file } of letters) {
    const target = path.join(OUT, font.id, file);
    if (id <= LAST_KANO_ID) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(kanoFile(font, file), target);
      continue;
    }
    const { glyphs } = await shaper.shapeTextGlyphs(cluster, FONT_SIZE, 0, 0);
    const left = Math.min(...glyphs.map((g) => g.bb.x1));
    const top = Math.min(...glyphs.map((g) => g.bb.y1));
    let groups = [];
    for (const glyph of writingOrder(glyphs)) {
      const move = (d) => transformSvgPathD(d, undefined, glyph.bb.x1 - left, glyph.bb.y1 - top);
      const outline = shape(glyph.name).map((g) => move(g.outline)).join("");
      const strokes = shape(glyph.name).flatMap((g) => g.strokes.map(move));
      if (isMark(glyph.name) && groups.length) {
        const letter = groups[groups.length - 1];
        letter.outline += outline;
        letter.strokes.push(...strokes);
      } else {
        groups.push({ outline, strokes });
      }
    }
    if (font.id === "rasa" && RASA_STEMS[cluster]) groups = shareStem(groups, RASA_STEMS[cluster]);
    if (font.id !== "noto_sans") {
      const sans = readSvg(path.join(OUT, "noto_sans", file));
      groups = regroup(groups, sans.groups.map((g) => g.strokes.length));
    }
    writeSvg(target, {
      width: Math.max(...glyphs.map((g) => g.bb.x2)) - left,
      height: Math.max(...glyphs.map((g) => g.bb.y2)) - top,
      groups,
      title: cluster,
    });
  }
  console.log(`${font.id}: wrote ${letters.length} SVGs from ${shapes.size} hand-drawn letter shapes`);
};

const check = async (font) => {
  const letters = readIndex();
  const issues = [];
  const totals = { strokes: 0, coverage: 0, offCenter: 0 };
  for (const { id, cluster, file } of letters) {
    const svg = readSvg(path.join(OUT, font.id, file));
    const quality = measure(svg);
    totals.strokes += svg.groups.reduce((sum, g) => sum + g.strokes.length, 0);
    totals.coverage += quality.coverage / letters.length;
    totals.offCenter += quality.offCenter / letters.length;
    if (svg.groups.some((g) => !g.outline || !g.strokes.length)) issues.push(`${cluster} ${file}: empty group`);
    // Strokes that end at a slanted terminal may pass its corner.
    if (id > LAST_KANO_ID && (quality.coverage < 0.96 || quality.outside > 3)) {
      issues.push(`${cluster} ${file}: brush covers ${(quality.coverage * 100).toFixed(1)}%, ${quality.outside} points outside`);
    }
  }
  console.log(
    `${font.id}: ${letters.length} letters, ${totals.strokes} strokes, brush covers ${(totals.coverage * 100).toFixed(1)}%, off center ${totals.offCenter.toFixed(2)} units, ${issues.length} to look at`
  );
  for (const issue of issues) console.log(`  ${issue}`);
};

if (require.main === module) {
  const [, , name, id] = process.argv;
  const command = { assemble, check }[name];
  const fonts = id ? ALL_FONTS.filter((font) => font.id === id) : ALL_FONTS;
  if (!command || !fonts.length) {
    console.error(`Usage: node node/allJodakshar.js assemble|check [${ALL_FONTS.map((font) => font.id).join("|")}]`);
    process.exitCode = 1;
  } else {
    (async () => {
      for (const font of fonts) await command(font);
    })().catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  }
}

module.exports = { ALL_FONTS, OUT, readIndex };
