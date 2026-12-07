// اختبار تكامل (Vitest + Testing Library) لتدفق إضافة عميل — مكتوب، يحتاج npm install (jsdom) للتشغيل.
// لم يُشغَّل داخل sandbox هذا بسبب عدم توفر تثبيت الحزم (راجع docs/TESTING.md).
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CustomersPage } from '../../src/modules/customers/CustomersPage';

describe('CustomersPage', () => {
  beforeEach(() => localStorage.clear());

  it('يضيف عميلاً جديداً ويظهر في الجدول', async () => {
    render(<CustomersPage />);
    fireEvent.click(await screen.findByText('+ إضافة عميل'));
    fireEvent.change(screen.getByPlaceholderText('كود العميل'), { target: { value: 'CUST-TEST' } });
    fireEvent.change(screen.getByPlaceholderText('اسم العميل'), { target: { value: 'عميل اختباري' } });
    fireEvent.click(screen.getByText('حفظ'));
    await waitFor(() => expect(screen.getByText('عميل اختباري')).toBeTruthy());
  });
});
