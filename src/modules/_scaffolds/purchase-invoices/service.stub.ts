// طبقة خدمة أولية لوحدة "فواتير الشراء" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const purchaseInvoicesService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: فواتير الشراء');
  },
};
