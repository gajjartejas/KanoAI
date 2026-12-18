"""Compare Kano's cropped outlines and animation paths with shaped source SVGs."""
import json
import xml.etree.ElementTree as ET
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from svgpathtools import parse_path
from svgpathtools.parser import parse_transform
from svgpathtools.path import transform

ROOT = Path(__file__).resolve().parents[1]
KANO = ROOT.parent / 'Kano'
LANG = KANO / 'app/assets/lang'
LABEL = '{http://www.inkscape.org/namespaces/inkscape}label'


def sample(paths):
    # Sample each segment separately so short marks survive long compound paths.
    points = [segment.point(t) for curve in paths for segment in curve
              for t in np.linspace(0, 1, max(4, int(segment.length() * 5)))]
    return np.array([(z.real, z.imag) for z in points])


def distance(points, reference):
    return cKDTree(reference).query(points)[0].max()


def compare(entry):
    key, asset, padding = entry
    _, section, name = key.split('/', 2)
    folder = {'barakhadi': 'barakhdi', 'numbers': 'numerals'}.get(section, section)
    original = ET.parse(ROOT / 'resources' / folder / 'svgs' / name)
    offset = complex(padding['left'], padding['top'])
    source = sample([parse_path(p.attrib['d']).translated(-offset)
                     for p in original.findall('{*}path')])
    outlines, strokes = [], []
    for group in ET.parse(KANO / 'assets' / asset).findall('{*}g'):
        matrix = parse_transform(group.get('transform', ''))
        for element in group.findall('{*}path'):
            paths = strokes if 's' in element.attrib[LABEL] else outlines
            paths.append(transform(parse_path(element.attrib['d']), matrix))
    border, ink = sample(outlines), sample(strokes)
    # Both directions matter. A missing dot and an extra dot fail opposite checks.
    error = max(distance(source, border), distance(border, source))
    coverage = max(distance(source, ink), distance(ink, source))
    return key, error, coverage


def entries():
    letters = {item['gu']: item['svg'] for section in ('consonants', 'vowels')
               for item in json.loads((LANG / section / f'{section}.json').read_text())}
    kakko = json.loads((ROOT / 'resources/kakko/kakko.json').read_text())
    aliases = {item['id']: item['gu'] for item in kakko}
    for key, padding in json.loads((LANG / 'svgPaddingConfig.json').read_text()).items():
        asset = key
        if key.startswith('svgs/kakko/'):
            letter = aliases[int(Path(key).stem.split('_')[0])]
            asset = letters.get(letter, key)
        elif key.startswith('svgs/numbers/'):
            asset = key.replace('.svg', '_num.svg')
        yield key, asset, padding


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(compare, entries(), chunksize=8))
    # Canvas units at 100pt. Allow rounding and the distance from the center
    # of a pen stroke to its outer edge, including intersections.
    failures = [(key, error, coverage) for key, error, coverage in results
                if error > 0.5 or coverage > 4.5]
    for key, error, coverage in failures:
        print(f'{key} outline={error:.2f} stroke={coverage:.2f}')
    print(f'Checked {len(results)} guides, {len(failures)} failures')
    raise SystemExit(bool(failures))
