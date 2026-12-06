import { useState } from "react";
import { useT, type L } from "./i18n";
import { studies, studyById, type StudyId } from "./studies";

/** Guided question tree: each answer leads to another question or to a study type. */
interface Question {
  q: L;
  answers: { label: L; hint?: L; next: Question | StudyId }[];
}

const outcomeTwoGroups: Question = {
  q: { ar: "ما نوع النتيجة التي تقيسها؟", en: "What kind of outcome are you measuring?" },
  answers: [
    { label: { ar: "نعم / لا (نسبة)", en: "Yes / No (a proportion)" }, hint: { ar: "شُفي/لم يُشفَ، أُصيب/لم يُصب", en: "cured / not cured, infected / not" }, next: "twoProportions" },
    { label: { ar: "قيمة رقمية (متوسط)", en: "A number (a mean)" }, hint: { ar: "ضغط الدم، الوزن، درجة اختبار", en: "blood pressure, weight, a score" }, next: "twoMeans" },
  ],
};

const tree: Question = {
  q: { ar: "ما الهدف الرئيسي لدراستك؟", en: "What is the main aim of your study?" },
  answers: [
    {
      label: { ar: "وصف أو تقدير شيء في مجموعة واحدة", en: "Describe or estimate something in one group" },
      hint: { ar: "مثل: ما نسبة انتشار…؟ ما متوسط…؟", en: "e.g. What is the prevalence of…? What is the mean…?" },
      next: {
        q: { ar: "ما الذي تريد تقديره؟", en: "What do you want to estimate?" },
        answers: [
          { label: { ar: "نسبة (%)", en: "A proportion (%)" }, hint: { ar: "انتشار مرض، نسبة الرضا، نسبة المعرفة", en: "prevalence, satisfaction, knowledge" }, next: "singleProportion" },
          { label: { ar: "متوسط قيمة رقمية", en: "The mean of a number" }, hint: { ar: "متوسط الضغط، متوسط العمر", en: "mean blood pressure, mean age" }, next: "singleMean" },
        ],
      },
    },
    {
      label: { ar: "مقارنة بين مجموعتين", en: "Compare two groups" },
      hint: { ar: "تجربة سريرية، مقارنة علاجين، عامل خطر", en: "clinical trial, two treatments, a risk factor" },
      next: {
        q: { ar: "كيف صُمّمت المقارنة؟", en: "How is the comparison designed?" },
        answers: [
          { label: { ar: "مجموعتان مختلفتان (تجربة سريرية أو مقارنة)", en: "Two separate groups (trial or comparison)" }, next: outcomeTwoGroups },
          { label: { ar: "نفس الأشخاص قبل وبعد", en: "Same people before and after" }, next: "pairedMeans" },
          { label: { ar: "مصابون مقابل غير مصابين، ونبحث في التعرّض السابق", en: "Cases vs controls, looking back at exposure" }, hint: { ar: "Case-control — Odds Ratio", en: "Odds ratio" }, next: "caseControl" },
          { label: { ar: "متعرّضون مقابل غير متعرّضين، ونتابع حدوث المرض", en: "Exposed vs unexposed, followed for disease" }, hint: { ar: "Cohort — Relative Risk", en: "Relative risk" }, next: "cohort" },
        ],
      },
    },
    {
      label: { ar: "دراسة العلاقة بين متغيرين رقميين", en: "Relationship between two numeric variables" },
      hint: { ar: "هل يرتبط العمر بضغط الدم؟", en: "Is age correlated with blood pressure?" },
      next: "correlation",
    },
    {
      label: { ar: "تقييم دقة اختبار تشخيصي", en: "Evaluate a diagnostic test" },
      hint: { ar: "حساسية ونوعية فحص مقارنة بالمعيار الذهبي", en: "sensitivity & specificity vs a gold standard" },
      next: "diagnostic",
    },
  ],
};

export function Chooser({ onPick }: { onPick: (id: StudyId) => void }) {
  const { t } = useT();
  const [mode, setMode] = useState<"guide" | "list">("guide");
  const [path, setPath] = useState<Question[]>([tree]);
  const current = path[path.length - 1];

  const choose = (next: Question | StudyId) => {
    if (typeof next === "string") onPick(next);
    else setPath([...path, next]);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {(["guide", "list"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${mode === m ? "bg-brand-500 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            {m === "guide" ? t({ ar: "ساعدني في الاختيار", en: "Help me choose" }) : t({ ar: "أعرف نوع دراستي", en: "I know my study type" })}
          </button>
        ))}
      </div>

      {mode === "guide" ? (
        <section>
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
            {t({ ar: "سؤال", en: "Question" })} {path.length}
            {path.length > 1 && (
              <button onClick={() => setPath(path.slice(0, -1))} className="ms-auto rounded-md px-2 py-1 text-brand-600 hover:bg-brand-50">
                {t({ ar: "→ رجوع", en: "← Back" })}
              </button>
            )}
          </div>
          <h2 className="mb-4 text-xl font-bold text-slate-900">{t(current.q)}</h2>
          <div className="grid gap-3">
            {current.answers.map((a, i) => (
              <button
                key={i}
                onClick={() => choose(a.next)}
                className="group rounded-xl bg-white p-4 text-start shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-brand-500"
              >
                <div className="font-semibold text-slate-900 group-hover:text-brand-700">{t(a.label)}</div>
                {a.hint && <div className="mt-1 text-sm text-slate-500">{t(a.hint)}</div>}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {studies.map((s) => (
            <button
              key={s.id}
              onClick={() => onPick(s.id)}
              className="group rounded-xl bg-white p-4 text-start shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-brand-500"
            >
              <div className="font-semibold text-slate-900 group-hover:text-brand-700">{t(s.title)}</div>
              <div className="mt-1 text-sm text-slate-500">{t(studyById(s.id).examples)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
