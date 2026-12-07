// طبقة خدمة أولية لوحدة "تحويلات المخزون" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const stockTransfersService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: تحويلات المخزون');
  },
};
