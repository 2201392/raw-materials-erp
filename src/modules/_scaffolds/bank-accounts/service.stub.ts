// طبقة خدمة أولية لوحدة "الحسابات البنكية" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const bankAccountsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: الحسابات البنكية');
  },
};
