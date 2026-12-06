/**
 * Reference cases: inputs + the published/hand-calculated answer.
 * Used by the automated tests AND by scripts/report.ts to produce docs/VALIDATION.md.
 * "source" states exactly where the expected value comes from.
 */
import * as E from "./calculators";

export interface ReferenceCase {
  id: string;
  title: string;
  inputs: string;
  expected: number[]; // per group
  source: string;
  run: () => number[]; // returns final rounded groups
}

const f = (raw: number[], adj?: E.Adjustments) => E.finalize(raw, adj).groups;

export const referenceCases: ReferenceCase[] = [
  {
    id: "prop-1",
    title: "نسبة واحدة",
    inputs: "p=0.50, d=0.05, CI 95%",
    expected: [385],
    source: "Lwanga & Lemeshow (WHO 1991); OpenEpi",
    run: () => f(E.singleProportion({ p: 0.5, d: 0.05 })),
  },
  {
    id: "prop-2",
    title: "نسبة واحدة",
    inputs: "p=0.20, d=0.05, CI 95%",
    expected: [246],
    source: "OpenEpi",
    run: () => f(E.singleProportion({ p: 0.2, d: 0.05 })),
  },
  {
    id: "prop-fpc",
    title: "نسبة واحدة + مجتمع محدود",
    inputs: "p=0.50, d=0.05, N=1000",
    expected: [278],
    source: "OpenEpi",
    run: () => f(E.singleProportion({ p: 0.5, d: 0.05 }), { populationSize: 1000 }),
  },
  {
    id: "mean-1",
    title: "متوسط واحد",
    inputs: "σ=10, d=2, CI 95%",
    expected: [97],
    source: "حساب يدوي: 1.96²×100/4 = 96.04",
    run: () => f(E.singleMean({ sd: 10, d: 2 })),
  },
  {
    id: "2prop",
    title: "نسبتان مستقلتان (Fleiss)",
    inputs: "p1=0.50, p2=0.30, α=0.05, power 80%",
    expected: [93, 93],
    source: "حساب يدوي بمعادلة Fleiss = 92.998",
    run: () => f(E.twoProportions({ p1: 0.5, p2: 0.3 })),
  },
  {
    id: "2prop-cc",
    title: "نسبتان + تصحيح الاستمرارية",
    inputs: "p1=0.50, p2=0.30, α=0.05, power 80%",
    expected: [103, 103],
    source: "حساب يدوي بمعادلة Fleiss CC = 102.76",
    run: () => f(E.twoProportions({ p1: 0.5, p2: 0.3, continuityCorrection: true })),
  },
  {
    id: "cc-or",
    title: "حالات وشواهد (OR)",
    inputs: "p0=0.30, OR=2, α=0.05, power 80%",
    expected: [141, 141],
    source: "حساب يدوي: p1=0.4615 ثم Fleiss = 140.66",
    run: () => f(E.caseControl({ p0: 0.3, oddsRatio: 2 })),
  },
  {
    id: "cohort-rr",
    title: "أترابية (RR)",
    inputs: "p0=0.20, RR=2, α=0.05, power 80%",
    expected: [82, 82],
    source: "حساب يدوي: p1=0.40 ثم Fleiss = 81.22",
    run: () => f(E.cohort({ p0: 0.2, relativeRisk: 2 })),
  },
  {
    id: "2mean-d05",
    title: "متوسطان مستقلان",
    inputs: "d=0.5, α=0.05, power 80%",
    expected: [64, 64],
    source: "G*Power 3.1 (t-test)",
    run: () => f(E.twoMeans({ delta: 0.5, sd: 1 })),
  },
  {
    id: "2mean-d02",
    title: "متوسطان مستقلان",
    inputs: "d=0.2, α=0.05, power 80%",
    expected: [394, 394],
    source: "G*Power 3.1 (t-test)",
    run: () => f(E.twoMeans({ delta: 0.2, sd: 1 })),
  },
  {
    id: "2mean-d08",
    title: "متوسطان مستقلان",
    inputs: "d=0.8, α=0.05, power 80%",
    expected: [26, 26],
    source: "G*Power 3.1 (t-test)",
    run: () => f(E.twoMeans({ delta: 0.8, sd: 1 })),
  },
  {
    id: "paired-05",
    title: "متوسطان مترابطان",
    inputs: "dz=0.5, α=0.05, power 80%",
    expected: [34],
    source: "G*Power 3.1 (paired t-test)",
    run: () => f(E.pairedMeans({ delta: 0.5, sdDiff: 1 })),
  },
  {
    id: "paired-03",
    title: "متوسطان مترابطان",
    inputs: "dz=0.3, α=0.05, power 80%",
    expected: [90],
    source: "G*Power 3.1 (paired t-test)",
    run: () => f(E.pairedMeans({ delta: 0.3, sdDiff: 1 })),
  },
  {
    id: "corr-03",
    title: "ارتباط",
    inputs: "r=0.30, α=0.05, power 80%",
    expected: [85],
    source: "Hulley, Designing Clinical Research, Appx 6C",
    run: () => f(E.correlation({ r: 0.3 })),
  },
  {
    id: "corr-02",
    title: "ارتباط",
    inputs: "r=0.20, α=0.05, power 80%",
    expected: [194],
    source: "Hulley, Designing Clinical Research, Appx 6C",
    run: () => f(E.correlation({ r: 0.2 })),
  },
  {
    id: "diag-se",
    title: "اختبار تشخيصي (حساسية)",
    inputs: "Se=0.90, d=0.05, prevalence 20%",
    expected: [692],
    source: "حساب يدوي بمعادلة Buderer: 138.3 / 0.2",
    run: () => f(E.diagnostic({ prevalence: 0.2, sensitivity: 0.9, d: 0.05 })),
  },
  {
    id: "dropout",
    title: "متوسطان + انسحاب 20%",
    inputs: "d=0.5, dropout 20%",
    expected: [80, 80],
    source: "حساب يدوي: 63.75 / 0.8",
    run: () => f(E.twoMeans({ delta: 0.5, sd: 1 }), { dropout: 0.2 }),
  },
  {
    id: "deff",
    title: "نسبة واحدة + عينة عنقودية",
    inputs: "p=0.50, d=0.05, m=10, ICC=0.05",
    expected: [558],
    source: "حساب يدوي: 384.16 × 1.45",
    run: () => f(E.singleProportion({ p: 0.5, d: 0.05 }), { clusterSize: 10, icc: 0.05 }),
  },
];
