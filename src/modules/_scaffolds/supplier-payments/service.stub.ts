// طبقة خدمة أولية لوحدة "مدفوعات الموردين" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const supplierPaymentsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: مدفوعات الموردين');
  },
};
