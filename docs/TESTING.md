# الاختبارات — ماذا شُغِّل فعلياً، وماذا لم يُشغَّل

## نُفِّذ فعلياً في هذه البيئة (لا يحتاج أي تثبيت)
```
$ node --test tests/unit/*.test.mjs
# tests 14
# pass 14
# fail 0
```
يغطي: متوسط التكلفة المرجح المتحرك، تحويل الوحدات (طن↔كجم)، منع المخزون السالب، توازن القيد المحاسبي + ميزان المراجعة، معادلة صافي الراتب، حارس تفعيل الوحدات (رسالة الرفض الدقيقة).

## مكتوب لكن غير مُشغَّل هنا (يحتاج `npm install` وشبكة إنترنت)
- `tests/integration/` — اختبارات React (Vitest + Testing Library) لتدفقات Phase 1 (إضافة/تعديل عميل، إنشاء مخزن...).
- `tests/e2e/` — سيناريو Playwright لتصفح فعلي بالمتصفح.
- `npm run build` و `npm run typecheck` — لم يُشغَّلا: `npm install` فشل بخطأ شبكة حقيقي وموثَّق:
  ```
  npm error code ENOTFOUND
  npm error network request to https://registry.npmjs.org/... failed, reason: getaddrinfo ENOTFOUND registry.npmjs.org
  ```
  هذا sandbox بلا اتصال إنترنت صادر (مؤكَّد عبر اختبار مباشر). شغّلهما على جهازك بعد `npm install` للتأكد قبل أي نشر فعلي.

## مطابقة قائمة Part 11 (Phase 1 Acceptance Tests) من طلبكم
| البند | الحالة |
|---|---|
| Dashboard renders correctly | مبني؛ غير مُتحقَّق في متصفح فعلي هنا |
| Demo metrics calculated (not hardcoded) | **محقَّق بالكود** — `dashboardService.metrics()` يحسب من بيانات حية |
| Customer/Warehouse/Supplier create & edit | مبني في الواجهة؛ غير مُتحقَّق في متصفح فعلي هنا |
| Data persists after refresh | **محقَّق بالتصميم** — `localStorage` عبر Demo Adapter |
| Mobile layout | مبني بـ Tailwind المتجاوب؛ غير مُتحقَّق بصرياً |
| Disabled modules cannot be accessed | **محقَّق ومُختبر آلياً** — حارس التفعيل + 14/14 اختبار ناجح |
| Authentication and permissions | Demo auth فقط (دور ثابت)؛ ليس مصادقة حقيقية — راجع INSTALLATION.md للربط بـ Supabase Auth |

**لم يُشغَّل = لم يُدَّعَ أنه مُختبر.** هذا الملف هو المرجع الصادق بدل أي ادعاء عام بأن "كل شيء يعمل".
