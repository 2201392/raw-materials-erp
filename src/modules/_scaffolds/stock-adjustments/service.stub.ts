// طبقة خدمة أولية لوحدة "تسويات المخزون" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const stockAdjustmentsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: تسويات المخزون');
  },
};
