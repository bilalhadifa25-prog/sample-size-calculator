/**
 * Study-type definitions: what the user enters, how it maps to the engine, and the Methods paragraph.
 * Percent fields are entered as 0–100 and converted here; the engine works in proportions.
 */
import * as E from "./engine";
import { fmt, type L } from "./i18n";

export type StudyId =
  | "singleProportion"
  | "singleMean"
  | "twoProportions"
  | "caseControl"
  | "cohort"
  | "twoMeans"
  | "pairedMeans"
  | "correlation"
  | "diagnostic";

export interface Field {
  key: string;
  label: L;
  help: L;
  kind: "percent" | "number" | "select";
  default: number;
  step?: number;
  options?: { value: number; label: L }[];
}

export interface Settings {
  confidence: number; // for estimation designs: 0.90 / 0.95 / 0.99
  alpha: number; // for comparison designs
  power: number;
  sides: 1 | 2;
  ratio: number;
  cc: boolean;
  usePopulation: boolean;
  populationSize: number;
  useCluster: boolean;
  clusterSize: number;
  icc: number;
  dropoutPct: number;
}

export const defaultSettings: Settings = {
  confidence: 0.95,
  alpha: 0.05,
  power: 0.8,
  sides: 2,
  ratio: 1,
  cc: false,
  usePopulation: false,
  populationSize: 1000,
  useCluster: false,
  clusterSize: 10,
  icc: 0.05,
  dropoutPct: 10,
};

export type Values = Record<string, number>;

export interface Study {
  id: StudyId;
  title: L;
  description: L;
  examples: L;
  kind: "estimation" | "comparison";
  groupLabels: L[];
  ratioLabel?: L;
  allowCC?: boolean;
  allowPopulation?: boolean;
  fields: Field[];
  formula: string;
  reference: string;
  compute(v: Values, s: Settings): number[];
  methods(v: Values, s: Settings): L;
}

const pct = (x: number) => x / 100;
const confPct = (s: Settings) => fmt(s.confidence * 100, 0);
const powerPct = (s: Settings) => fmt(s.power * 100, 0);
const sidesEn = (s: Settings) => (s.sides === 2 ? "two-sided" : "one-sided");
const sidesAr = (s: Settings) => (s.sides === 2 ? "ثنائي الاتجاه" : "أحادي الاتجاه");
const ratioEn = (s: Settings) => (s.ratio === 1 ? "equal group sizes" : `an allocation ratio of 1:${fmt(s.ratio)}`);
const ratioAr = (s: Settings) => (s.ratio === 1 ? "حجمين متساويين للمجموعتين" : `نسبة تخصيص 1:${fmt(s.ratio)}`);
const powerEn = (s: Settings) => `with ${powerPct(s)}% power and a ${sidesEn(s)} significance level of ${fmt(s.alpha)}`;
const powerAr = (s: Settings) => `قوة اختبار ${powerPct(s)}% ومستوى دلالة ${fmt(s.alpha)} (اختبار ${sidesAr(s)})`;
const ccEn = (s: Settings) => (s.cc ? " with continuity correction" : "");
const ccAr = (s: Settings) => (s.cc ? " مع تصحيح الاستمرارية" : "");

const pField = (key: string, label: L, help: L, def: number): Field => ({ key, label, help, kind: "percent", default: def, step: 1 });
const nField = (key: string, label: L, help: L, def: number, step = 1): Field => ({ key, label, help, kind: "number", default: def, step });

export const studies: Study[] = [
  {
    id: "singleProportion",
    title: { ar: "تقدير نسبة (انتشار) في مجموعة واحدة", en: "Estimate a proportion (prevalence)" },
    description: { ar: "دراسة مقطعية أو وصفية تريد معرفة نسبة شيء في مجتمع واحد.", en: "Cross-sectional / descriptive study estimating how common something is." },
    examples: { ar: "انتشار السكري بين المراجعين، نسبة الرضا عن الخدمة، نسبة المعرفة بموضوع ما", en: "Prevalence of diabetes, patient satisfaction rate, knowledge level" },
    kind: "estimation",
    groupLabels: [{ ar: "المشاركون", en: "Participants" }],
    allowPopulation: true,
    fields: [
      pField(
        "p",
        { ar: "النسبة المتوقعة (%)", en: "Expected proportion (%)" },
        { ar: "من دراسة سابقة مشابهة. إذا لم تعرفها استخدم 50% — تعطي أكبر عينة (الخيار الأكثر أماناً).", en: "From a similar previous study. If unknown, use 50% — it gives the largest (safest) sample." },
        50,
      ),
      pField(
        "d",
        { ar: "هامش الخطأ المطلق (%)", en: "Absolute margin of error (%)" },
        { ar: "الدقة المطلوبة. 5 تعني أن النتيجة ستكون ±5 نقاط مئوية. الشائع 5%، وإذا كانت النسبة المتوقعة صغيرة (أقل من 10%) استخدم هامشاً أصغر.", en: "Precision required. 5 means ±5 percentage points. 5% is common; use a smaller margin when the expected proportion is below 10%." },
        5,
      ),
    ],
    formula: "n = Z²·p·(1−p) / d²",
    reference: "Lwanga SK, Lemeshow S. Sample Size Determination in Health Studies: A Practical Manual. Geneva: WHO; 1991.",
    compute: (v, s) => E.singleProportion({ p: pct(v.p), d: pct(v.d), alpha: 1 - s.confidence }),
    methods: (v, s) => ({
      en: `The sample size was calculated using the single population proportion formula, n = Z²p(1−p)/d² (Lwanga & Lemeshow, 1991), assuming an expected proportion of ${fmt(v.p)}%, an absolute precision of ±${fmt(v.d)}%, and a ${confPct(s)}% confidence level.`,
      ar: `تم حساب حجم العينة باستخدام معادلة تقدير نسبة في مجتمع واحد n = Z²p(1−p)/d² ‏(Lwanga & Lemeshow, 1991)، بافتراض نسبة متوقعة مقدارها ${fmt(v.p)}%، وهامش خطأ مطلق ±${fmt(v.d)}%، ومستوى ثقة ${confPct(s)}%.`,
    }),
  },
  {
    id: "singleMean",
    title: { ar: "تقدير متوسط في مجموعة واحدة", en: "Estimate a mean" },
    description: { ar: "تريد معرفة متوسط قيمة رقمية في مجتمع واحد.", en: "You want to estimate the average of a numeric measurement in one population." },
    examples: { ar: "متوسط ضغط الدم، متوسط الهيموغلوبين، متوسط مدة الرقود", en: "Mean blood pressure, mean haemoglobin, mean length of stay" },
    kind: "estimation",
    groupLabels: [{ ar: "المشاركون", en: "Participants" }],
    allowPopulation: true,
    fields: [
      nField("sd", { ar: "الانحراف المعياري المتوقع (σ)", en: "Expected standard deviation (σ)" }, { ar: "من دراسة سابقة أو دراسة استطلاعية، بنفس وحدة القياس.", en: "From a previous or pilot study, in the measurement's units." }, 10, 0.1),
      nField("d", { ar: "هامش الخطأ المطلق (d)", en: "Absolute margin of error (d)" }, { ar: "أقصى فرق مقبول بين متوسط العينة والمتوسط الحقيقي، بنفس وحدة القياس.", en: "Largest acceptable difference between sample and true mean, same units." }, 2, 0.1),
    ],
    formula: "n = Z²·σ² / d²",
    reference: "Lwanga SK, Lemeshow S. Sample Size Determination in Health Studies: A Practical Manual. Geneva: WHO; 1991.",
    compute: (v, s) => E.singleMean({ sd: v.sd, d: v.d, alpha: 1 - s.confidence }),
    methods: (v, s) => ({
      en: `The sample size was calculated using the formula for estimating a single mean, n = Z²σ²/d² (Lwanga & Lemeshow, 1991), assuming a standard deviation of ${fmt(v.sd)}, an absolute precision of ±${fmt(v.d)} units, and a ${confPct(s)}% confidence level.`,
      ar: `تم حساب حجم العينة باستخدام معادلة تقدير متوسط واحد n = Z²σ²/d² ‏(Lwanga & Lemeshow, 1991)، بافتراض انحراف معياري مقداره ${fmt(v.sd)}، وهامش خطأ مطلق ±${fmt(v.d)} (بوحدة القياس)، ومستوى ثقة ${confPct(s)}%.`,
    }),
  },
  {
    id: "twoProportions",
    title: { ar: "مقارنة نسبتين بين مجموعتين", en: "Compare two proportions" },
    description: { ar: "تجربة سريرية أو مقارنة مجموعتين مستقلتين، والنتيجة نعم/لا.", en: "Clinical trial or two independent groups with a yes/no outcome." },
    examples: { ar: "نسبة الشفاء مع دواء جديد مقابل الدواء القياسي", en: "Cure rate with a new drug vs standard drug" },
    kind: "comparison",
    groupLabels: [
      { ar: "المجموعة الأولى", en: "Group 1" },
      { ar: "المجموعة الثانية", en: "Group 2" },
    ],
    ratioLabel: { ar: "نسبة حجم المجموعة الثانية إلى الأولى", en: "Group 2 size ÷ group 1 size" },
    allowCC: true,
    fields: [
      pField("p1", { ar: "النسبة المتوقعة في المجموعة الأولى (%)", en: "Expected proportion in group 1 (%)" }, { ar: "مثلاً نسبة الشفاء المتوقعة مع العلاج الجديد.", en: "E.g. expected cure rate with the new treatment." }, 50),
      pField("p2", { ar: "النسبة المتوقعة في المجموعة الثانية (%)", en: "Expected proportion in group 2 (%)" }, { ar: "مثلاً نسبة الشفاء المعروفة مع العلاج القياسي (من دراسات سابقة).", en: "E.g. known cure rate with standard treatment (from literature)." }, 30),
    ],
    formula: "n₁ = [Z₁₋α/₂√((1+1/k)p̄q̄) + Z₁₋β√(p₁q₁+p₂q₂/k)]² / (p₁−p₂)²",
    reference: "Fleiss JL, Levin B, Paik MC. Statistical Methods for Rates and Proportions. 3rd ed. Wiley; 2003.",
    compute: (v, s) => E.twoProportions({ p1: pct(v.p1), p2: pct(v.p2), alpha: s.alpha, power: s.power, ratio: s.ratio, continuityCorrection: s.cc, sides: s.sides }),
    methods: (v, s) => ({
      en: `The sample size was calculated using Fleiss' formula for comparing two independent proportions${ccEn(s)} (Fleiss et al., 2003), assuming proportions of ${fmt(v.p1)}% and ${fmt(v.p2)}% in the two groups, ${ratioEn(s)}, ${powerEn(s)}.`,
      ar: `تم حساب حجم العينة باستخدام معادلة Fleiss لمقارنة نسبتين مستقلتين${ccAr(s)} ‏(Fleiss et al., 2003)، بافتراض نسبة ${fmt(v.p1)}% في المجموعة الأولى و${fmt(v.p2)}% في الثانية، مع ${ratioAr(s)}، و${powerAr(s)}.`,
    }),
  },
  {
    id: "caseControl",
    title: { ar: "دراسة حالات وشواهد (Case-control)", en: "Case-control study" },
    description: { ar: "تقارن المصابين بغير المصابين من حيث التعرّض لعامل خطر، والمقياس Odds Ratio.", en: "Compares cases and controls for past exposure; effect measure is the odds ratio." },
    examples: { ar: "علاقة التدخين بسرطان المثانة", en: "Smoking and bladder cancer" },
    kind: "comparison",
    groupLabels: [
      { ar: "الحالات", en: "Cases" },
      { ar: "الشواهد", en: "Controls" },
    ],
    ratioLabel: { ar: "عدد الشواهد لكل حالة", en: "Controls per case" },
    allowCC: true,
    fields: [
      pField("p0", { ar: "نسبة التعرّض بين الشواهد (%)", en: "Exposure among controls (%)" }, { ar: "نسبة وجود عامل الخطر لدى غير المصابين، من دراسات سابقة.", en: "How common the exposure is among people without the disease (from literature)." }, 30),
      nField("or", { ar: "أقل Odds Ratio تريد اكتشافه", en: "Smallest odds ratio to detect" }, { ar: "مثلاً 2 يعني أن احتمال التعرّض لدى المصابين ضعف الشواهد. كلما اقترب من 1 احتجت عينة أكبر.", en: "E.g. 2 = odds of exposure doubled in cases. Values near 1 need larger samples." }, 2, 0.1),
    ],
    formula: "p₁ = OR·p₀ / (1 + p₀(OR−1)) → Fleiss",
    reference: "Kelsey JL, Whittemore AS, Evans AS, Thompson WD. Methods in Observational Epidemiology. 2nd ed. Oxford University Press; 1996.",
    compute: (v, s) => E.caseControl({ p0: pct(v.p0), oddsRatio: v.or, alpha: s.alpha, power: s.power, ratio: s.ratio, continuityCorrection: s.cc }),
    methods: (v, s) => ({
      en: `The sample size for this unmatched case-control study was calculated using Fleiss' formula${ccEn(s)} (Kelsey et al., 1996), assuming an exposure prevalence of ${fmt(v.p0)}% among controls, a minimum detectable odds ratio of ${fmt(v.or)}, ${s.ratio === 1 ? "one control per case" : `${fmt(s.ratio)} controls per case`}, ${powerEn(s)}.`,
      ar: `تم حساب حجم العينة لدراسة الحالات والشواهد غير المطابقة باستخدام معادلة Fleiss${ccAr(s)} ‏(Kelsey et al., 1996)، بافتراض نسبة تعرّض ${fmt(v.p0)}% بين الشواهد، وأقل نسبة أرجحية (Odds Ratio) يراد اكتشافها ${fmt(v.or)}، و${s.ratio === 1 ? "شاهد واحد لكل حالة" : `نسبة ${fmt(s.ratio)} شاهد لكل حالة`}، و${powerAr(s)}.`,
    }),
  },
  {
    id: "cohort",
    title: { ar: "دراسة أترابية (Cohort)", en: "Cohort study" },
    description: { ar: "تتابع متعرّضين وغير متعرّضين لترى من يصاب، والمقياس Relative Risk.", en: "Follows exposed and unexposed people over time; effect measure is relative risk." },
    examples: { ar: "متابعة المدخنين وغير المدخنين لمعرفة حدوث أمراض القلب", en: "Following smokers and non-smokers for heart disease" },
    kind: "comparison",
    groupLabels: [
      { ar: "مجموعة المتعرّضين", en: "Exposed" },
      { ar: "مجموعة غير المتعرّضين", en: "Unexposed" },
    ],
    ratioLabel: { ar: "عدد غير المتعرّضين لكل متعرّض", en: "Unexposed per exposed" },
    allowCC: true,
    fields: [
      pField("p0", { ar: "نسبة حدوث المرض لدى غير المتعرّضين (%)", en: "Risk among unexposed (%)" }, { ar: "معدل الإصابة المتوقع لدى من لم يتعرضوا لعامل الخطر.", en: "Expected incidence among people not exposed." }, 20),
      nField("rr", { ar: "أقل Relative Risk تريد اكتشافه", en: "Smallest relative risk to detect" }, { ar: "مثلاً 2 يعني أن الخطر لدى المتعرّضين ضعف غير المتعرّضين.", en: "E.g. 2 = risk doubled among the exposed." }, 2, 0.1),
    ],
    formula: "p₁ = RR·p₀ → Fleiss",
    reference: "Kelsey JL, Whittemore AS, Evans AS, Thompson WD. Methods in Observational Epidemiology. 2nd ed. Oxford University Press; 1996.",
    compute: (v, s) => E.cohort({ p0: pct(v.p0), relativeRisk: v.rr, alpha: s.alpha, power: s.power, ratio: s.ratio, continuityCorrection: s.cc }),
    methods: (v, s) => ({
      en: `The sample size for this cohort study was calculated using Fleiss' formula${ccEn(s)} (Kelsey et al., 1996), assuming a risk of ${fmt(v.p0)}% among the unexposed, a minimum detectable relative risk of ${fmt(v.rr)}, ${ratioEn(s)}, ${powerEn(s)}.`,
      ar: `تم حساب حجم العينة للدراسة الأترابية باستخدام معادلة Fleiss${ccAr(s)} ‏(Kelsey et al., 1996)، بافتراض نسبة حدوث ${fmt(v.p0)}% لدى غير المتعرّضين، وأقل خطر نسبي (Relative Risk) يراد اكتشافه ${fmt(v.rr)}، مع ${ratioAr(s)}، و${powerAr(s)}.`,
    }),
  },
  {
    id: "twoMeans",
    title: { ar: "مقارنة متوسطين بين مجموعتين مستقلتين", en: "Compare two independent means" },
    description: { ar: "مجموعتان مختلفتان من الأشخاص والنتيجة رقمية (اختبار t المستقل).", en: "Two separate groups with a numeric outcome (independent t-test)." },
    examples: { ar: "متوسط انخفاض الضغط مع دواءين مختلفين", en: "Mean blood-pressure reduction with two different drugs" },
    kind: "comparison",
    groupLabels: [
      { ar: "المجموعة الأولى", en: "Group 1" },
      { ar: "المجموعة الثانية", en: "Group 2" },
    ],
    ratioLabel: { ar: "نسبة حجم المجموعة الثانية إلى الأولى", en: "Group 2 size ÷ group 1 size" },
    fields: [
      nField("delta", { ar: "الفرق بين المتوسطين المراد اكتشافه (Δ)", en: "Difference in means to detect (Δ)" }, { ar: "أصغر فرق له أهمية سريرية، بنفس وحدة القياس.", en: "Smallest clinically important difference, in measurement units." }, 5, 0.1),
      nField("sd", { ar: "الانحراف المعياري (σ)", en: "Standard deviation (σ)" }, { ar: "الانحراف المعياري المشترك للمجموعتين، من دراسة سابقة.", en: "Common SD of the outcome, from a previous study." }, 10, 0.1),
    ],
    formula: "n₁ = (1+1/k)·σ²(Z₁₋α/₂+Z₁₋β)² / Δ² + Z²₁₋α/₂/4",
    reference: "Chow SC, Shao J, Wang H, Lokhnygina Y. Sample Size Calculations in Clinical Research. 3rd ed. CRC Press; 2017.",
    compute: (v, s) => E.twoMeans({ delta: v.delta, sd: v.sd, alpha: s.alpha, power: s.power, ratio: s.ratio, sides: s.sides }),
    methods: (v, s) => ({
      en: `The sample size was calculated for comparing two independent means (Chow et al., 2017), to detect a mean difference of ${fmt(v.delta)} units with a standard deviation of ${fmt(v.sd)} (effect size d = ${fmt(v.delta / v.sd)}), ${ratioEn(s)}, ${powerEn(s)}.`,
      ar: `تم حساب حجم العينة لمقارنة متوسطين مستقلين ‏(Chow et al., 2017)، لاكتشاف فرق مقداره ${fmt(v.delta)} (بوحدة القياس) بين المتوسطين بانحراف معياري ${fmt(v.sd)} (حجم الأثر d = ${fmt(v.delta / v.sd)})، مع ${ratioAr(s)}، و${powerAr(s)}.`,
    }),
  },
  {
    id: "pairedMeans",
    title: { ar: "مقارنة قبل وبعد (نفس الأشخاص)", en: "Before–after (paired means)" },
    description: { ar: "نفس المشاركين يُقاسون مرتين، أو أزواج مطابقة (اختبار t المزدوج).", en: "Same participants measured twice, or matched pairs (paired t-test)." },
    examples: { ar: "مستوى المعرفة قبل وبعد برنامج تثقيفي", en: "Knowledge score before and after an education programme" },
    kind: "comparison",
    groupLabels: [{ ar: "المشاركون (أزواج)", en: "Participants (pairs)" }],
    fields: [
      nField("delta", { ar: "متوسط الفرق المتوقع (قبل − بعد)", en: "Expected mean difference" }, { ar: "أصغر تغيّر له أهمية.", en: "Smallest meaningful change." }, 5, 0.1),
      nField("sdDiff", { ar: "الانحراف المعياري للفروق", en: "SD of the differences" }, { ar: "الانحراف المعياري لقيم (بعد − قبل)، وليس لكل قياس منفرد.", en: "SD of the (after − before) differences, not of each measurement." }, 10, 0.1),
    ],
    formula: "n = (Z₁₋α/₂+Z₁₋β)²·σd² / Δ² + Z²₁₋α/₂/2",
    reference: "Chow SC, Shao J, Wang H, Lokhnygina Y. Sample Size Calculations in Clinical Research. 3rd ed. CRC Press; 2017.",
    compute: (v, s) => E.pairedMeans({ delta: v.delta, sdDiff: v.sdDiff, alpha: s.alpha, power: s.power, sides: s.sides }),
    methods: (v, s) => ({
      en: `The sample size was calculated for a paired (before–after) comparison of means (Chow et al., 2017), to detect a mean difference of ${fmt(v.delta)} units with a standard deviation of the differences of ${fmt(v.sdDiff)}, ${powerEn(s)}.`,
      ar: `تم حساب حجم العينة لمقارنة متوسطين مترابطين (قبل وبعد) ‏(Chow et al., 2017)، لاكتشاف متوسط فرق مقداره ${fmt(v.delta)} (بوحدة القياس) بانحراف معياري للفروق ${fmt(v.sdDiff)}، و${powerAr(s)}.`,
    }),
  },
  {
    id: "correlation",
    title: { ar: "العلاقة بين متغيرين رقميين (ارتباط)", en: "Correlation between two numeric variables" },
    description: { ar: "تريد اختبار وجود ارتباط (Pearson) بين قياسين.", en: "Testing whether two measurements are correlated (Pearson)." },
    examples: { ar: "العلاقة بين مؤشر كتلة الجسم وضغط الدم", en: "BMI and blood pressure" },
    kind: "comparison",
    groupLabels: [{ ar: "المشاركون", en: "Participants" }],
    fields: [
      nField("r", { ar: "معامل الارتباط المتوقع (r)", en: "Expected correlation (r)" }, { ar: "بين 0 و 1. تقريباً: 0.1 ضعيف، 0.3 متوسط، 0.5 قوي.", en: "Between 0 and 1. Roughly: 0.1 weak, 0.3 moderate, 0.5 strong." }, 0.3, 0.05),
    ],
    formula: "n = [(Z₁₋α/₂+Z₁₋β) / C]² + 3,  C = ½·ln((1+r)/(1−r))",
    reference: "Hulley SB, Cummings SR, Browner WS, Grady DG, Newman TB. Designing Clinical Research. 4th ed. Lippincott Williams & Wilkins; 2013.",
    compute: (v, s) => E.correlation({ r: v.r, alpha: s.alpha, power: s.power, sides: s.sides }),
    methods: (v, s) => ({
      en: `The sample size was calculated using Fisher's z-transformation (Hulley et al., 2013) to detect a correlation coefficient of ${fmt(v.r)}, ${powerEn(s)}.`,
      ar: `تم حساب حجم العينة باستخدام تحويل Fisher (z) ‏(Hulley et al., 2013) لاكتشاف معامل ارتباط مقداره ${fmt(v.r)}، و${powerAr(s)}.`,
    }),
  },
  {
    id: "diagnostic",
    title: { ar: "دقة اختبار تشخيصي (حساسية ونوعية)", en: "Diagnostic accuracy (sensitivity & specificity)" },
    description: { ar: "تقييم اختبار أو جهاز تشخيصي مقارنة بالمعيار الذهبي.", en: "Evaluating a diagnostic test against a gold standard." },
    examples: { ar: "حساسية الفحص السريع للملاريا مقارنة بالمجهر", en: "Rapid malaria test vs microscopy" },
    kind: "estimation",
    groupLabels: [{ ar: "إجمالي المشاركين", en: "Total participants" }],
    fields: [
      pField("se", { ar: "الحساسية المتوقعة (%)", en: "Expected sensitivity (%)" }, { ar: "من دراسات سابقة أو بيانات الشركة المصنّعة.", en: "From literature or manufacturer data." }, 90),
      pField("sp", { ar: "النوعية المتوقعة (%)", en: "Expected specificity (%)" }, { ar: "من دراسات سابقة أو بيانات الشركة المصنّعة.", en: "From literature or manufacturer data." }, 85),
      pField("prev", { ar: "انتشار المرض في مجتمع الدراسة (%)", en: "Disease prevalence in study population (%)" }, { ar: "كلما قلّ الانتشار احتجت عدداً أكبر لتجد عدداً كافياً من المرضى.", en: "Lower prevalence means recruiting more people to find enough cases." }, 20),
      pField("d", { ar: "هامش الخطأ المطلوب (%)", en: "Required precision (%)" }, { ar: "الدقة المطلوبة لتقدير الحساسية والنوعية، الشائع 5%.", en: "Precision for sensitivity and specificity; 5% is common." }, 5),
    ],
    formula: "N = max[ Z²·Se(1−Se)/d² ÷ Prev ,  Z²·Sp(1−Sp)/d² ÷ (1−Prev) ]",
    reference: "Buderer NM. Statistical methodology: I. Incorporating the prevalence of disease into the sample size calculation for sensitivity and specificity. Acad Emerg Med. 1996;3(9):895-900.",
    compute: (v, s) => E.diagnostic({ prevalence: pct(v.prev), sensitivity: pct(v.se), specificity: pct(v.sp), d: pct(v.d), alpha: 1 - s.confidence }),
    methods: (v, s) => {
      const det = E.diagnosticDetail({ prevalence: pct(v.prev), sensitivity: pct(v.se), specificity: pct(v.sp), d: pct(v.d), alpha: 1 - s.confidence });
      const by = det.drivenBy === "sensitivity";
      return {
        en: `The sample size was calculated using Buderer's formula (Buderer, 1996), assuming an expected sensitivity of ${fmt(v.se)}%, specificity of ${fmt(v.sp)}%, disease prevalence of ${fmt(v.prev)}%, a precision of ±${fmt(v.d)}%, and a ${confPct(s)}% confidence level. The larger requirement, driven by ${by ? "sensitivity" : "specificity"}, was adopted.`,
        ar: `تم حساب حجم العينة باستخدام معادلة Buderer ‏(Buderer, 1996)، بافتراض حساسية متوقعة ${fmt(v.se)}%، ونوعية ${fmt(v.sp)}%، وانتشار المرض ${fmt(v.prev)}%، وهامش خطأ ±${fmt(v.d)}%، ومستوى ثقة ${confPct(s)}%. واعتُمد الحجم الأكبر وهو المحسوب على أساس ${by ? "الحساسية" : "النوعية"}.`,
      };
    },
  },
];

export const studyById = (id: StudyId) => studies.find((s) => s.id === id)!;

export function defaultValues(study: Study): Values {
  return Object.fromEntries(study.fields.map((f) => [f.key, f.default]));
}

export interface Outcome {
  result: E.Result;
  paragraph: L;
}

/** Full calculation incl. adjustments + the finished Methods paragraph. Throws RangeError on bad input. */
export function run(study: Study, v: Values, s: Settings): Outcome {
  const raw = study.compute(v, s);
  const adj: E.Adjustments = {};
  if (study.allowPopulation && s.usePopulation) adj.populationSize = s.populationSize;
  if (s.useCluster) {
    adj.clusterSize = s.clusterSize;
    adj.icc = s.icc;
  }
  if (s.dropoutPct > 0) adj.dropout = s.dropoutPct / 100;
  const result = E.finalize(raw, adj);

  const base = study.methods(v, s);
  const twoGroups = result.groups.length === 2;
  const baseCount = (lang: "ar" | "en") =>
    twoGroups
      ? lang === "en"
        ? `${result.baseGroups[0]} (${study.groupLabels[0].en}) and ${result.baseGroups[1]} (${study.groupLabels[1].en})`
        : `${result.baseGroups[0]} من ${study.groupLabels[0].ar} و${result.baseGroups[1]} من ${study.groupLabels[1].ar}`
      : `${result.baseGroups[0]}`;
  const finalCount = (lang: "ar" | "en") =>
    twoGroups
      ? lang === "en"
        ? `${result.total}: ${result.groups[0]} (${study.groupLabels[0].en}) and ${result.groups[1]} (${study.groupLabels[1].en})`
        : `${result.total} (${result.groups[0]} من ${study.groupLabels[0].ar} و${result.groups[1]} من ${study.groupLabels[1].ar})`
      : `${result.total}`;

  const adjEn: string[] = [];
  const adjAr: string[] = [];
  if (adj.populationSize) {
    adjEn.push(`a finite population correction (N = ${fmt(adj.populationSize, 0)})`);
    adjAr.push(`تصحيح المجتمع المحدود (N = ${fmt(adj.populationSize, 0)})`);
  }
  if (adj.clusterSize !== undefined) {
    adjEn.push(`a design effect of ${fmt(result.designEffect)} for cluster sampling (average cluster size ${fmt(s.clusterSize)}, ICC ${fmt(s.icc, 3)})`);
    adjAr.push(`تأثير التصميم ${fmt(result.designEffect)} للعينة العنقودية (متوسط حجم العنقود ${fmt(s.clusterSize)}، ومعامل الارتباط داخل العنقود ${fmt(s.icc, 3)})`);
  }
  if (adj.dropout) {
    adjEn.push(`an expected non-response/dropout rate of ${fmt(s.dropoutPct)}%`);
    adjAr.push(`نسبة انسحاب أو عدم استجابة متوقعة ${fmt(s.dropoutPct)}%`);
  }

  const joinEn = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
  const joinAr = (a: string[]) => a.join("، و");

  const en = adjEn.length
    ? `${base.en} The minimum required sample size was ${baseCount("en")}. After accounting for ${joinEn(adjEn)}, the final sample size was ${finalCount("en")}.`
    : `${base.en} The required sample size was ${finalCount("en")}.`;
  const ar = adjAr.length
    ? `${base.ar} وبلغ الحد الأدنى لحجم العينة ${baseCount("ar")}. وبعد الأخذ بالاعتبار ${joinAr(adjAr)}، أصبح حجم العينة النهائي ${finalCount("ar")}.`
    : `${base.ar} وبلغ حجم العينة المطلوب ${finalCount("ar")}.`;

  return { result, paragraph: { en, ar } };
}
