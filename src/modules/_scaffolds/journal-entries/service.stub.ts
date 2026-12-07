// طبقة خدمة أولية لوحدة "القيود اليومية" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const journalEntriesService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: القيود اليومية');
  },
};
