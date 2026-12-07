// طبقة خدمة أولية لوحدة "أوامر البيع" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const salesOrdersService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: أوامر البيع');
  },
};
