// طبقة خدمة أولية لوحدة "إدارة المستخدمين" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const userManagementService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: إدارة المستخدمين');
  },
};
