# التثبيت

## المتطلبات
- Node.js 18 أو أحدث
- حساب Supabase (فقط عند الانتقال من Demo Mode إلى الوضع الحقيقي)
- حساب Vercel (فقط عند النشر الفعلي)

## 1) التشغيل المحلي في Demo Mode (لا يحتاج أي مفتاح)
```
npm install
cp .env.example .env     # اتركه فارغاً
npm run dev
```

## 2) الانتقال إلى Supabase الحقيقي
1. أنشئ مشروع Supabase جديد.
2. من SQL Editor، شغّل ملفات `supabase/migrations/0001...0013` **بالترتيب الرقمي**، ثم `supabase/seed.sql` إن رغبت ببيانات تجريبية في قاعدة البيانات نفسها (أو عبر Supabase CLI: `supabase link` ثم `supabase db push`).
3. أنشئ أول حساب Super Admin:
   - أنشئ مستخدماً عبر Supabase Auth (Dashboard أو `supabase.auth.signUp`).
   - أضف صفاً له في `profiles`، ثم اربطه بدور `super_admin` في `user_roles`.
   - **لا تضع كلمة مرور ثابتة في الكود** — هذه الخطوة تُنفَّذ مرة واحدة يدوياً أو عبر سكربت إعداد آمن منفصل.
4. انسخ `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` إلى `.env`. بمجرد تعبئتهما يتحول النظام تلقائياً من Demo Mode إلى الوضع الحقيقي (`src/lib/runtimeMode.ts`).
5. **لا تضع** `SUPABASE_SERVICE_ROLE_KEY` في `.env` الخاص بالواجهة أبداً؛ يُستخدم فقط من بيئة خادم/CI آمنة لاحقاً عند الحاجة.

## 3) النشر على Vercel
```
vercel --prod
```
ثم أضف `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` في إعدادات مشروع Vercel (Environment Variables)، وليس في الكود.

## 4) تفعيل وحدة جديدة
بعد اختبارها فعلياً: افتح `src/config/moduleActivation.ts` وغيّر قيمتها إلى `true`، ثم حدّث حالتها في `src/config/modulesRegistry.ts` إلى `'ACTIVE'`. لا حاجة لإعادة بناء المعمارية.
