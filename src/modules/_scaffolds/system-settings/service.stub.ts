// طبقة خدمة أولية لوحدة "إعدادات النظام" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const systemSettingsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: إعدادات النظام');
  },
};
