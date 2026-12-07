import test from 'node:test';
import assert from 'node:assert/strict';
import { updateWeightedAverageCost } from '../../src/domain/inventory/costing.js';

test('حساب متوسط التكلفة المرجح المتحرك بعد استلام شراء', () => {
  const result = updateWeightedAverageCost({
    previousQuantity: 100, previousAverageCost: 20,
    receivedQuantity: 50, receivedUnitCost: 26,
  });
  assert.equal(result.newQuantity, 150);
  assert.equal(result.newAverageCost, 22);
});

test('رفض استلام بكمية صفر أو سالبة', () => {
  assert.throws(() => updateWeightedAverageCost({
    previousQuantity: 10, previousAverageCost: 5, receivedQuantity: 0, receivedUnitCost: 5,
  }));
});
