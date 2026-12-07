// طبقة خدمة أولية لوحدة "الإيرادات" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const revenuesService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: الإيرادات');
  },
};
