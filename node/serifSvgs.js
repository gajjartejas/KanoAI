/**
 * Noto Serif Gujarati character SVGs for Kano.
 *
 * Center strokes are drawn by hand in interpolate-svg/noto_serif, one SVG per letter shape.
 * This script never creates, moves or smooths a stroke. It only:
 *   outlines  writes an outline-only SVG for any letter shape that has none yet
 *   assemble  places the hand-drawn letter shapes into Kano/assets/svgs/noto_serif
 *   check     measures every character against Kano's Noto Sans reference SVG
 */
const fs = require("fs");
const path = require("path");
const TextToSVG = require("text-to-svg");
const { svgPathProperties } = require("svg-path-properties");
const { createHarfBuzzShaper } = require("./harfbuzzSvg");
const { parseTransformMatrix, transformSvgPathD } = require("./svgGeometry");

const ROOT = path.resolve(__dirname, "..");
// Light matches the weight of the Noto Sans SVGs and fits the app's 6-unit brush.
const FONT = path.join(ROOT, "fonts/Noto_Serif_Gujarati/static/NotoSerifGujarati-Light.ttf");
const LETTERS = path.join(ROOT, "interpolate-svg/noto_serif");
const REPORT = path.join(ROOT, "output/noto_serif");
const KANO = path.resolve(ROOT, "../Kano");
const FONT_SIZE = 100;
const BRUSH = 6;

// Letter shapes whose separate parts are separate groups, as in the Noto Sans SVGs.
// Each entry gives the group number for every contour, in font order.
const CONTOUR_GROUPS = {
  uni0A83: [0, 1],
  uni0A86: [0, 0, 0, 1],
  uni0A8F: [0, 0, 0, 1],
  uni0A90: [0, 0, 0, 2, 1],
  uni0A93: [0, 0, 0, 1, 2],
  uni0A94: [0, 0, 0, 1, 3, 2],
  uni0AC8: [1, 0],
  uni0ACB: [0, 1],
  uni0ACC: [0, 2, 1],
};

// Four Noto Sans SVGs differ from the rest of that set, and the Serif SVGs follow them exactly.
// `order` lists the letter parts in Noto Sans order. `reverse` lists the strokes that run backwards there.
// If a Noto Sans file is corrected, remove its line here and run assemble again.
const SANS_EXCEPTIONS = {
  "svgs/barakhadi/11_d/6_de.svg": { order: [1, 0] },
  "svgs/barakhadi/12_dh/2_dhai.svg": { order: [1, 0] },
  "svgs/numbers/11_num.svg": { reverse: [1] },
  "svgs/numbers/88_num.svg": { reverse: [1] },
};

const round = (value) => Math.round(value * 100) / 100;

/** Every character SVG used by the app, mapped to its Gujarati text. */
const readCharacters = () => {
  const lang = (file) => JSON.parse(fs.readFileSync(path.join(KANO, "app/assets/lang", file), "utf8"));
  const characters = new Map();
  const add = (svg, text) => characters.has(svg) || characters.set(svg, text);
  for (const file of ["vowels/vowels.json", "consonants/consonants.json", "numerals/numerals.json"]) {
    for (const item of lang(file)) add(item.svg, item.gu);
  }
  for (const group of lang("barakhadi/barakhadi.json")) for (const item of group.chars) add(item.svg, item.gu);
  for (const item of lang("sections/jodakshar.json").items) add(item.svg, item.cluster);
  return [...characters].map(([svg, text]) => ({ svg, text }));
};

const serifPath = (svg) => path.join(KANO, "assets", svg.replace(/^svgs\//, "svgs/noto_serif/"));

/** Reads a Kano SVG into groups with all coordinates resolved to the canvas. */
const readSvg = (file) => {
  const xml = fs.readFileSync(file, "utf8");
  const attr = (text, name) => (text.match(new RegExp(`(?<![\\w:-])${name}="([^"]*)"`)) || [])[1];
  const root = xml.match(/<svg\b[^>]*>/)[0];
  const groups = [...xml.matchAll(/<g\b([^>]*)>([\s\S]*?)<\/g>/g)].map(([, attrs, body]) => {
    const matrix = parseTransformMatrix(attr(attrs, "transform"));
    const paths = [...body.matchAll(/<path\b([^>]*?)\/?>/g)].map(([, p]) => ({
      id: attr(p, "id"),
      d: transformSvgPathD(attr(p, "d"), matrix),
    }));
    return {
      outline: paths.filter((p) => /p\d+$/.test(p.id)).map((p) => p.d).join(" "),
      strokes: paths.filter((p) => /s\d+$/.test(p.id)).map((p) => p.d),
    };
  });
  return { width: parseFloat(attr(root, "width")), height: parseFloat(attr(root, "height")), groups };
};

const writeSvg = (file, { width, height, groups, title }) => {
  const body = groups
    .map((group, g) => {
      const strokes = group.strokes.map(
        (d, s) =>
          `    <path id="g${g}s${s}" inkscape:label="g${g}s${s}" fill="none" stroke="#000000" stroke-width="1" d="${d}"/>\n`
      );
      return `  <g id="g${g}" inkscape:label="g${g}">\n    <path id="g${g}p0" inkscape:label="g${g}p0" d="${group.outline}"/>\n${strokes.join("")}  </g>\n`;
    })
    .join("");
  const [w, h] = [round(width), round(height)];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" id="svg4" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${title ? `  <title>${title}</title>\n` : ""}${body}</svg>\n`
  );
};

const commandsToD = (commands, dx, dy) =>
  commands
    .map((c) => {
      if (c.type === "Z") return "Z";
      const points = [[c.x1, c.y1], [c.x2, c.y2], [c.x, c.y]].filter(([x]) => x !== undefined);
      return c.type + points.map(([x, y]) => `${round(x + dx)} ${round(y + dy)}`).join(" ");
    })
    .join("");

/** The font outline of one letter shape, split into groups, with its top left corner at 0,0. */
const letterOutline = (glyph) => {
  const contours = [];
  for (const command of glyph.path.commands) {
    if (command.type === "M") contours.push([]);
    contours[contours.length - 1].push(command);
  }
  const groupOf = CONTOUR_GROUPS[glyph.name] || contours.map(() => 0);
  if (groupOf.length !== contours.length) throw new Error(`${glyph.name}: expected ${groupOf.length} contours`);
  const groups = Array.from({ length: Math.max(...groupOf) + 1 }, () => ({ outline: "", strokes: [] }));
  contours.forEach((contour, i) => {
    groups[groupOf[i]].outline += commandsToD(contour, -glyph.bb.x1, -glyph.bb.y1);
  });
  return { width: glyph.bb.x2 - glyph.bb.x1, height: glyph.bb.y2 - glyph.bb.y1, groups };
};

const letterFile = (name) => path.join(LETTERS, `${name}.svg`);
const letterText = (name) =>
  String.fromCodePoint(...name.replace(/^uni|\..*$/g, "").match(/.{4}/g).map((hex) => parseInt(hex, 16)));

const shapeCharacters = async () => {
  const shaper = createHarfBuzzShaper(FONT, TextToSVG.loadSync(FONT).font);
  const shaped = [];
  for (const character of readCharacters()) {
    const { glyphs } = await shaper.shapeTextGlyphs(character.text, FONT_SIZE, 0, 0);
    shaped.push({ ...character, glyphs });
  }
  return shaped;
};

const outlines = async () => {
  let written = 0;
  const seen = new Set();
  for (const { glyphs } of await shapeCharacters()) {
    for (const glyph of glyphs) {
      if (seen.has(glyph.name)) continue;
      seen.add(glyph.name);
      if (fs.existsSync(letterFile(glyph.name))) continue;
      writeSvg(letterFile(glyph.name), { ...letterOutline(glyph), title: letterText(glyph.name) });
      written += 1;
    }
  }
  console.log(`${seen.size} letter shapes, ${written} new outline files in ${path.relative(ROOT, LETTERS)}`);
};

/**
 * Uses the Noto Sans grouping when the Serif parts allow it. Where Serif joins parts that are
 * separate in Noto Sans, or splits them elsewhere, it keeps the Serif parts. Order never changes.
 */
const regroup = (parts, sansCounts) => {
  const ends = (counts) => counts.map(((sum) => (n) => (sum += n))(0));
  const partEnds = ends(parts.map((part) => part.strokes.length));
  const sansEnds = ends(sansCounts);
  const boundaries = sansEnds.every((end) => partEnds.includes(end)) ? sansEnds : partEnds;
  let start = 0;
  return boundaries.map((end) => {
    const last = partEnds.indexOf(end) + 1;
    const merged = parts.slice(start, last);
    start = last;
    return { outline: merged.map((p) => p.outline).join(""), strokes: merged.flatMap((p) => p.strokes) };
  });
};

/** Runs an absolute M/L/C stroke from its end to its start along the same line. */
const reverseStroke = (d) => {
  const steps = [...d.matchAll(/([MLC])([^MLC]*)/g)].map(([, type, args]) => {
    const n = args.match(/-?[\d.]+/g).map(Number);
    return { type, points: Array.from({ length: n.length / 2 }, (_, i) => `${n[i * 2]},${n[i * 2 + 1]}`) };
  });
  const end = (step) => step.points[step.points.length - 1];
  return steps.reduceRight((out, step, i) => {
    if (!i) return out;
    return `${out} ${step.type}${[...step.points.slice(0, -1).reverse(), end(steps[i - 1])].join(" ")}`;
  }, `M${end(steps[steps.length - 1])}`);
};

const assemble = async () => {
  const letters = new Map();
  const letter = (name) => {
    if (!letters.has(name)) letters.set(name, readSvg(letterFile(name)));
    return letters.get(name);
  };
  const characters = await shapeCharacters();
  for (const { svg, glyphs } of characters) {
    const left = Math.min(...glyphs.map((g) => g.bb.x1));
    const top = Math.min(...glyphs.map((g) => g.bb.y1));
    // The vowel sign િ comes first in the text but is written after its consonant.
    const isPreBase = (g) => g.name.startsWith("uni0ABF");
    const written = [...glyphs.filter((g) => !isPreBase(g)), ...glyphs.filter(isPreBase)];
    let parts = written.flatMap((glyph) => {
      const move = (d) => transformSvgPathD(d, undefined, glyph.bb.x1 - left, glyph.bb.y1 - top);
      return letter(glyph.name).groups.map((g) => ({ outline: move(g.outline), strokes: g.strokes.map(move) }));
    });
    const { order, reverse = [] } = SANS_EXCEPTIONS[svg] || {};
    if (order) parts = order.map((i) => parts[i]);
    let n = 0;
    for (const part of parts) part.strokes = part.strokes.map((d) => (reverse.includes(n++) ? reverseStroke(d) : d));
    const sans = readSvg(path.join(KANO, "assets", svg));
    writeSvg(serifPath(svg), {
      width: Math.max(...glyphs.map((g) => g.bb.x2)) - left,
      height: Math.max(...glyphs.map((g) => g.bb.y2)) - top,
      groups: regroup(parts, sans.groups.map((g) => g.strokes.length)),
    });
  }
  console.log(`Wrote ${characters.length} SVGs from ${letters.size} hand-drawn letter shapes`);
};

const RASTER = 8;
const flatten = (d) =>
  d
    .match(/[Mm][^Mm]*/g)
    .reduce((contours, part, i, all) => {
      // Relative moves continue from the previous contour, so measure each prefix of the path.
      const curve = new svgPathProperties(all.slice(0, i + 1).join(""));
      const before = i ? new svgPathProperties(all.slice(0, i).join("")).getTotalLength() : 0;
      const length = curve.getTotalLength() - before;
      const steps = Math.max(8, Math.ceil(length * 3));
      contours.push(
        Array.from({ length: steps }, (_, k) => curve.getPointAtLength(before + ((k + 0.01) * length) / steps))
      );
      return contours;
    }, []);

/** Fills outlines with the nonzero rule, as the app does. */
const fillMask = (groups, width, height) => {
  const w = Math.ceil((width + 2) * RASTER);
  const h = Math.ceil((height + 2) * RASTER);
  const mask = new Uint8Array(w * h);
  for (const group of groups) {
    const contours = flatten(group.outline);
    for (let row = 0; row < h; row++) {
      const y = (row + 0.5) / RASTER - 1;
      const hits = [];
      for (const c of contours) {
        for (let i = 0; i < c.length; i++) {
          const [a, b] = [c[i], c[(i + 1) % c.length]];
          if (a.y <= y !== b.y <= y) hits.push([a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x), b.y > a.y ? 1 : -1]);
        }
      }
      hits.sort((a, b) => a[0] - b[0]);
      let winding = 0;
      for (let i = 0; i + 1 < hits.length; i++) {
        winding += hits[i][1];
        if (!winding) continue;
        const from = Math.max(0, Math.ceil((hits[i][0] + 1) * RASTER - 0.5));
        const to = Math.min(w - 1, Math.floor((hits[i + 1][0] + 1) * RASTER - 0.5));
        for (let x = from; x <= to; x++) mask[row * w + x] = 1;
      }
    }
  }
  const at = (x, y) => {
    const [i, j] = [Math.floor((x + 1) * RASTER), Math.floor((y + 1) * RASTER)];
    return i >= 0 && j >= 0 && i < w && j < h && mask[j * w + i] === 1;
  };
  return { mask, w, h, at };
};

/** How well the strokes sit in the letter: ink covered by the brush, distance off center, and any point outside. */
const measure = ({ groups, width, height }) => {
  const ink = fillMask(groups, width, height);
  const painted = new Uint8Array(ink.w * ink.h);
  const radius = (BRUSH / 2) * RASTER;
  const offsets = [];
  let outside = 0;
  for (const d of groups.flatMap((g) => g.strokes)) {
    const curve = new svgPathProperties(d);
    const length = curve.getTotalLength();
    for (let at = 0; at <= length; at += 0.35) {
      const p = curve.getPointAtLength(at);
      const [cx, cy] = [(p.x + 1) * RASTER, (p.y + 1) * RASTER];
      for (let row = Math.max(0, Math.floor(cy - radius)); row <= Math.min(ink.h - 1, cy + radius); row++) {
        const half = Math.sqrt(Math.max(0, radius ** 2 - (row + 0.5 - cy) ** 2));
        const to = Math.min(ink.w - 1, Math.floor(cx + half - 0.5));
        for (let x = Math.max(0, Math.ceil(cx - half - 0.5)); x <= to; x++) painted[row * ink.w + x] = 1;
      }
    }
    for (let at = 1.5; at <= length - 1.5; at += 1) {
      const p = curve.getPointAtLength(at);
      if (!ink.at(p.x, p.y)) {
        outside += 1;
        continue;
      }
      const t = curve.getTangentAtLength(at);
      const edge = (side) => {
        let r = 0;
        while (r < 14 && ink.at(p.x - side * r * t.y, p.y + side * r * t.x)) r += 0.1;
        return r;
      };
      const [a, b] = [edge(1), edge(-1)];
      // Where strokes cross or a dot is solid, the letter has no single center line.
      if (a + b < BRUSH + 1) offsets.push(Math.abs(a - b) / 2);
    }
  }
  let total = 0;
  let covered = 0;
  for (let i = 0; i < ink.mask.length; i++) {
    if (!ink.mask[i]) continue;
    total += 1;
    covered += painted[i];
  }
  offsets.sort((a, b) => a - b);
  return {
    coverage: covered / total,
    offCenter: offsets.length ? offsets.reduce((sum, v) => sum + v, 0) / offsets.length : 0,
    offCenter95: offsets.length ? offsets[Math.floor(offsets.length * 0.95)] : 0,
    outside,
  };
};

const SAMPLES = 40;
const normalizedStroke = (d, { width, height }) => {
  const curve = new svgPathProperties(d);
  const length = curve.getTotalLength();
  return Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const p = curve.getPointAtLength((length * i) / SAMPLES);
    return [p.x / width, p.y / height];
  });
};

/** Compares travel along one Serif stroke with the same Noto Sans stroke, on letters scaled to the same box. */
const compareDirection = (serif, sans) => {
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let [forward, reverse, agreement] = [0, 0, 0];
  for (let i = 0; i <= SAMPLES; i++) {
    forward += distance(serif[i], sans[i]) / (SAMPLES + 1);
    reverse += distance(serif[SAMPLES - i], sans[i]) / (SAMPLES + 1);
    if (!i) continue;
    const [ax, ay] = [serif[i][0] - serif[i - 1][0], serif[i][1] - serif[i - 1][1]];
    const [bx, by] = [sans[i][0] - sans[i - 1][0], sans[i][1] - sans[i - 1][1]];
    agreement += (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1) / SAMPLES;
  }
  return { forward, reverse, agreement, start: distance(serif[0], sans[0]), end: distance(serif[SAMPLES], sans[SAMPLES]) };
};

const preview = ({ width, height, groups }, id) => {
  const colors = ["#d6204e", "#0b57d0", "#13803a", "#b06000", "#7b2fb5", "#007a80"];
  let n = 0;
  const body = groups
    .map((group, g) => {
      const strokes = group.strokes.map((d) => {
        const color = colors[n % colors.length];
        const curve = new svgPathProperties(d);
        const length = curve.getTotalLength();
        const start = curve.getPointAtLength(0);
        const arrows = [0.25, 0.55, 0.85].map((f) => {
          const p = curve.getPointAtLength(length * f);
          const t = curve.getTangentAtLength(length * f);
          const angle = (Math.atan2(t.y, t.x) * 180) / Math.PI;
          return `<path d="M2 0L-1.6 -1.9L-1.6 1.9Z" fill="${color}" transform="translate(${round(p.x)} ${round(p.y)}) rotate(${round(angle)})"/>`;
        });
        n += 1;
        return `<path d="${d}" fill="none" stroke="${color}" stroke-width="0.9"/>${arrows.join("")}<circle cx="${round(start.x)}" cy="${round(start.y)}" r="2.6" fill="${color}"/><text x="${round(start.x)}" y="${round(start.y + 1.4)}" font-size="4" text-anchor="middle" fill="#fff">${n}</text>`;
      });
      const brush = group.strokes.map((d) => `<path d="${d}" fill="none" stroke="#dedede" stroke-width="${BRUSH}"/>`);
      return `<clipPath id="${id}-${g}"><path d="${group.outline}"/></clipPath><path d="${group.outline}" fill="#ff8f8f"/><g clip-path="url(#${id}-${g})">${brush.join("")}</g>${strokes.join("")}`;
    })
    .join("");
  return `<svg viewBox="-4 -4 ${width + 8} ${height + 8}" height="${Math.round((height + 8) * 2)}" font-family="sans-serif">${body}</svg>`;
};

const check = async () => {
  const rows = [];
  for (const { svg, text } of readCharacters()) {
    const sans = readSvg(path.join(KANO, "assets", svg));
    const serif = readSvg(serifPath(svg));
    const flat = (item) => item.groups.flatMap((g) => g.strokes);
    const [a, b] = [flat(serif), flat(sans)];
    const issues = [];
    if (a.length !== b.length) issues.push(`has ${a.length} strokes, Noto Sans has ${b.length}`);
    const strokes = a.slice(0, b.length).map((d, i) => {
      const result = compareDirection(normalizedStroke(d, serif), normalizedStroke(b[i], sans));
      if (result.forward >= result.reverse) issues.push(`stroke ${i + 1} may run the other way`);
      if (result.agreement < 0.5) issues.push(`stroke ${i + 1} travel agreement ${result.agreement.toFixed(2)}`);
      if (result.start > 0.3) issues.push(`stroke ${i + 1} starts ${result.start.toFixed(2)} away`);
      if (result.end > 0.3) issues.push(`stroke ${i + 1} ends ${result.end.toFixed(2)} away`);
      return result;
    });
    const quality = measure(serif);
    if (quality.outside) issues.push(`${quality.outside} points outside the letter`);
    if (quality.coverage < 0.97) issues.push(`brush covers ${(quality.coverage * 100).toFixed(1)}%`);
    if (quality.offCenter95 > 0.8) issues.push(`off center by ${quality.offCenter95.toFixed(2)}`);
    rows.push({ svg, text, sans, serif, quality, reference: measure(sans), strokes, issues });
  }

  const average = (pick) => rows.reduce((sum, row) => sum + pick(row), 0) / rows.length;
  const summary = (label, key) => {
    const worst = rows.reduce((low, row) => (row[key].coverage < low[key].coverage ? row : low));
    console.log(
      `${label}: brush covers ${(average((r) => r[key].coverage) * 100).toFixed(1)}% (lowest ${(worst[key].coverage * 100).toFixed(1)}% ${worst.text}), off center ${average((r) => r[key].offCenter).toFixed(2)} units, outside points ${rows.reduce((n, r) => n + r[key].outside, 0)}`
    );
  };
  summary("Noto Sans ", "reference");
  summary("Noto Serif", "quality");
  const flagged = rows.filter((row) => row.issues.length);
  console.log(`${rows.length} characters, ${rows.reduce((n, r) => n + r.strokes.length, 0)} strokes, ${flagged.length} flagged`);
  for (const row of flagged) console.log(`  ${row.text}  ${row.svg}: ${row.issues.join("; ")}`);

  fs.mkdirSync(REPORT, { recursive: true });
  const cards = rows.map(
    (row, i) =>
      `<figure><figcaption>${row.text} <small>${row.svg.replace("svgs/", "")}</small></figcaption>${preview(row.sans, `a${i}`)}${preview(row.serif, `b${i}`)}${row.issues.length ? `<p>${row.issues.join("<br>")}</p>` : ""}</figure>`
  );
  fs.writeFileSync(
    path.join(REPORT, "compare.html"),
    `<!doctype html><meta charset="utf-8"><title>Noto Sans and Noto Serif strokes</title><style>body{font:14px system-ui;margin:24px}main{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;padding:10px;border:1px solid #ccc;border-radius:8px}figcaption{font-size:20px;margin-bottom:6px}small{font-size:11px;color:#666}figure svg+svg{margin-left:14px}p{color:#b00020;margin:6px 0 0}</style><h1>Noto Sans (left) and Noto Serif (right)</h1><p style="color:#444">Numbers mark where each stroke starts. Arrows show its direction. Red is ink the brush does not reach.</p><main>${cards.join("")}</main>`
  );
  console.log(`Side-by-side view: ${path.relative(ROOT, path.join(REPORT, "compare.html"))}`);
};

const commands = { outlines, assemble, check };

if (require.main === module) {
  const command = commands[process.argv[2]];
  if (!command) {
    console.error(`Usage: node node/serifSvgs.js ${Object.keys(commands).join("|")}`);
    process.exitCode = 1;
  } else {
    command().catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  }
}

module.exports = { readSvg, writeSvg, letterFile, letterText, LETTERS };
