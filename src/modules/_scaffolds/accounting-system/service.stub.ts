// طبقة خدمة أولية لوحدة "النظام المحاسبي" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const accountingSystemService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: النظام المحاسبي');
  },
};
