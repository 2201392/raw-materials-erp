import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNetSalary } from '../../src/domain/payroll/netSalary.js';

test('حساب صافي الراتب الكامل حسب المعادلة المعتمدة', () => {
  const net = calculateNetSalary({
    basicSalary: 6000, allowances: 500, bonuses: 200, incentives: 100, overtime: 150,
    deductions: 50, loanInstallment: 300, advancesDeducted: 100,
  });
  assert.equal(net, 6500);
});

test('رفض راتب أساسي سالب', () => {
  assert.throws(() => calculateNetSalary({ basicSalary: -100 }));
});
