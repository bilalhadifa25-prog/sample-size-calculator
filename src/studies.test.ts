import { describe, expect, it } from "vitest";
import { defaultSettings, defaultValues, run, studies } from "./studies";

describe("every study type works with its defaults", () => {
  const variants = [
    { name: "plain", s: { ...defaultSettings, dropoutPct: 0 } },
    { name: "all adjustments", s: { ...defaultSettings, usePopulation: true, useCluster: true, ratio: 2 } },
  ];
  for (const study of studies) {
    for (const v of variants) {
      it(`${study.id} — ${v.name}`, () => {
        const out = run(study, defaultValues(study), v.s);
        expect(out.result.total).toBeGreaterThan(0);
        for (const text of [out.paragraph.ar, out.paragraph.en]) {
          expect(text).not.toMatch(/undefined|NaN|Infinity/);
          expect(text).toContain(String(out.result.total));
        }
        if (process.env.SHOW_TEXT) console.log(`\n[${study.id} / ${v.name}]\n${out.paragraph.en}\n${out.paragraph.ar}`);
      });
    }
  }

  it("matches the engine's reference value for two proportions (93 per group)", () => {
    const study = studies.find((s) => s.id === "twoProportions")!;
    expect(run(study, { p1: 50, p2: 30 }, { ...defaultSettings, dropoutPct: 0 }).result.groups).toEqual([93, 93]);
  });
});
