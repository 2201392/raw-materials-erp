import { Card } from './ui';
import { DISABLED_MODULE_MESSAGE } from '../config/moduleActivation';

export function ModuleDisabledNotice({ moduleNameAr }: { moduleNameAr: string }) {
  return (
    <Card className="mx-auto mt-10 max-w-md p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-2xl">🔒</div>
      <h2 className="mb-2 text-lg font-bold text-navy-800">{moduleNameAr}</h2>
      <p className="text-sm text-slate-500">{DISABLED_MODULE_MESSAGE}</p>
    </Card>
  );
}
