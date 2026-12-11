export type ContourLevels = { start: number; end: number; size: number };

type Matrix = readonly (readonly unknown[])[] | undefined | null;

/**
 * @description Smallest and largest finite numbers of a matrix, ignoring
 * null, NaN, infinities and non-numeric cells.
 * @returns The range, or null when the matrix holds no finite number
 */
export function finiteRange(z: Matrix): { min: number; max: number } | null {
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
 * strictly inside the range of `z`. Plotly's own `ncontours` is only an upper
 * bound (it rounds to "nice" levels), hence explicit start/end/size.
 * @param z The 2D matrix drawn; non-finite and non-numeric cells are ignored
 * @param count The number of isolines wanted
 * @returns The levels, or null when they cannot be built (count < 1, no
 * finite value, flat field): the caller then falls back to Plotly's levels
 */
export function contourLevels(z: Matrix, count: number): ContourLevels | null {
  if (!Number.isFinite(count) || count < 1) return null;
  const range = finiteRange(z);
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
 * @description Colorbar ticks of a log10 matrix, labelled with the original
 * values at each power of ten.
 * @param logZ A matrix returned by `log10Matrix`
 * @returns tickvals/ticktext, or null when the range spans fewer than two
 * powers of ten: Plotly's own ticks (of the log10 values) are then kept
 */
export function logColorbarTicks(
  logZ: Matrix,
): { tickvals: number[]; ticktext: string[] } | null {
  const range = finiteRange(logZ);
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
