import { ModuleDisabledNotice } from '../../../components/ModuleDisabledNotice';

// وحدة "الخزائن النقدية" — الجدول والـ schema موجودان في supabase/migrations،
// وهذه نقطة البداية لواجهتها الكاملة. التفعيل الفعلي فقط من src/config/moduleActivation.ts.
export default function Page() {
  return <ModuleDisabledNotice moduleNameAr="الخزائن النقدية" />;
}
