/**
 * متوسط التكلفة المرجح المتحرك — يطابق apply_stock_movement() في 0012_functions_and_triggers.sql
 * @param {{previousQuantity:number, previousAverageCost:number, receivedQuantity:number, receivedUnitCost:number}} input
 */
export function updateWeightedAverageCost({ previousQuantity, previousAverageCost, receivedQuantity, receivedUnitCost }) {
  if (receivedQuantity <= 0) {
    throw new Error('الكمية المستلمة يجب أن تكون أكبر من صفر');
  }
  const previousValue = previousQuantity * previousAverageCost;
  const receivedValue = receivedQuantity * receivedUnitCost;
  const newQuantity = previousQuantity + receivedQuantity;
  const newAverageCost = newQuantity === 0 ? 0 : (previousValue + receivedValue) / newQuantity;
  return { newQuantity, newAverageCost: Math.round(newAverageCost * 10000) / 10000 };
}
