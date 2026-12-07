// طبقة خدمة أولية لوحدة "دفتر الأستاذ" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const generalLedgerService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: دفتر الأستاذ');
  },
};
