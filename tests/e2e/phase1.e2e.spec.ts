// سيناريو Playwright لمتصفح فعلي — مكتوب، يحتاج `npm install` + `npx playwright install` واتصال إنترنت.
// لم يُشغَّل داخل sandbox هذا (راجع docs/TESTING.md).
import { test, expect } from '@playwright/test';

test('التنقل بين شاشات Phase 1 والتحقق من رسالة الوحدة غير المفعّلة', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await expect(page.getByText('لوحة التحكم')).toBeVisible();
  await page.getByText('مركز تفعيل الوحدات').click();
  await expect(page.getByText('إدارة المنتجات')).toBeVisible();
});
