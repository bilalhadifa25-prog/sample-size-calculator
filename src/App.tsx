import { useEffect, useState } from "react";
import { Calculator } from "./Calculator";
import { Chooser } from "./Chooser";
import { LangContext, type Lang } from "./i18n";
import { studyById, type StudyId } from "./studies";

export default function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const [studyId, setStudyId] = useState<StudyId | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = lang === "ar" ? "حاسبة حجم العينة" : "Sample Size Calculator";
  }, [lang]);

  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  return (
    <LangContext.Provider value={lang}>
      <div className="min-h-screen">
        <header className="no-print border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
            <button onClick={() => setStudyId(null)} className="flex items-center gap-2 text-start">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-500 text-lg font-bold text-white">n</span>
              <span>
                <span className="block font-bold leading-tight text-slate-900">{t("حاسبة حجم العينة", "Sample Size Calculator")}</span>
                <span className="block text-xs text-slate-500">{t("للدراسات الصحية والطبية", "for health & medical research")}</span>
              </span>
            </button>
            <button
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="ms-auto rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
            >
              {lang === "ar" ? "English" : "العربية"}
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">
          {studyId ? (
            <Calculator key={studyId} study={studyById(studyId)} onBack={() => setStudyId(null)} />
          ) : (
            <>
              <div className="mx-auto mb-8 max-w-3xl text-center">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t("احسب حجم عينة دراستك بخطوات بسيطة", "Calculate your study's sample size in simple steps")}</h1>
                <p className="mt-3 text-slate-600">
                  {t(
                    "أجب عن بضعة أسئلة وسنختار لك المعادلة المناسبة، مع فقرة جاهزة لقسم المنهجية ومرجعها العلمي.",
                    "Answer a few questions and we'll pick the right formula, with a ready Methods paragraph and its reference.",
                  )}
                </p>
              </div>
              <Chooser onPick={setStudyId} />
            </>
          )}
        </main>

        <footer className="no-print border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          {t(
            "مجاني بالكامل · يعمل داخل متصفحك · لا نحفظ ولا نرسل أي بيانات",
            "Completely free · Runs in your browser · We don't store or send any data",
          )}
        </footer>
      </div>
    </LangContext.Provider>
  );
}
