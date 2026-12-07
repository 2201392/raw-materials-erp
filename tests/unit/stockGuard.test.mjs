import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSufficientStock } from '../../src/domain/inventory/stockGuard.js';

test('السماح بالبيع عند توفر الكمية', () => {
  assert.equal(assertSufficientStock(100, 40), 60);
});

test('منع المخزون السالب', () => {
  assert.throws(() => assertSufficientStock(10, 20), /غير مسموح بمخزون سالب/);
});
