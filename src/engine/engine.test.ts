import { describe, expect, it } from "vitest";
import * as E from "./index";
import { referenceCases } from "./referenceCases";

describe("normal quantile", () => {
  it.each([
    [0.975, 1.959963985],
    [0.8, 0.841621234],
    [0.9, 1.281551566],
    [0.995, 2.575829304],
    [0.5, 0],
    [0.001, -3.090232306],
  ])("Φ⁻¹(%f) ≈ %f", (p, z) => {
    expect(E.normalQuantile(p)).toBeCloseTo(z, 7);
  });
});

describe("reference cases", () => {
  it.each(referenceCases.map((c) => [c.id, c] as const))("%s", (_id, c) => {
    expect(c.run()).toEqual(c.expected);
  });
});

describe("behaviour", () => {
  it("unequal allocation gives n2 = k·n1", () => {
    const [n1, n2] = E.twoProportions({ p1: 0.5, p2: 0.3, ratio: 2 });
    expect(n2).toBeCloseTo(2 * n1, 9);
  });

  it("case-control is symmetric in OR vs 1/OR direction of difference", () => {
    const a = E.caseControl({ p0: 0.3, oddsRatio: 2 });
    const p1 = 0.6 / 1.3;
    expect(a[0]).toBeCloseTo(E.twoProportions({ p1, p2: 0.3 })[0], 9);
  });

  it("higher power and stricter alpha need more participants", () => {
    const base = E.twoMeans({ delta: 0.5, sd: 1 })[0];
    expect(E.twoMeans({ delta: 0.5, sd: 1, power: 0.9 })[0]).toBeGreaterThan(base);
    expect(E.twoMeans({ delta: 0.5, sd: 1, alpha: 0.01 })[0]).toBeGreaterThan(base);
  });

  it("one-sided test needs fewer participants", () => {
    expect(E.twoMeans({ delta: 0.5, sd: 1, sides: 1 })[0]).toBeLessThan(E.twoMeans({ delta: 0.5, sd: 1 })[0]);
  });

  it("diagnostic picks the larger of sensitivity / specificity requirements", () => {
    const d = E.diagnosticDetail({ prevalence: 0.1, sensitivity: 0.9, specificity: 0.9, d: 0.05 });
    expect(d.drivenBy).toBe("sensitivity");
  });

  it("negative correlation gives the same size as positive", () => {
    expect(E.correlation({ r: -0.3 })).toEqual(E.correlation({ r: 0.3 }));
  });

  it("reports base size before adjustments", () => {
    const r = E.finalize(E.singleProportion({ p: 0.5, d: 0.05 }), { dropout: 0.1 });
    expect(r.baseGroups).toEqual([385]);
    expect(r.groups).toEqual([427]); // 384.16 / 0.9 = 426.8
  });
});

describe("input validation", () => {
  it.each([
    ["proportion = 0", () => E.singleProportion({ p: 0, d: 0.05 })],
    ["proportion > 1", () => E.singleProportion({ p: 1.2, d: 0.05 })],
    ["negative SD", () => E.singleMean({ sd: -1, d: 1 })],
    ["equal proportions", () => E.twoProportions({ p1: 0.3, p2: 0.3 })],
    ["OR = 1", () => E.caseControl({ p0: 0.3, oddsRatio: 1 })],
    ["RR·p0 ≥ 1", () => E.cohort({ p0: 0.6, relativeRisk: 2 })],
    ["r = 1", () => E.correlation({ r: 1 })],
    ["dropout = 1", () => E.finalize([100], { dropout: 1 })],
    ["FPC on two groups", () => E.finalize([100, 100], { populationSize: 500 })],
    ["diagnostic without Se/Sp", () => E.diagnostic({ prevalence: 0.2, d: 0.05 })],
  ])("rejects %s", (_name, fn) => {
    expect(fn).toThrow(RangeError);
  });
});
