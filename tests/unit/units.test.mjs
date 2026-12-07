import test from 'node:test';
import assert from 'node:assert/strict';
import { convertToBaseUnit, convertFromBaseUnit } from '../../src/domain/inventory/units.js';

test('تحويل الطن إلى كيلوجرام (1 طن = 1000 كجم)', () => {
  assert.equal(convertToBaseUnit(1, 1000), 1000);
  assert.equal(convertToBaseUnit(2.5, 1000), 2500);
});

test('تحويل عكسي من الوحدة الأساسية', () => {
  assert.equal(convertFromBaseUnit(2500, 1000), 2.5);
});

test('رفض معامل تحويل غير صالح', () => {
  assert.throws(() => convertToBaseUnit(1, 0));
});
