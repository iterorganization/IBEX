// ts-node reads only the files a test imports, so the ambient typing of
// Plotly's colour scales is pulled in here.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="../types/plotly-scales.d.ts" />
import { expect } from 'chai';
import {
  contourLevels,
  finiteRange,
  fixedColorRange,
  payloadRange,
  formatLogValue,
  levelTicks,
  log10Matrix,
  logColorbarTicks,
  logDecadeLevels,
  floorNonPositive,
  colorAt,
  floorColorscale,
  zeroCrossingFloor,
  reverseColorscale,
  COLORSCALE_GROUPS,
} from './heatmap';
import { scales as plotlyScales } from 'plotly.js/src/components/colorscale/scales';

const levelCount = (levels: { start: number; end: number; size: number }) =>
  Math.round((levels.end - levels.start) / levels.size) + 1;

describe('finiteRange', () => {
  it('ignores null, NaN, infinite and non-numeric cells', () => {
    expect(
      finiteRange([
        [null, NaN, 2],
        [Infinity, 'a', -8],
      ]),
    ).to.deep.equal({ min: -8, max: 2 });
  });

  it('returns null without any finite number', () => {
    expect(finiteRange([[null, NaN]])).to.equal(null);
    expect(finiteRange([])).to.equal(null);
    expect(finiteRange(undefined)).to.equal(null);
  });
});

describe('contourLevels', () => {
  const z = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 11],
  ];

  it('gives exactly the requested number of levels inside the range', () => {
    for (const count of [1, 2, 10, 37]) {
      const levels = contourLevels(finiteRange(z), count);
      expect(levelCount(levels)).to.equal(count);
      expect(levels.start).to.be.greaterThan(0);
      expect(levels.end).to.be.lessThan(11);
    }
  });

  it('spaces the levels evenly between min and max', () => {
    expect(contourLevels(finiteRange(z), 10)).to.deep.equal({
      start: 1,
      end: 10,
      size: 1,
    });
  });

  it('puts a single level in the middle of the range', () => {
    const levels = contourLevels(finiteRange(z), 1);
    expect(levels.start).to.equal(5.5);
    expect(levels.end).to.equal(5.5);
  });

  it('builds the same levels from a range fixed across slices', () => {
    const fixed = { min: -10, max: 30 };
    expect(contourLevels(fixed, 3)).to.deep.equal({
      start: 0,
      end: 20,
      size: 10,
    });
  });

  it('returns null when levels cannot be built', () => {
    expect(contourLevels(finiteRange(z), 0)).to.equal(null);
    expect(contourLevels(finiteRange(z), NaN)).to.equal(null);
    expect(contourLevels({ min: 3, max: 3 }, 5)).to.equal(null);
    expect(contourLevels({ min: 4, max: 3 }, 5)).to.equal(null);
    expect(contourLevels(null, 5)).to.equal(null);
  });
});

describe('log10Matrix', () => {
  it('takes log10 of positive cells and blanks the others', () => {
    expect(
      log10Matrix([
        [1, 10, 1000],
        [0, -5, null],
        [NaN, Infinity, 'a'],
      ]),
    ).to.deep.equal([
      [0, 1, 3],
      [null, null, null],
      [null, null, null],
    ]);
  });

  it('leaves its input untouched', () => {
    const z = [[100]];
    log10Matrix(z);
    expect(z).to.deep.equal([[100]]);
  });
});

describe('logColorbarTicks', () => {
  it('labels each power of ten with its value', () => {
    expect(logColorbarTicks({ min: -1.5, max: 2.7 })).to.deep.equal({
      tickvals: [-1, 0, 1, 2],
      ticktext: [
        '10<sup>-1</sup>',
        '10<sup>0</sup>',
        '10<sup>1</sup>',
        '10<sup>2</sup>',
      ],
    });
  });

  it('keeps about ten labels on wide ranges', () => {
    const ticks = logColorbarTicks({ min: -30, max: 30 });
    expect(ticks.tickvals.length).to.be.at.most(11);
    expect(ticks.tickvals[0]).to.equal(-30);
  });

  it('gives up below two powers of ten', () => {
    expect(logColorbarTicks({ min: 0.1, max: 0.9 })).to.equal(null);
    expect(logColorbarTicks(null)).to.equal(null);
  });
});

describe('formatLogValue', () => {
  it('writes plain digits from 0.01 to 999, to 3 significant digits', () => {
    expect(formatLogValue(0)).to.equal('1');
    expect(formatLogValue(-1.5)).to.equal('0.0316');
    expect(formatLogValue(Math.log10(12.5))).to.equal('12.5');
    expect(formatLogValue(Math.log10(123.456))).to.equal('123');
  });

  it('writes a power of ten outside that range, never a negative number', () => {
    expect(formatLogValue(-4)).to.equal('10<sup>-4</sup>');
    expect(formatLogValue(-3.5)).to.equal('3.16×10<sup>-4</sup>');
    expect(formatLogValue(Math.log10(2.5e6))).to.equal('2.5×10<sup>6</sup>');
  });

  it('rounds up to the next power of ten when the digits do', () => {
    expect(formatLogValue(Math.log10(999.9))).to.equal('10<sup>3</sup>');
  });
});

describe('levelTicks', () => {
  it('puts one tick on each level, labelled with its value', () => {
    const ticks = levelTicks({ start: -2, end: 1, size: 0.5 });
    expect(ticks.tickvals).to.deep.equal([-2, -1.5, -1, -0.5, 0, 0.5, 1]);
    expect(ticks.ticktext).to.deep.equal([
      '0.01',
      '0.0316',
      '0.1',
      '0.316',
      '1',
      '3.16',
      '10',
    ]);
  });

  it('ticks the levels of contourLevels exactly', () => {
    const levels = contourLevels({ min: -3.2, max: 2.7 }, 13)!;
    const ticks = levelTicks(levels);
    expect(ticks.tickvals).to.have.length(13);
    expect(ticks.tickvals[0]).to.equal(levels.start);
    expect(ticks.tickvals[12]).to.be.closeTo(levels.end, 1e-12);
    ticks.ticktext.forEach((text) => expect(text).not.to.match(/^-/));
  });
});

describe('logDecadeLevels', () => {
  it('puts one level on each power of ten inside the range', () => {
    expect(
      logDecadeLevels(
        finiteRange([
          [-2.5, null],
          [1.2, 0.3],
        ]),
      ),
    ).to.deep.equal({
      start: -2,
      end: 1,
      size: 1,
    });
  });

  it('gives up below two powers of ten', () => {
    expect(logDecadeLevels({ min: 0.1, max: 0.9 })).to.equal(null);
    expect(logDecadeLevels(null)).to.equal(null);
  });
});

describe('payloadRange', () => {
  // (time, x, y): two slices with different ranges
  const payload = [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [-5, 0.5],
      [null, 20],
    ],
  ];

  it('spans every slice of a payload of any depth', () => {
    expect(payloadRange(payload)).to.deep.equal({ min: -5, max: 20 });
    expect(payloadRange([payload, [[[[100]]]]])).to.deep.equal({
      min: -5,
      max: 100,
    });
    expect(payloadRange([7, 3])).to.deep.equal({ min: 3, max: 7 });
  });

  it('ignores null, NaN, infinite and non-numeric cells', () => {
    expect(payloadRange([[[NaN, Infinity, 'a', null, 2]]])).to.deep.equal({
      min: 2,
      max: 2,
    });
  });

  it('keeps only values above zero for a log scale', () => {
    expect(payloadRange(payload, true)).to.deep.equal({ min: 0.5, max: 20 });
    expect(payloadRange([[[-1, 0]]], true)).to.equal(null);
  });

  it('returns null without any number', () => {
    expect(payloadRange([])).to.equal(null);
    expect(payloadRange([[[]]])).to.equal(null);
    expect(payloadRange(undefined)).to.equal(null);
  });
});

describe('fixedColorRange', () => {
  const full = { min: 0.01, max: 100 };

  it('fixes nothing when the colours follow the slice', () => {
    expect(fixedColorRange(undefined, full, false)).to.equal(null);
    expect(fixedColorRange('slice', full, false, 1, 2)).to.equal(null);
  });

  it('spans every slice, ignoring manual bounds', () => {
    expect(fixedColorRange('all', full, false, 1, 2)).to.deep.equal(full);
    expect(fixedColorRange('all', null, false)).to.equal(null);
  });

  it('spans the manual bounds, each unset one taken from every slice', () => {
    expect(fixedColorRange('manual', full, false, 1, 2)).to.deep.equal({
      min: 1,
      max: 2,
    });
    expect(fixedColorRange('manual', full, false, 1)).to.deep.equal({
      min: 1,
      max: 100,
    });
    expect(fixedColorRange('manual', full, false, undefined, 2)).to.deep.equal({
      min: 0.01,
      max: 2,
    });
  });

  it('works on log10 of the bounds on a log scale', () => {
    expect(fixedColorRange('all', full, true)).to.deep.equal({
      min: -2,
      max: 2,
    });
    // A bound <= 0 has no logarithm: the one of every slice is used
    expect(fixedColorRange('manual', full, true, -1, 10)).to.deep.equal({
      min: -2,
      max: 1,
    });
  });

  it('gives up on an empty or inverted range', () => {
    expect(fixedColorRange('manual', full, false, 5, 5)).to.equal(null);
    expect(fixedColorRange('manual', full, false, 5, 1)).to.equal(null);
    expect(fixedColorRange('manual', null, false, 1)).to.equal(null);
  });
});

describe('floorNonPositive', () => {
  it('floors the cells <= 0 and keeps the others', () => {
    const z = [
      [100, 0, -5],
      [null, 'x', 10],
    ];
    expect(floorNonPositive(z, log10Matrix(z), -9)).to.deep.equal([
      [2, -9, -9],
      [null, null, 1],
    ]);
  });
});

describe('colorAt', () => {
  const scale: [number, string][] = [
    [0, '#000000'],
    [1, 'rgb(200, 100, 0)'],
  ];
  it('interpolates hex and rgb stops', () => {
    expect(colorAt(scale, 0)).to.equal('rgb(0,0,0)');
    expect(colorAt(scale, 0.5)).to.equal('rgb(100,50,0)');
    expect(colorAt(scale, 2)).to.equal('rgb(200,100,0)');
  });
});

describe('floorColorscale', () => {
  const scale: [number, string][] = [
    [0, 'rgb(0,0,0)'],
    [1, 'rgb(100,100,100)'],
  ];
  const valid = (stops: [number, string][]) => {
    expect(stops[0][0]).to.equal(0);
    expect(stops[stops.length - 1][0]).to.equal(1);
    stops.forEach(([p], i) => i && expect(p).to.be.at.least(stops[i - 1][0]));
  };

  it('is transparent from the floor to the lowest value', () => {
    // floor -1, values 0..10: the scale spans 11
    const stops = floorColorscale(scale, { min: 0, max: 10 }, 0, -1);
    valid(stops);
    expect(stops[0][1]).to.equal('rgba(0,0,0,0)');
    expect(stops[1]).to.deep.equal([1 / 11, 'rgba(0,0,0,0)']);
    expect(stops[2][0]).to.be.closeTo(1 / 11, 1e-6);
    expect(stops[2][1]).to.equal('rgb(0,0,0)');
    expect(stops[stops.length - 1][1]).to.equal('rgb(100,100,100)');
  });

  it('gives one flat colour per band between levels', () => {
    // levels 2, 4, 6, 8: 5 bands, the colours at 0, 1/4, ... 1
    const stops = floorColorscale(scale, { min: 0, max: 10 }, 0, -1, {
      start: 2,
      end: 8,
      size: 2,
    });
    valid(stops);
    const colours = stops.slice(2).map(([, c]) => c);
    expect([...new Set(colours)]).to.deep.equal([
      'rgb(0,0,0)',
      'rgb(25,25,25)',
      'rgb(50,50,50)',
      'rgb(75,75,75)',
      'rgb(100,100,100)',
    ]);
    // the step to the second band sits at level 2
    const step = stops.findIndex(([, c]) => c === 'rgb(25,25,25)');
    expect(stops[step][0]).to.be.closeTo(3 / 11, 1e-6);
  });
});

describe('zeroCrossingFloor', () => {
  it('reaches the threshold where the values reach zero', () => {
    // 100 then -100: zero half way; log10 goes 2 -> floor, and must reach
    // the threshold 0 half way, so the floor is -2
    const z = [[100, -100, -100]];
    const floored = zeroCrossingFloor(z, log10Matrix(z), 0, 5);
    expect(floored[0][0]).to.equal(2);
    expect(floored[0][1]).to.be.closeTo(-2, 1e-9);
    // no positive neighbour: threshold - depth
    expect(floored[0][2]).to.equal(-5);
  });

  it('keeps blanks that are not values <= 0', () => {
    const z = [[10, null, 'x']];
    expect(zeroCrossingFloor(z, log10Matrix(z), 0, 5)).to.deep.equal([
      [1, null, null],
    ]);
  });
});

describe('reverseColorscale', () => {
  it('moves the colour at t to 1 - t, stops still ascending', () => {
    const scale: [number, string][] = [
      [0, '#000000'],
      [0.25, '#ff0000'],
      [1, '#ffffff'],
    ];
    expect(reverseColorscale(scale)).to.deep.equal([
      [0, '#ffffff'],
      [0.75, '#ff0000'],
      [1, '#000000'],
    ]);
  });

  it('reads the same colours the other way', () => {
    const scale = plotlyScales.Viridis;
    const reversed = reverseColorscale(scale);
    for (const t of [0, 0.1, 0.37, 0.5, 0.9, 1]) {
      expect(colorAt(reversed, t)).to.equal(colorAt(scale, 1 - t));
    }
  });

  it('leaves the scale given untouched', () => {
    const scale: [number, string][] = [
      [0, '#000000'],
      [1, '#ffffff'],
    ];
    reverseColorscale(scale);
    expect(scale[0]).to.deep.equal([0, '#000000']);
  });
});

describe('COLORSCALE_GROUPS', () => {
  it('offers only scales Plotly knows, each once', () => {
    const names = COLORSCALE_GROUPS.flatMap((g) => g.items);
    expect(new Set(names).size).to.equal(names.length);
    for (const name of names) expect(plotlyScales).to.have.property(name);
  });
});
