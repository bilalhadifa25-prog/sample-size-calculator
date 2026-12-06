/**
 * Sample-size calculators. Every formula is documented with its reference in docs/FORMULAS.md.
 * Each calculator returns UNROUNDED group sizes; rounding happens once, at the end, in finalize().
 */
import { zAlpha, zBeta } from "./normal";

export interface Adjustments {
  /** Finite population size (only meaningful for single-sample estimation designs). */
  populationSize?: number;
  /** Cluster design: average cluster size m and intra-cluster correlation. */
  clusterSize?: number;
  icc?: number;
  /** Expected dropout / non-response proportion, 0 ≤ r < 1. */
  dropout?: number;
}

export interface Result {
  /** Final, rounded-up size of each group (one element for single-sample designs). */
  groups: number[];
  total: number;
  /** Size before any adjustment, rounded up — useful for the report text. */
  baseGroups: number[];
  designEffect: number;
}

// ---------- validation helpers ----------
function prob(name: string, v: number) {
  if (!(v > 0 && v < 1)) throw new RangeError(`${name} must be between 0 and 1 (exclusive)`);
}
function positive(name: string, v: number) {
  if (!(v > 0) || !Number.isFinite(v)) throw new RangeError(`${name} must be a positive number`);
}

/** Apply adjustments in documented order (FPC → design effect → dropout), then round up. */
export function finalize(raw: number[], adj: Adjustments = {}): Result {
  let groups = [...raw];
  const baseGroups = raw.map(ceil);

  if (adj.populationSize !== undefined) {
    if (raw.length !== 1) throw new RangeError("Finite population correction applies to single-sample designs only");
    positive("Population size", adj.populationSize);
    groups = groups.map((n) => n / (1 + (n - 1) / adj.populationSize!));
  }

  let designEffect = 1;
  if (adj.clusterSize !== undefined || adj.icc !== undefined) {
    const m = adj.clusterSize ?? 1;
    const icc = adj.icc ?? 0;
    if (!(m >= 1)) throw new RangeError("Cluster size must be ≥ 1");
    if (!(icc >= 0 && icc < 1)) throw new RangeError("ICC must be between 0 and 1");
    designEffect = 1 + (m - 1) * icc;
    groups = groups.map((n) => n * designEffect);
  }

  if (adj.dropout !== undefined && adj.dropout > 0) {
    if (!(adj.dropout < 1)) throw new RangeError("Dropout must be less than 1");
    groups = groups.map((n) => n / (1 - adj.dropout!));
  }

  const rounded = groups.map(ceil);
  return { groups: rounded, total: rounded.reduce((a, b) => a + b, 0), baseGroups, designEffect };
}

/** Round up, tolerating floating-point noise (e.g. 97.0000000001 → 97). */
function ceil(x: number): number {
  return Math.ceil(x - 1e-9);
}

// ---------- 1. Single proportion ----------
export interface SingleProportionInput {
  p: number; // expected proportion
  d: number; // absolute precision (margin of error)
  alpha?: number; // default 0.05
}
export function singleProportion({ p, d, alpha = 0.05 }: SingleProportionInput): number[] {
  prob("Expected proportion", p);
  prob("Margin of error", d);
  const z = zAlpha(alpha);
  return [(z * z * p * (1 - p)) / (d * d)];
}

// ---------- 2. Single mean ----------
export interface SingleMeanInput {
  sd: number;
  d: number;
  alpha?: number;
}
export function singleMean({ sd, d, alpha = 0.05 }: SingleMeanInput): number[] {
  positive("Standard deviation", sd);
  positive("Margin of error", d);
  const z = zAlpha(alpha);
  return [(z * z * sd * sd) / (d * d)];
}

// ---------- 3. Two independent proportions (Fleiss) ----------
export interface TwoProportionsInput {
  p1: number;
  p2: number;
  alpha?: number;
  power?: number; // default 0.8
  ratio?: number; // k = n2 / n1, default 1
  continuityCorrection?: boolean;
  sides?: 1 | 2;
}
export function twoProportions({ p1, p2, alpha = 0.05, power = 0.8, ratio = 1, continuityCorrection = false, sides = 2 }: TwoProportionsInput): number[] {
  prob("Proportion in group 1", p1);
  prob("Proportion in group 2", p2);
  positive("Allocation ratio", ratio);
  if (p1 === p2) throw new RangeError("The two proportions must differ");
  const k = ratio;
  const za = zAlpha(alpha, sides);
  const zb = zBeta(power);
  const pBar = (p1 + k * p2) / (1 + k);
  const delta = Math.abs(p1 - p2);
  let n1 = (za * Math.sqrt((1 + 1 / k) * pBar * (1 - pBar)) + zb * Math.sqrt(p1 * (1 - p1) + (p2 * (1 - p2)) / k)) ** 2 / delta ** 2;
  if (continuityCorrection) {
    n1 = (n1 / 4) * (1 + Math.sqrt(1 + (2 * (k + 1)) / (n1 * k * delta))) ** 2;
  }
  return [n1, k * n1];
}

// ---------- 4. Case-control via odds ratio ----------
export interface CaseControlInput {
  p0: number; // exposure proportion among controls
  oddsRatio: number;
  alpha?: number;
  power?: number;
  ratio?: number; // controls per case
  continuityCorrection?: boolean;
}
/** Returns [cases, controls]. */
export function caseControl({ p0, oddsRatio, ratio = 1, ...rest }: CaseControlInput): number[] {
  prob("Exposure among controls", p0);
  positive("Odds ratio", oddsRatio);
  if (oddsRatio === 1) throw new RangeError("Odds ratio must differ from 1");
  const p1 = (oddsRatio * p0) / (1 + p0 * (oddsRatio - 1));
  return twoProportions({ p1, p2: p0, ratio, ...rest });
}

// ---------- 5. Cohort via relative risk ----------
export interface CohortInput {
  p0: number; // risk among unexposed
  relativeRisk: number;
  alpha?: number;
  power?: number;
  ratio?: number; // unexposed per exposed
  continuityCorrection?: boolean;
}
/** Returns [exposed, unexposed]. */
export function cohort({ p0, relativeRisk, ratio = 1, ...rest }: CohortInput): number[] {
  prob("Risk among unexposed", p0);
  positive("Relative risk", relativeRisk);
  if (relativeRisk === 1) throw new RangeError("Relative risk must differ from 1");
  const p1 = relativeRisk * p0;
  if (!(p1 < 1)) throw new RangeError("Relative risk × baseline risk must be below 1");
  return twoProportions({ p1, p2: p0, ratio, ...rest });
}

// ---------- 6. Two independent means ----------
export interface TwoMeansInput {
  delta: number; // difference to detect
  sd: number; // common SD
  alpha?: number;
  power?: number;
  ratio?: number;
  sides?: 1 | 2;
}
export function twoMeans({ delta, sd, alpha = 0.05, power = 0.8, ratio = 1, sides = 2 }: TwoMeansInput): number[] {
  positive("Difference", Math.abs(delta));
  positive("Standard deviation", sd);
  positive("Allocation ratio", ratio);
  const za = zAlpha(alpha, sides);
  const zb = zBeta(power);
  const n1 = ((1 + 1 / ratio) * sd * sd * (za + zb) ** 2) / (delta * delta) + (za * za) / 4; // Guenther correction
  return [n1, ratio * n1];
}

// ---------- 7. Paired means ----------
export interface PairedMeansInput {
  delta: number; // mean of the differences
  sdDiff: number; // SD of the differences
  alpha?: number;
  power?: number;
  sides?: 1 | 2;
}
export function pairedMeans({ delta, sdDiff, alpha = 0.05, power = 0.8, sides = 2 }: PairedMeansInput): number[] {
  positive("Difference", Math.abs(delta));
  positive("SD of differences", sdDiff);
  const za = zAlpha(alpha, sides);
  const zb = zBeta(power);
  return [((za + zb) ** 2 * sdDiff * sdDiff) / (delta * delta) + (za * za) / 2];
}

// ---------- 8. Correlation ----------
export interface CorrelationInput {
  r: number;
  alpha?: number;
  power?: number;
  sides?: 1 | 2;
}
export function correlation({ r, alpha = 0.05, power = 0.8, sides = 2 }: CorrelationInput): number[] {
  if (!(Math.abs(r) > 0 && Math.abs(r) < 1)) throw new RangeError("Correlation must be between -1 and 1, and not 0");
  const c = 0.5 * Math.log((1 + Math.abs(r)) / (1 - Math.abs(r)));
  return [((zAlpha(alpha, sides) + zBeta(power)) / c) ** 2 + 3];
}

// ---------- 9. Diagnostic accuracy (Buderer) ----------
export interface DiagnosticInput {
  prevalence: number;
  sensitivity?: number;
  specificity?: number;
  d: number; // precision for Se / Sp
  alpha?: number;
}
export interface DiagnosticDetail {
  diseased: number; // needed with the condition (unrounded)
  total: number; // total to recruit (unrounded) — larger of the two requirements
  drivenBy: "sensitivity" | "specificity";
}
export function diagnosticDetail({ prevalence, sensitivity, specificity, d, alpha = 0.05 }: DiagnosticInput): DiagnosticDetail {
  prob("Prevalence", prevalence);
  prob("Precision", d);
  if (sensitivity === undefined && specificity === undefined) throw new RangeError("Provide sensitivity, specificity, or both");
  const z2 = zAlpha(alpha) ** 2;
  let bySe = 0;
  let bySp = 0;
  if (sensitivity !== undefined) {
    prob("Sensitivity", sensitivity);
    bySe = (z2 * sensitivity * (1 - sensitivity)) / (d * d) / prevalence;
  }
  if (specificity !== undefined) {
    prob("Specificity", specificity);
    bySp = (z2 * specificity * (1 - specificity)) / (d * d) / (1 - prevalence);
  }
  const total = Math.max(bySe, bySp);
  return { total, diseased: total * prevalence, drivenBy: bySe >= bySp ? "sensitivity" : "specificity" };
}
export function diagnostic(input: DiagnosticInput): number[] {
  return [diagnosticDetail(input).total];
}
