// طبقة خدمة أولية لوحدة "إدارة الضرائب" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const taxManagementService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: إدارة الضرائب');
  },
};
