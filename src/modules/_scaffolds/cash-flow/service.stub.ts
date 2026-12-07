// طبقة خدمة أولية لوحدة "قائمة التدفقات النقدية" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const cashFlowService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: قائمة التدفقات النقدية');
  },
};
