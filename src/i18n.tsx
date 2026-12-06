import { createContext, useContext } from "react";

export type Lang = "ar" | "en";
export interface L {
  ar: string;
  en: string;
}

export const LangContext = createContext<Lang>("ar");

export function useT() {
  const lang = useContext(LangContext);
  return { lang, t: (l: L) => l[lang] };
}

/** Format a number for display; trims trailing zeros. Western digits in both languages (standard in research writing). */
export function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "—";
  return Number(n.toFixed(digits)).toLocaleString("en-US", { maximumFractionDigits: digits });
}
