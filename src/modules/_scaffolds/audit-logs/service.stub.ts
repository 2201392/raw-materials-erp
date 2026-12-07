// طبقة خدمة أولية لوحدة "سجل العمليات" — توقيعات فقط دون منطق كامل بعد.
// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.
export const auditLogsService = {
  async list(): Promise<unknown[]> {
    throw new Error('غير مُفعّلة بعد: سجل العمليات');
  },
};
