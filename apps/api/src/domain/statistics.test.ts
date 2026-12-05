import { describe, expect, it } from "vitest";
import {
  clamp,
  mean,
  median,
  medianAbsoluteDeviation,
  robustZScore,
  round,
  sum,
} from "./statistics";

describe("robust statistics helpers", () => {
  it("computes sum, mean, median, clamp, and round accurately", () => {
    expect(sum([10, 20, 30])).toBe(60);
    expect(mean([])).toBe(0);
    expect(mean([10, 20, 30])).toBe(20);
    expect(median([])).toBe(0);
    expect(median([10, 50, 20])).toBe(20);
    expect(median([10, 20, 30, 40])).toBe(25);
    expect(clamp(-5, 0, 100)).toBe(0);
    expect(clamp(120, 0, 100)).toBe(100);
    expect(round(12.3456, 2)).toBe(12.35);
  });

  it("calculates MAD and robust z-scores without distortion from outliers", () => {
    const population = [100, 102, 98, 101, 99, 10_000];
    expect(medianAbsoluteDeviation(population)).toBe(1.5);
    expect(robustZScore(100.5, population)).toBe(0);
    expect(Math.abs(robustZScore(100, population))).toBeLessThan(0.5);
    expect(robustZScore(10_000, population)).toBeGreaterThan(1_000);
  });

  it("handles zero MAD populations safely", () => {
    const constant = [50, 50, 50, 50];
    expect(robustZScore(50, constant)).toBe(0);
    expect(robustZScore(75, constant)).toBe(6);
    expect(robustZScore(25, constant)).toBe(-6);
  });
});
