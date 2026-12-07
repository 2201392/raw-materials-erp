import test from 'node:test';
import assert from 'node:assert/strict';
import { isModuleActive, assertModuleActive } from '../../src/domain/moduleActivationGuard.js';

const flags = { dashboard: true, products: false };

test('الوحدة المفعّلة يُسمح بالوصول إليها', () => {
  assert.equal(isModuleActive(flags, 'dashboard'), true);
  assert.doesNotThrow(() => assertModuleActive(flags, 'dashboard'));
});

test('الوحدة غير المفعّلة تُرفض برسالة واحدة محددة في المواصفة', () => {
  assert.throws(() => assertModuleActive(flags, 'products'),
    /هذه الوحدة جاهزة داخل النظام، ولكن لم يتم تفعيلها بعد\./);
});
