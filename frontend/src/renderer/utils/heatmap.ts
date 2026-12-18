import type { ColorRangeMode } from '../types';

export type ContourLevels = { start: number; end: number; size: number };

/** Smallest and largest value of what a 2D plot colours. */
export type ValueRange = { min: number; max: number };

type Matrix = readonly (readonly unknown[])[] | undefined | null;

/**
 * @description Smallest and largest finite numbers of a matrix, ignoring
 * null, NaN, infinities and non-numeric cells.
 * @returns The range, or null when the matrix holds no finite number
 */
export function finiteRange(z: Matrix): ValueRange | null {
  if (!z) return null;
  let min = Infinity;
  let max = -Infinity;
  for (const row of z) {
    if (!row) continue;
    for (const value of row) {
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  return min <= max ? { min, max } : null;
}

/**
 * @description Evenly spaced contour levels giving exactly `count` isolines
 * strictly inside `range`. Plotly's own `ncontours` is only an upper bound (it
 * rounds to "nice" levels), hence explicit start/end/size.
 * @param range What the colours span: the slice drawn (`finiteRange`) or a
 * range fixed across slices
 * @param count The number of isolines wanted
 * @returns The levels, or null when they cannot be built (count < 1, no
 * range, flat range): the caller then falls back to Plotly's levels
 */
export function contourLevels(
  range: ValueRange | null,
  count: number,
): ContourLevels | null {
  if (!Number.isFinite(count) || count < 1) return null;
  if (!range || !(range.max > range.min)) return null;
  const n = Math.floor(count);
  const size = (range.max - range.min) / (n + 1);
  const start = range.min + size;
  return { start, end: start + (n - 1) * size, size };
}

/**
 * @description log10 of every cell, for a heatmap drawn on a log colour scale.
 * Cells that have no logarithm (zero, negative, non-numeric) become null,
 * which Plotly leaves blank.
 */
export function log10Matrix(z: Matrix): (number | null)[][] {
  return (z ?? []).map((row) =>
    (row ?? []).map((value) =>
      typeof value === 'number' && value > 0 && Number.isFinite(value)
        ? Math.log10(value)
        : null,
    ),
  );
}

/**
 * @description Colorbar ticks of a log10 colour scale, labelled with the
 * original values at each power of ten.
 * @param range The log10 range coloured, e.g. `finiteRange` of a matrix
 * returned by `log10Matrix`
 * @returns tickvals/ticktext, or null when the range spans fewer than two
 * powers of ten: Plotly's own ticks (of the log10 values) are then kept
 */
export function logColorbarTicks(
  range: ValueRange | null,
): { tickvals: number[]; ticktext: string[] } | null {
  if (!range) return null;
  const first = Math.ceil(range.min);
  const last = Math.floor(range.max);
  if (last - first < 1) return null;
  // Keep about ten labels at most on wide ranges
  const step = Math.max(1, Math.ceil((last - first + 1) / 10));
  const tickvals: number[] = [];
  for (let power = first; power <= last; power += step) tickvals.push(power);
  return {
    tickvals,
    ticktext: tickvals.map((power) => `10<sup>${power}</sup>`),
  };
}

/**
 * @description The value 10^`level` as text, to 3 significant digits: plain
 * digits from 0.01 to 999, else a power of ten (`3.16×10<sup>-4</sup>`), in
 * the style of the log colorbar ticks.
 */
export function formatLogValue(level: number): string {
  const [mantissa, exponentText] = Math.pow(10, level)
    .toExponential(2)
    .split('e');
  const exponent = Number(exponentText);
  if (exponent >= -2 && exponent <= 2) {
    return String(Number(Math.pow(10, level).toPrecision(3)));
  }
  const digits = String(Number(mantissa));
  return `${digits === '1' ? '' : `${digits}×`}10<sup>${exponent}</sup>`;
}

/**
 * @description Colorbar ticks at each contour level of a log10 matrix,
 * labelled with the values themselves. Plotly writes the isoline labels with
 * the colorbar's tick text when a tick falls on the level, so this is also
 * what makes those labels show values rather than their log10.
 */
export function levelTicks(levels: ContourLevels): {
  tickvals: number[];
  ticktext: string[];
} {
  const count = Math.round((levels.end - levels.start) / levels.size) + 1;
  const tickvals: number[] = [];
  for (let i = 0; i < count; i++) {
    tickvals.push(levels.start + i * levels.size);
  }
  return { tickvals, ticktext: tickvals.map(formatLogValue) };
}

/**
 * @description One contour level per power of ten inside a log10 range: the
 * automatic levels of a log scale, on round values.
 * @returns The levels, or null when the range spans fewer than two powers of
 * ten
 */
export function logDecadeLevels(
  range: ValueRange | null,
): ContourLevels | null {
  if (!range) return null;
  const start = Math.ceil(range.min);
  const end = Math.floor(range.max);
  return end - start >= 1 ? { start, end, size: 1 } : null;
}

/**
 * @description Smallest and largest finite number of a nested array of any
 * depth - a whole N-D payload, every slice of it - without flattening a copy.
 * Null, NaN, infinities and non-numeric cells are ignored.
 * @param positiveOnly Keep only values above zero, the ones a log scale draws
 * @returns The range, or null when the payload holds no such number
 */
export function payloadRange(
  payload: unknown,
  positiveOnly = false,
): ValueRange | null {
  let min = Infinity;
  let max = -Infinity;
  const stack: unknown[] = [payload];
  while (stack.length) {
    const item = stack.pop();
    if (Array.isArray(item)) {
      for (const value of item) {
        if (Array.isArray(value)) {
          stack.push(value);
        } else if (
          typeof value === 'number' &&
          Number.isFinite(value) &&
          (!positiveOnly || value > 0)
        ) {
          if (value < min) min = value;
          if (value > max) max = value;
        }
      }
    }
  }
  return min <= max ? { min, max } : null;
}

/**
 * @description The colour range a 2D plot keeps whatever slice the sliders
 * show, in the units it colours (log10 of the values on a log scale).
 * @param mode 'slice' (or unset) fixes nothing; 'all' spans `fullRange`;
 * 'manual' spans `min`..`max`, each unset or unusable bound (on a log scale,
 * one <= 0) taken from `fullRange`
 * @param fullRange `payloadRange` of the whole payload, in data units, of
 * positive values only on a log scale
 * @returns The range, or null to let the colours follow the slice shown -
 * also when it would be empty or inverted
 */
export function fixedColorRange(
  mode: ColorRangeMode | undefined,
  fullRange: ValueRange | null,
  logScale: boolean,
  manualMin?: number,
  manualMax?: number,
): ValueRange | null {
  if (!mode || mode === 'slice') return null;
  const usable = (bound: number | undefined) =>
    mode === 'manual' &&
    typeof bound === 'number' &&
    Number.isFinite(bound) &&
    (!logScale || bound > 0);
  const min = usable(manualMin) ? manualMin : fullRange?.min;
  const max = usable(manualMax) ? manualMax : fullRange?.max;
  if (min === undefined || max === undefined) return null;
  const range = logScale
    ? { min: Math.log10(min), max: Math.log10(max) }
    : { min, max };
  return range.max > range.min ? range : null;
}

/**
 * @description A log10 matrix for isolines, whose cells without a logarithm
 * (values of zero or below) hold `floor` instead of null. Plotly fills null
 * cells of a contour trace by interpolation - slow, and it draws isolines
 * where the values have no logarithm; a floor below every level draws none.
 * @param z The values themselves
 * @param logZ `log10Matrix(z)`
 * @param floor A value below the colour range and every isoline level
 */
export function floorNonPositive(
  z: Matrix,
  logZ: (number | null)[][],
  floor: number,
): (number | null)[][] {
  return logZ.map((row, i) =>
    row.map((value, j) => {
      if (value !== null) return value;
      const original = z?.[i]?.[j];
      return typeof original === 'number' && original <= 0 ? floor : null;
    }),
  );
}

/** A Plotly colour scale: [position in 0..1, CSS colour] stops. */
export type ColorStops = [number, string][];

/**
 * The Plotly colour scales offered for 2-D plots, grouped as the Select shows
 * them. Some sequential ones (Greys, Blues, Reds, ...) run dark to light as
 * Plotly defines them; "Reverse" flips any of them.
 */
export const COLORSCALE_GROUPS: { group: string; items: string[] }[] = [
  {
    group: 'Sequential',
    items: [
      'Viridis',
      'Cividis',
      'Greys',
      'Blues',
      'Greens',
      'Reds',
      'YlGnBu',
      'YlOrRd',
      'Hot',
      'Blackbody',
      'Electric',
      'Earth',
    ],
  },
  { group: 'Diverging', items: ['RdBu', 'Bluered', 'Picnic', 'Portland'] },
  { group: 'Rainbow', items: ['Jet', 'Rainbow'] },
];

/** A colour scale run the other way: the colour at t moves to 1 - t. */
export function reverseColorscale(scale: ColorStops): ColorStops {
  return scale.map(([p, c]) => [1 - p, c] as [number, string]).reverse();
}

const TRANSPARENT = 'rgba(0,0,0,0)';
// Width of a hard step between two stops of a colour scale
const STEP = 1e-9;

/** The [r, g, b] of a `#rrggbb` or `rgb(r, g, b)` colour. */
function parseColor(color: string): [number, number, number] {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) return [1, 2, 3].map((i) => parseInt(hex[i], 16)) as never;
  const rgb = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
  return [rgb[0], rgb[1], rgb[2]];
}

/** The colour at `t` (0..1) of a scale, interpolated in RGB like Plotly. */
export function colorAt(scale: ColorStops, t: number): string {
  const x = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < scale.length - 1 && scale[i][0] < x) i++;
  const [p0, c0] = scale[i - 1];
  const [p1, c1] = scale[i];
  const f = p1 > p0 ? (x - p0) / (p1 - p0) : 0;
  const a = parseColor(c0);
  const b = parseColor(c1);
  const mix = a.map((v, k) => Math.round(v + f * (b[k] - v)));
  return `rgb(${mix.join(',')})`;
}

/**
 * The colours of a 2-D plot on a log scale whose cells without a logarithm
 * hold `floor`, a value just below every other one: transparent at the floor,
 * so those cells stay blank, as Plotly leaves blank cells. Plotly itself
 * would clip the whole trace around blank cells, isolines included, and
 * interpolate them on every redraw.
 *
 * - `zmin` is the floor: the scale returned spans [floor, range.max].
 * - Values in [floor, base] are transparent, with `base` the lowest value
 *   drawn: the bottom of the colour range, or lower values of the slice.
 * - Values between `base` and `range.min` (below a manual range) take the
 *   lowest colour, as Plotly gives values below `zmin`.
 * - With `levels`, one flat colour per band between levels, as Plotly fills
 *   isolines: band k of n levels takes the colour at k/n of the scale.
 */
export function floorColorscale(
  scale: ColorStops,
  range: ValueRange,
  base: number,
  floor: number,
  levels?: { start: number; end: number; size: number } | null,
): ColorStops {
  const span = range.max - floor;
  const at = (value: number) =>
    Math.min(1, Math.max(0, (value - floor) / span));
  const bottom = at(base);
  const stops: ColorStops = [
    [0, TRANSPARENT],
    [bottom, TRANSPARENT],
  ];
  const push = (position: number, color: string) => {
    const last = stops[stops.length - 1][0];
    stops.push([Math.max(position, last + STEP), color]);
  };
  if (levels) {
    const count = Math.round((levels.end - levels.start) / levels.size) + 1;
    push(bottom, colorAt(scale, 0));
    for (let k = 1; k <= count; k++) {
      const level = at(levels.start + (k - 1) * levels.size);
      push(level, colorAt(scale, (k - 1) / count));
      push(level, colorAt(scale, k / count));
    }
  } else {
    push(bottom, scale[0][1]);
    const low = at(range.min);
    for (const [position, color] of scale) {
      push(low + position * (1 - low), color);
    }
  }
  // Plotly wants the last stop at 1 exactly
  const last = stops[stops.length - 1];
  if (last[0] < 1) stops.push([1, last[1]]);
  else last[0] = 1;
  return stops;
}

/**
 * @description Like `floorNonPositive`, but each cell without a logarithm
 * gets its own floor, from its positive neighbours (left, right, up, down):
 * the value for which interpolating in log10 between the neighbour and the
 * cell reaches `threshold` where interpolating the values themselves reaches
 * zero. A colour scale transparent below `threshold` then leaves blank the
 * region beyond the zero line, which runs between grid points, instead of
 * small blank diamonds around the cells <= 0. Cells with no positive
 * neighbour get `threshold - depth`.
 * @param z The values themselves
 * @param logZ `log10Matrix(z)`
 * @param threshold The lowest value coloured, in log10
 * @param depth How far below `threshold` the cells inside the region go
 */
export function zeroCrossingFloor(
  z: Matrix,
  logZ: (number | null)[][],
  threshold: number,
  depth: number,
): (number | null)[][] {
  const value = (i: number, j: number) => {
    const v = z?.[i]?.[j];
    return typeof v === 'number' ? v : null;
  };
  return logZ.map((row, i) =>
    row.map((logValue, j) => {
      if (logValue !== null) return logValue;
      const own = value(i, j);
      if (own === null || !(own <= 0)) return null;
      let sum = 0;
      let count = 0;
      for (const [di, dj] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        const positive = value(i + di, j + dj);
        if (positive === null || !(positive > 0)) continue;
        const logPositive = logZ[i + di]?.[j + dj];
        if (logPositive == null) continue;
        // Where the values reach zero, from the neighbour towards the cell
        const zero = positive / (positive - own);
        sum += logPositive + (threshold - logPositive) / zero;
        count++;
      }
      return count
        ? Math.min(sum / count, threshold - 1e-9 * depth)
        : threshold - depth;
    }),
  );
}
