// طبقة خدمة أولية لوحدة "استلام البضاعة" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const goodsReceivingService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: استلام البضاعة');
  },
};
