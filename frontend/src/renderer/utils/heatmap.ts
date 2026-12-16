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
