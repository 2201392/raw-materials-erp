import { modulesRegistry } from '../../config/modulesRegistry';
import { moduleActivation } from '../../config/moduleActivation';
import { Card, Badge } from '../../components/ui';
import { useAuth } from '../../auth/AuthContext';

const STATUS_TONE = { ACTIVE: 'success', TESTING: 'warning', NOT_ACTIVATED: 'neutral', DISABLED: 'danger' } as const;
const STATUS_LABEL_AR = { ACTIVE: 'مفعّلة', TESTING: 'قيد الاختبار', NOT_ACTIVATED: 'غير مفعّلة', DISABLED: 'معطّلة' } as const;

export function ActivationCenterPage() {
  const { user } = useAuth();
  const isAuthorized = user?.role === 'super_admin';
  const activeCount = Object.values(moduleActivation).filter(Boolean).length;
  const totalCount = Object.keys(moduleActivation).length;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-navy-800">مركز تفعيل الوحدات</h1>
      <p className="text-sm text-slate-500">
        التفعيل الفعلي يتم فقط من ملف <code className="rounded bg-slate-100 px-1">src/config/moduleActivation.ts</code> بعد
        اجتياز الوحدة للاختبار. هذه الشاشة للعرض والمراجعة، ولا تتجاوز شرط الاختبار أو الاعتماد.
      </p>
      <Card>
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr><th className="p-3">الوحدة</th><th className="p-3">الحالة</th><th className="p-3">تعتمد على</th><th className="p-3">ملاحظات</th></tr>
          </thead>
          <tbody>
            {modulesRegistry.map((m) => (
              <tr key={m.key} className="border-t border-slate-100">
                <td className="p-3 font-medium text-slate-700">{m.nameAr}</td>
                <td className="p-3"><Badge tone={STATUS_TONE[m.status]}>{STATUS_LABEL_AR[m.status]}</Badge></td>
                <td className="p-3 text-xs text-slate-400">{m.dependsOn.length ? m.dependsOn.join('، ') : '—'}</td>
                <td className="p-3 text-xs text-slate-400">{m.notes ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {!isAuthorized && <p className="text-xs text-amber-600">تحتاج صلاحية "مدير عام للنظام" لتعديل حالة التفعيل.</p>}
      <p className="text-xs text-slate-400">{activeCount} وحدة مفعّلة من أصل {totalCount}، مطابقة لملف moduleActivation.ts الحالي.</p>
    </div>
  );
}
