// طبقة خدمة أولية لوحدة "ميزان المراجعة" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const trialBalanceService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: ميزان المراجعة');
  },
};
