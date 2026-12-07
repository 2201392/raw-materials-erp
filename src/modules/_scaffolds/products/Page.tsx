import { ModuleDisabledNotice } from '../../../components/ModuleDisabledNotice';

// وحدة "إدارة المنتجات" — الجدول والـ schema موجودان في supabase/migrations،
// وهذه نقطة البداية لواجهتها الكاملة. التفعيل الفعلي فقط من src/config/moduleActivation.ts.
export default function Page() {
  return <ModuleDisabledNotice moduleNameAr="إدارة المنتجات" />;
}
