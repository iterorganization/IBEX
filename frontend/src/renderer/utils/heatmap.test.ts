import { expect } from 'chai';
import {
  contourLevels,
  finiteRange,
  log10Matrix,
  logColorbarTicks,
} from './heatmap';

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
      const levels = contourLevels(z, count);
      expect(levelCount(levels)).to.equal(count);
      expect(levels.start).to.be.greaterThan(0);
      expect(levels.end).to.be.lessThan(11);
    }
  });

  it('spaces the levels evenly between min and max', () => {
    expect(contourLevels(z, 10)).to.deep.equal({ start: 1, end: 10, size: 1 });
  });

  it('puts a single level in the middle of the range', () => {
    const levels = contourLevels(z, 1);
    expect(levels.start).to.equal(5.5);
    expect(levels.end).to.equal(5.5);
  });

  it('returns null when levels cannot be built', () => {
    expect(contourLevels(z, 0)).to.equal(null);
    expect(contourLevels(z, NaN)).to.equal(null);
    expect(contourLevels([[3, 3]], 5)).to.equal(null);
    expect(contourLevels([[null, NaN]], 5)).to.equal(null);
    expect(contourLevels(undefined, 5)).to.equal(null);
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
    expect(logColorbarTicks([[-1.5, 0.2, 2.7]])).to.deep.equal({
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
    const ticks = logColorbarTicks([[-30, 30]]);
    expect(ticks.tickvals.length).to.be.at.most(11);
    expect(ticks.tickvals[0]).to.equal(-30);
  });

  it('gives up below two powers of ten', () => {
    expect(logColorbarTicks([[0.1, 0.9]])).to.equal(null);
    expect(logColorbarTicks([[null]])).to.equal(null);
  });
});
