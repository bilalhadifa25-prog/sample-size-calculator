# المرجع العلمي للمعادلات — Formula Reference

هذا الملف هو "المصدر الوحيد للحقيقة" لكل معادلة في التطبيق. أي معادلة تُضاف للمحرّك يجب أن تُوثَّق هنا أولاً مع مرجعها ومثال محلول.

## الرموز
| الرمز | المعنى |
|---|---|
| Z<sub>1-α/2</sub> | القيمة الحرجة لمستوى الثقة (1.96 عند 95%) — للاختبار ثنائي الاتجاه |
| Z<sub>1-β</sub> | القيمة المقابلة لقوة الاختبار (0.8416 عند 80%، 1.2816 عند 90%) |
| p, q=1-p | النسبة المتوقعة ومتممتها |
| d | هامش الخطأ المقبول (الدقة المطلقة) |
| σ | الانحراف المعياري |
| Δ | الفرق المراد كشفه |
| k | نسبة حجم المجموعة الثانية إلى الأولى (n₂ = k·n₁) |

جميع النتائج تُقرَّب **للأعلى** (ceiling) إلى أقرب عدد صحيح، والتقريب يتم مرة واحدة في النهاية بعد كل التعديلات.

---

## 1. تقدير نسبة واحدة (دراسة مقطعية/انتشار)
**n = Z²<sub>1-α/2</sub> · p · q / d²**

- المرجع: Lwanga SK, Lemeshow S. *Sample Size Determination in Health Studies: A Practical Manual.* WHO, 1991. ؛ Daniel WW. *Biostatistics*, 10th ed.
- مثال: p=0.5, d=0.05, ثقة 95% ← **385**

## 2. تقدير متوسط واحد
**n = Z²<sub>1-α/2</sub> · σ² / d²**

- المرجع: Lwanga & Lemeshow 1991؛ Daniel 2013.
- مثال: σ=10, d=2 ← **97**

## 3. مقارنة نسبتين مستقلتين (RCT / Cohort / Case-control)
معادلة Fleiss (مع نسبة تخصيص k):

n₁ = [ Z<sub>1-α/2</sub>·√((1+1/k)·p̄q̄) + Z<sub>1-β</sub>·√(p₁q₁ + p₂q₂/k) ]² / (p₁−p₂)²
حيث p̄ = (p₁ + k·p₂)/(1+k)

تصحيح الاستمرارية (اختياري، أكثر تحفّظاً):
n₁′ = (n₁/4)·[1 + √(1 + 2(k+1)/(n₁·k·|p₁−p₂|))]²

- المرجع: Fleiss JL, Levin B, Paik MC. *Statistical Methods for Rates and Proportions*, 3rd ed. Wiley, 2003. (نفس طريقة OpenEpi "Fleiss").
- مثال: p₁=0.5, p₂=0.3, α=0.05, قوة 80% ← **93** لكل مجموعة (103 مع التصحيح)

## 4. دراسة حالات وشواهد (Case-control) عبر Odds Ratio
تُحوَّل إلى مقارنة نسبتين: p₀ = نسبة التعرّض بين الشواهد،
**p₁ = OR·p₀ / (1 + p₀(OR−1))**، ثم معادلة (3).

- المرجع: Kelsey JL et al. *Methods in Observational Epidemiology*, 2nd ed. 1996؛ Schlesselman 1982.

## 5. دراسة أترابية (Cohort) عبر Relative Risk
p₀ = نسبة حدوث المرض لدى غير المتعرّضين، **p₁ = RR·p₀**، ثم معادلة (3).

- المرجع: Kelsey 1996؛ Lwanga & Lemeshow 1991.

## 6. مقارنة متوسطين مستقلين (t-test)
n₁ = (1+1/k)·σ²·(Z<sub>1-α/2</sub>+Z<sub>1-β</sub>)² / Δ² + Z²<sub>1-α/2</sub>/4

الحد الأخير هو تصحيح Guenther الذي يقرّب نتيجة التوزيع الطبيعي إلى نتيجة اختبار t الدقيقة (تتطابق مع G*Power في الحالات الشائعة).

- المرجع: Chow SC, Shao J, Wang H. *Sample Size Calculations in Clinical Research*, 3rd ed. 2017؛ Guenther WC. *Am Stat* 1981;35:243.
- مثال: Δ/σ = 0.5 ← **64** لكل مجموعة (G*Power: 64)

## 7. مقارنة متوسطين مترابطين (قبل/بعد — Paired t-test)
**n = (Z<sub>1-α/2</sub>+Z<sub>1-β</sub>)² · σ<sub>d</sub>² / Δ² + Z²<sub>1-α/2</sub>/2**
حيث σ<sub>d</sub> = الانحراف المعياري للفروق.

- المرجع: Chow et al. 2017؛ Guenther 1981.
- مثال: Δ/σ<sub>d</sub> = 0.5 ← **34** (G*Power: 34)

## 8. معامل الارتباط (Pearson)
**n = [ (Z<sub>1-α/2</sub>+Z<sub>1-β</sub>) / C ]² + 3**، C = ½·ln((1+r)/(1−r))

- المرجع: Hulley SB et al. *Designing Clinical Research*, 4th ed. 2013, Appendix 6C.
- مثال: r=0.3 ← **85** (جدول Hulley: 85)

## 9. دقة الاختبارات التشخيصية (Sensitivity / Specificity)
معادلة Buderer:
- للحساسية: n<sub>مرضى</sub> = Z²·Se(1−Se)/d² ← **N = n<sub>مرضى</sub> / Prevalence**
- للنوعية: n<sub>أصحاء</sub> = Z²·Sp(1−Sp)/d² ← **N = n<sub>أصحاء</sub> / (1−Prevalence)**
- الحجم النهائي = الأكبر بينهما.

- المرجع: Buderer NM. *Acad Emerg Med* 1996;3:895-900؛ Hajian-Tilaki K. *J Biomed Inform* 2014;48:193-204.
- مثال: Se=0.90, d=0.05, انتشار 20% ← **692**

---

## التعديلات (تُطبَّق بالترتيب)
1. **تصحيح المجتمع المحدود (FPC)** — عند معرفة حجم المجتمع N وكون العينة نسبة معتبرة منه:
   n′ = n / (1 + (n−1)/N) — المرجع: Daniel 2013؛ Cochran 1977.
   مثال: 384.16 مع N=1000 ← **278** (OpenEpi: 278)
2. **تأثير التصميم (Design effect)** للعينات العنقودية:
   DE = 1 + (m−1)·ICC، n′ = n·DE — المرجع: Donner & Klar 2000؛ Kish 1965.
3. **نسبة الانسحاب/عدم الاستجابة r**:
   n′ = n / (1−r) — المرجع: Chow et al. 2017.
   (ملاحظة: نقسم على (1−r) ولا نضرب في (1+r)، لأن الضرب يعطي رقماً أقل من المطلوب.)

---

## المراحل القادمة (غير مُنفَّذة بعد)
Non-inferiority / Equivalence، ANOVA، Chi-square لعدة مجموعات، Logistic & Linear regression، Survival (Schoenfeld)، Kappa، ICC، ROC/AUC، الدراسات المطابقة (Matched case-control، McNemar).
