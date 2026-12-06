/** Generates docs/VALIDATION.md: engine output vs. reference values. Run: npm run report */
import { writeFileSync } from "node:fs";
import { referenceCases } from "../src/engine/referenceCases";

const rows = referenceCases.map((c) => {
  const got = c.run();
  const ok = JSON.stringify(got) === JSON.stringify(c.expected);
  return `| ${c.title} | ${c.inputs} | ${c.expected.join(" / ")} | ${got.join(" / ")} | ${ok ? "✅" : "❌"} | ${c.source} |`;
});
const passed = referenceCases.filter((c) => JSON.stringify(c.run()) === JSON.stringify(c.expected)).length;

const md = `# جدول التحقق — Validation Table

يُولَّد تلقائياً بالأمر \`npm run report\`. القيم لكل مجموعة (المجموعة 1 / المجموعة 2).

**النتيجة: ${passed} من ${referenceCases.length} حالة مطابقة.**

| الحالة | المدخلات | المرجع | التطبيق | تطابق | مصدر القيمة المرجعية |
|---|---|---|---|---|---|
${rows.join("\n")}

> الحالات المكتوب مصدرها "حساب يدوي" تحققت من المعادلة المنشورة فقط. الخطوة التالية في التحقق:
> إدخال نفس القيم في OpenEpi و G*Power (مجانيان) ومقارنتها، ثم مراجعة إحصائي حيوي.
`;
writeFileSync("docs/VALIDATION.md", md, "utf8");
console.log(`${passed}/${referenceCases.length} cases match → docs/VALIDATION.md`);
