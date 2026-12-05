/** Sums a list of numeric values. */
export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Computes the arithmetic mean, returning 0 for an empty array. */
export function mean(values: number[]): number {
  return values.length === 0 ? 0 : sum(values) / values.length;
}

/** Computes the median of a numeric array, returning 0 when empty. */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const middleValue = sorted[middle] ?? 0;
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? middleValue) + middleValue) / 2
    : middleValue;
}

/** Computes the median absolute deviation (MAD) around the population median. */
export function medianAbsoluteDeviation(values: number[]): number {
  const center = median(values);
  return median(values.map((value) => Math.abs(value - center)));
}

/** Computes a MAD-normalized robust z-score, with safe zero-MAD fallback. */
export function robustZScore(value: number, population: number[]): number {
  const center = median(population);
  const deviation = medianAbsoluteDeviation(population);
  if (deviation === 0) {
    return value === center ? 0 : Math.sign(value - center) * 6;
  }
  return (0.6745 * (value - center)) / deviation;
}

/** Clamps a number between minimum and maximum bounds. */
export function clamp(value: number, minimum = 0, maximum = 100): number {
  return Math.min(maximum, Math.max(minimum, value));
}

/** Rounds a number to the specified decimal places. */
export function round(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
