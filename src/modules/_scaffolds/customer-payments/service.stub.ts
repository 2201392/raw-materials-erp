// طبقة خدمة أولية لوحدة "تحصيلات العملاء" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const customerPaymentsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: تحصيلات العملاء');
  },
};
