export function convertToBaseUnit(quantity, conversionFactorToBase) {
  if (conversionFactorToBase <= 0) {
    throw new Error('معامل التحويل غير صالح، يجب أن يكون أكبر من صفر');
  }
  return quantity * conversionFactorToBase;
}

export function convertFromBaseUnit(baseQuantity, conversionFactorToBase) {
  if (conversionFactorToBase <= 0) {
    throw new Error('معامل التحويل غير صالح، يجب أن يكون أكبر من صفر');
  }
  return baseQuantity / conversionFactorToBase;
}
