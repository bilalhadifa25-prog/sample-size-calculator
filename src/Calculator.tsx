import { useMemo, useState, type ReactNode } from "react";
import { fmt, useT, type L } from "./i18n";
import { defaultSettings, defaultValues, run, type Field, type Settings, type Study } from "./studies";

type Raw = Record<string, string>;

const toRaw = (o: Record<string, number>): Raw => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)]));

/** Engine messages → friendly bilingual text. */
const engineErrors: [RegExp, L][] = [
  [/proportions must differ/i, { ar: "يجب أن تختلف النسبتان في المجموعتين.", en: "The two proportions must be different." }],
  [/Odds ratio must differ/i, { ar: "يجب ألا تساوي نسبة الأرجحية (OR) القيمة 1.", en: "The odds ratio must not equal 1." }],
  [/Relative risk must differ/i, { ar: "يجب ألا يساوي الخطر النسبي (RR) القيمة 1.", en: "The relative risk must not equal 1." }],
  [/Relative risk × baseline/i, { ar: "حاصل ضرب RR × نسبة الحدوث يجب أن يكون أقل من 100%.", en: "RR × baseline risk must be below 100%." }],
  [/Correlation/i, { ar: "معامل الارتباط يجب أن يكون بين 0 و 1 (ولا يساوي 0).", en: "Correlation must be between 0 and 1 (not 0)." }],
  [/Dropout/i, { ar: "نسبة الانسحاب يجب أن تكون أقل من 100%.", en: "Dropout must be below 100%." }],
  [/ICC/i, { ar: "معامل الارتباط داخل العنقود (ICC) يجب أن يكون بين 0 و 1.", en: "ICC must be between 0 and 1." }],
  [/Cluster size/i, { ar: "متوسط حجم العنقود يجب أن يكون 1 أو أكثر.", en: "Cluster size must be at least 1." }],
];

function fieldError(f: Field, raw: string): L | null {
  const v = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(v)) return { ar: "أدخل رقماً.", en: "Enter a number." };
  if (f.kind === "percent" && !(v > 0 && v < 100)) return { ar: "يجب أن تكون بين 0 و 100.", en: "Must be between 0 and 100." };
  if (f.kind === "number" && !(v > 0)) return { ar: "يجب أن تكون أكبر من 0.", en: "Must be greater than 0." };
  return null;
}

export function Calculator({ study, onBack }: { study: Study; onBack: () => void }) {
  const { t, lang } = useT();
  const [raw, setRaw] = useState<Raw>(() => toRaw(defaultValues(study)));
  const [s, setS] = useState<Settings>(defaultSettings);
  const [copied, setCopied] = useState(false);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }));

  const errors = Object.fromEntries(study.fields.map((f) => [f.key, fieldError(f, raw[f.key] ?? "")]));
  const hasFieldError = Object.values(errors).some(Boolean);

  type Outcome = { ok: ReturnType<typeof run>; values: Record<string, number> } | { err: L };
  const outcome = useMemo((): Outcome | null => {
    if (hasFieldError) return null;
    const values = Object.fromEntries(study.fields.map((f) => [f.key, Number(raw[f.key])]));
    try {
      return { ok: run(study, values, s), values };
    } catch (e) {
      const msg = (e as Error).message;
      const known = engineErrors.find(([re]) => re.test(msg));
      return { err: known ? known[1] : { ar: msg, en: msg } };
    }
  }, [raw, s, study, hasFieldError]);

  const ok = outcome && "ok" in outcome ? outcome.ok : null;
  const paragraph = ok ? t(ok.paragraph) : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(paragraph);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — user can still select the text */
    }
  };

  const isComparison = study.kind === "comparison";
  const twoGroups = study.groupLabels.length === 2;

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center gap-3">
        <button onClick={onBack} className="rounded-lg px-3 py-1.5 text-sm text-brand-600 ring-1 ring-brand-100 hover:bg-brand-50">
          {t({ ar: "→ تغيير نوع الدراسة", en: "← Change study type" })}
        </button>
      </div>
      <header className="mb-6">
        <div className="print-only mb-3 border-b border-slate-200 pb-2 text-xs text-slate-500">
          {t({ ar: "حاسبة حجم العينة للدراسات الصحية والطبية", en: "Sample Size Calculator for health & medical research" })} ·{" "}
          {new Date().toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB")}
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{t(study.title)}</h2>
        <p className="mt-1 text-slate-600">{t(study.description)}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        {/* ---------------- Inputs ---------------- */}
        <div className="no-print space-y-6">
          <Card title={{ ar: "بيانات الدراسة", en: "Study inputs" }}>
            <div className="grid gap-4 sm:grid-cols-2">
              {study.fields.map((f) => (
                <NumberInput
                  key={f.key}
                  label={t(f.label)}
                  help={t(f.help)}
                  value={raw[f.key]}
                  step={f.step}
                  suffix={f.kind === "percent" ? "%" : undefined}
                  error={errors[f.key] ? t(errors[f.key]!) : undefined}
                  onChange={(v) => setRaw((p) => ({ ...p, [f.key]: v }))}
                />
              ))}
            </div>
          </Card>

          <Card title={{ ar: "الإعدادات الإحصائية", en: "Statistical settings" }}>
            <div className="grid gap-4 sm:grid-cols-2">
              {isComparison ? (
                <>
                  <Select
                    label={t({ ar: "مستوى الدلالة (α)", en: "Significance level (α)" })}
                    help={t({ ar: "الشائع 0.05.", en: "0.05 is standard." })}
                    value={s.alpha}
                    options={[0.1, 0.05, 0.01].map((v) => ({ value: v, label: String(v) }))}
                    onChange={(v) => set("alpha", v)}
                  />
                  <Select
                    label={t({ ar: "قوة الاختبار (Power)", en: "Power" })}
                    help={t({ ar: "احتمال اكتشاف الفرق إن كان موجوداً. الشائع 80%.", en: "Chance of detecting the effect if real. 80% is standard." })}
                    value={s.power}
                    options={[0.8, 0.85, 0.9, 0.95].map((v) => ({ value: v, label: `${Math.round(v * 100)}%` }))}
                    onChange={(v) => set("power", v)}
                  />
                  <Select
                    label={t({ ar: "نوع الاختبار", en: "Test" })}
                    help={t({ ar: "ثنائي الاتجاه هو المعتمد إلا إذا كان لديك مبرر قوي.", en: "Two-sided unless you have a strong justification." })}
                    value={s.sides}
                    options={[
                      { value: 2, label: t({ ar: "ثنائي الاتجاه", en: "Two-sided" }) },
                      { value: 1, label: t({ ar: "أحادي الاتجاه", en: "One-sided" }) },
                    ]}
                    onChange={(v) => set("sides", v as 1 | 2)}
                  />
                  {study.ratioLabel && (
                    <NumberInput
                      label={t(study.ratioLabel)}
                      help={t({ ar: "1 = مجموعتان متساويتان.", en: "1 = equal groups." })}
                      value={String(s.ratio)}
                      step={0.5}
                      onChange={(v) => set("ratio", Number(v) > 0 ? Number(v) : 1)}
                    />
                  )}
                  {study.allowCC && (
                    <Toggle
                      label={t({ ar: "تصحيح الاستمرارية (Yates)", en: "Continuity correction" })}
                      help={t({ ar: "أكثر تحفظاً، يزيد العينة قليلاً.", en: "More conservative; slightly larger sample." })}
                      checked={s.cc}
                      onChange={(v) => set("cc", v)}
                    />
                  )}
                </>
              ) : (
                <Select
                  label={t({ ar: "مستوى الثقة", en: "Confidence level" })}
                  help={t({ ar: "الشائع 95%.", en: "95% is standard." })}
                  value={s.confidence}
                  options={[0.9, 0.95, 0.99].map((v) => ({ value: v, label: `${Math.round(v * 100)}%` }))}
                  onChange={(v) => set("confidence", v)}
                />
              )}
            </div>
          </Card>

          <Card title={{ ar: "تعديلات (اختيارية)", en: "Adjustments (optional)" }}>
            <div className="space-y-5">
              <NumberInput
                label={t({ ar: "نسبة الانسحاب أو عدم الاستجابة المتوقعة (%)", en: "Expected dropout / non-response (%)" })}
                help={t({ ar: "تُضاف للعينة حتى يبقى العدد الكافي بعد الانسحاب. ضع 0 إن لم ترد.", en: "Inflates the sample so enough remain after dropout. Use 0 for none." })}
                value={String(s.dropoutPct)}
                suffix="%"
                onChange={(v) => set("dropoutPct", Math.max(0, Number(v) || 0))}
              />
              {study.allowPopulation && (
                <div>
                  <Toggle
                    label={t({ ar: "حجم المجتمع معروف ومحدود", en: "Population size is known and limited" })}
                    help={t({ ar: "مثلاً كل طلبة كلية معينة. يقلل العينة إذا كان المجتمع صغيراً.", en: "E.g. all students of one college. Reduces the sample for small populations." })}
                    checked={s.usePopulation}
                    onChange={(v) => set("usePopulation", v)}
                  />
                  {s.usePopulation && (
                    <div className="mt-3 sm:w-1/2">
                      <NumberInput
                        label={t({ ar: "حجم المجتمع (N)", en: "Population size (N)" })}
                        value={String(s.populationSize)}
                        onChange={(v) => set("populationSize", Math.max(1, Number(v) || 1))}
                      />
                    </div>
                  )}
                </div>
              )}
              <div>
                <Toggle
                  label={t({ ar: "العينة عنقودية (Cluster sampling)", en: "Cluster sampling" })}
                  help={t({ ar: "عند اختيار مدارس أو قرى أو مراكز صحية ثم الأفراد داخلها.", en: "When you sample schools, villages or clinics, then people within them." })}
                  checked={s.useCluster}
                  onChange={(v) => set("useCluster", v)}
                />
                {s.useCluster && (
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <NumberInput
                      label={t({ ar: "متوسط عدد الأفراد في العنقود (m)", en: "Average cluster size (m)" })}
                      value={String(s.clusterSize)}
                      onChange={(v) => set("clusterSize", Number(v) || 1)}
                    />
                    <NumberInput
                      label={t({ ar: "معامل الارتباط داخل العنقود (ICC)", en: "Intra-cluster correlation (ICC)" })}
                      help={t({ ar: "من دراسات سابقة؛ غالباً بين 0.01 و 0.1.", en: "From literature; usually 0.01–0.1." })}
                      value={String(s.icc)}
                      step={0.01}
                      onChange={(v) => set("icc", Number(v) || 0)}
                    />
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* ---------------- Result ---------------- */}
        <div id="result" className="scroll-mt-4 lg:sticky lg:top-6 lg:self-start">
          <div className="print-card space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            {!outcome || "err" in outcome ? (
              <div className="rounded-xl bg-amber-50 p-4 text-amber-800 ring-1 ring-amber-200">
                {outcome && "err" in outcome ? t(outcome.err) : t({ ar: "أكمل البيانات بشكل صحيح لعرض النتيجة.", en: "Complete the inputs to see the result." })}
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-brand-50 p-5 text-center ring-1 ring-brand-100">
                  <div className="text-sm font-medium text-brand-700">{t({ ar: "حجم العينة المطلوب", en: "Required sample size" })}</div>
                  <div className="mt-1 text-5xl font-bold tabular-nums text-brand-700">{ok!.result.total}</div>
                  {twoGroups && (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      {study.groupLabels.map((g, i) => (
                        <div key={i} className="rounded-lg bg-white p-2 ring-1 ring-brand-100">
                          <div className="text-slate-500">{t(g)}</div>
                          <div className="text-xl font-semibold tabular-nums text-slate-900">{ok!.result.groups[i]}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {ok!.result.total !== ok!.result.baseGroups.reduce((a, b) => a + b, 0) && (
                    <div className="mt-3 text-xs text-slate-500">
                      {t({ ar: "قبل التعديلات:", en: "Before adjustments:" })} <span className="tabular-nums">{ok!.result.baseGroups.reduce((a, b) => a + b, 0)}</span>
                    </div>
                  )}
                </div>

                <section>
                  <h3 className="mb-2 font-semibold text-slate-900">{t({ ar: "فقرة جاهزة لقسم المنهجية", en: "Ready-to-use Methods paragraph" })}</h3>
                  <p className="rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700 ring-1 ring-slate-200" dir={lang === "ar" ? "rtl" : "ltr"}>
                    {paragraph}
                  </p>
                  <div className="no-print mt-3 flex flex-wrap gap-2">
                    <button onClick={copy} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
                      {copied ? t({ ar: "✓ تم النسخ", en: "✓ Copied" }) : t({ ar: "نسخ الفقرة", en: "Copy paragraph" })}
                    </button>
                    <button onClick={() => window.print()} className="rounded-lg px-4 py-2 text-sm font-medium text-brand-700 ring-1 ring-brand-500 hover:bg-brand-50">
                      {t({ ar: "حفظ كـ PDF / طباعة", en: "Save as PDF / Print" })}
                    </button>
                  </div>
                </section>

                <section className="print-only">
                  <h3 className="mb-2 font-semibold text-slate-900">{t({ ar: "المدخلات", en: "Inputs" })}</h3>
                  <table className="w-full text-sm">
                    <tbody>
                      {study.fields.map((f) => (
                        <tr key={f.key} className="border-b border-slate-100">
                          <td className="py-1 text-slate-600">{t(f.label)}</td>
                          <td className="py-1 font-medium tabular-nums">{fmt(outcome.values[f.key])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section className="text-sm">
                  <h3 className="mb-1 font-semibold text-slate-900">{t({ ar: "المعادلة", en: "Formula" })}</h3>
                  <div className="ltr overflow-x-auto rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">{study.formula}</div>
                  <h3 className="mb-1 mt-3 font-semibold text-slate-900">{t({ ar: "المرجع", en: "Reference" })}</h3>
                  <p className="ltr text-start text-xs leading-5 text-slate-600">{study.reference}</p>
                </section>
              </>
            )}
          </div>
          <p className="no-print mt-3 px-1 text-xs leading-5 text-slate-500">
            {t({
              ar: "تنبيه: النتيجة تعتمد على صحة القيم المُدخلة. يُنصح بمراجعة إحصائي عند التصاميم المعقدة.",
              en: "Note: results depend on the values you enter. Consult a statistician for complex designs.",
            })}
          </p>
        </div>
      </div>

      {/* Mobile: the result card is far below the inputs, so keep the number visible at all times */}
      {ok && (
        <div className="no-print fixed inset-x-0 bottom-0 z-10 border-t border-brand-100 bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <div>
              <div className="text-xs text-slate-500">{t({ ar: "حجم العينة المطلوب", en: "Required sample size" })}</div>
              <div className="text-2xl font-bold tabular-nums text-brand-700">
                {ok.result.total}
                {twoGroups && <span className="ms-2 text-sm font-normal text-slate-500">({ok.result.groups.join(" + ")})</span>}
              </div>
            </div>
            <a href="#result" className="ms-auto rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white">
              {t({ ar: "الفقرة والتفاصيل", en: "Paragraph & details" })}
            </a>
          </div>
        </div>
      )}
      <div className="h-20 lg:hidden" aria-hidden />
    </div>
  );
}

// ---------------- small UI pieces ----------------

function Card({ title, children }: { title: L; children: ReactNode }) {
  const { t } = useT();
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="mb-4 font-semibold text-slate-900">{t(title)}</h3>
      {children}
    </section>
  );
}

function NumberInput(props: { label: string; help?: string; value: string; step?: number; suffix?: string; error?: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">{props.label}</span>
      <div className="relative mt-1">
        <input
          type="number"
          inputMode="decimal"
          dir="ltr"
          step={props.step ?? 1}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          className={`w-full rounded-lg border bg-white px-3 py-2 tabular-nums outline-none focus:ring-2 ${props.error ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:border-brand-500 focus:ring-brand-100"} ${props.suffix ? "pr-12" : ""}`}
        />
        {/* Numbers are always LTR, so the unit sits physically on the right in both languages (left of the spin buttons) */}
        {props.suffix && <span className="pointer-events-none absolute inset-y-0 right-7 flex items-center text-slate-400">{props.suffix}</span>}
      </div>
      {props.error ? <span className="mt-1 block text-xs text-red-600">{props.error}</span> : props.help && <span className="mt-1 block text-xs leading-5 text-slate-500">{props.help}</span>}
    </label>
  );
}

function Select(props: { label: string; help?: string; value: number; options: { value: number; label: string }[]; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">{props.label}</span>
      <select
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {props.help && <span className="mt-1 block text-xs leading-5 text-slate-500">{props.help}</span>}
    </label>
  );
}

function Toggle(props: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-brand-500" />
      <span>
        <span className="block text-sm font-medium text-slate-800">{props.label}</span>
        {props.help && <span className="block text-xs leading-5 text-slate-500">{props.help}</span>}
      </span>
    </label>
  );
}
