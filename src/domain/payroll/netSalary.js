export function calculateNetSalary({
  basicSalary, allowances = 0, bonuses = 0, incentives = 0, overtime = 0,
  deductions = 0, loanInstallment = 0, advancesDeducted = 0,
}) {
  if (basicSalary < 0) {
    throw new Error('الراتب الأساسي لا يمكن أن يكون سالباً');
  }
  const net = basicSalary + allowances + bonuses + incentives + overtime
    - deductions - loanInstallment - advancesDeducted;
  return Math.round(net * 100) / 100;
}
