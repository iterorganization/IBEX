import { expect } from 'chai';
import {
  contourLevels,
  finiteRange,
  formatLogValue,
  levelTicks,
  log10Matrix,
  logColorbarTicks,
  logDecadeLevels,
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
    const levels = contourLevels([[-3.2, 2.7]], 13)!;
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
      logDecadeLevels([
        [-2.5, null],
        [1.2, 0.3],
      ]),
    ).to.deep.equal({
      start: -2,
      end: 1,
      size: 1,
    });
  });

  it('gives up below two powers of ten', () => {
    expect(logDecadeLevels([[0.1, 0.9]])).to.equal(null);
    expect(logDecadeLevels([[]])).to.equal(null);
  });
});
