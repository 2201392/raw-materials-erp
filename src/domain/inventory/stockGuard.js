export function assertSufficientStock(currentQuantity, requestedQuantity) {
  if (requestedQuantity <= 0) {
    throw new Error('الكمية المطلوبة يجب أن تكون أكبر من صفر');
  }
  if (requestedQuantity > currentQuantity) {
    throw new Error('الكمية المطلوبة تتجاوز الرصيد المتاح - غير مسموح بمخزون سالب');
  }
  return currentQuantity - requestedQuantity;
}
