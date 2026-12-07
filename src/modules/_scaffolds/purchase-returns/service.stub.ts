// طبقة خدمة أولية لوحدة "مرتجعات الشراء" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const purchaseReturnsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: مرتجعات الشراء');
  },
};
