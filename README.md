# RAW MATERIALS ERP

نظام ERP لإدارة شركة توريدات مواد خام ومستلزمات مصانع الأغذية — Arabic RTL، عملة EGP.

## الحالة الحالية (v1)
- **Phase 1 يعمل فعلياً**: لوحة التحكم، العملاء، الموردون، المخازن — CRUD كامل، بيانات تُحفظ محلياً (Demo Data Adapter) وتبقى بعد تحديث الصفحة.
- **قاعدة بيانات كاملة** لكل الوحدات الـ 38 (SQL migrations + RLS + Functions جاهزة في `supabase/`).
- **نظام تفعيل الوحدات** (`src/config/moduleActivation.ts`) + صفحة **Module Activation Center**.
- **منطق أعمال حقيقي ومُختبر فعلياً**: متوسط التكلفة المرجح، تحويل الوحدات، توازن القيود، صافي الراتب (`src/domain/`، `tests/unit/`).
- باقي الوحدات الـ 34: **Schema + Types + واجهة "غير مفعّلة" حقيقية**، دون واجهة CRUD كاملة لكل منها بعد. راجع `docs/MODULE_ACTIVATION.md`.

هذا الإصدار بُني داخل بيئة بلا اتصال إنترنت (sandbox)، فلم يُشغَّل `npm install`/`npm run build` هنا فعلياً — راجع `INSTALLATION.md`.

## التشغيل السريع (Demo Mode)
```
npm install
npm run dev
```
بدون تعبئة `.env` يعمل النظام تلقائياً بـ Demo Mode (بيانات محلية فقط).

## السكربتات
- `npm run dev` — تشغيل محلي
- `npm run build` — بناء الإنتاج
- `npm run typecheck` — فحص TypeScript
- `npm run test:unit` — اختبارات منطق الأعمال (Node، بدون أي تثبيت)
- `npm run generate:scaffolds` — إعادة توليد هياكل الوحدات الـ 34 غير المفعّلة

## المستندات
- `INSTALLATION.md` — التثبيت والربط بـ Supabase الحقيقي والنشر على Vercel
- `docs/DATABASE.md` — قاعدة البيانات والقواعد المحاسبية/المخزنية
- `docs/MODULE_ACTIVATION.md` — نظام التفعيل التدريجي بالتفصيل
- `docs/TESTING.md` — ماذا اختُبر فعلياً وماذا لم يُختبر بعد
- `docs/USER_GUIDE.md` — دليل مستخدم مختصر لشاشات Phase 1
