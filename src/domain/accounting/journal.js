export function assertJournalBalanced(lines) {
  const totalDebit = lines.reduce((sum, l) => sum + l.debit, 0);
  const totalCredit = lines.reduce((sum, l) => sum + l.credit, 0);
  const diff = Math.round((totalDebit - totalCredit) * 100) / 100;
  if (diff !== 0) {
    throw new Error(`القيد غير متوازن: إجمالي المدين (${totalDebit}) لا يساوي إجمالي الدائن (${totalCredit})`);
  }
  return { totalDebit, totalCredit };
}

export function buildTrialBalance(journalLinesWithAccount) {
  const byAccount = new Map();
  for (const line of journalLinesWithAccount) {
    const current = byAccount.get(line.accountCode) ?? { debit: 0, credit: 0 };
    current.debit += line.debit;
    current.credit += line.credit;
    byAccount.set(line.accountCode, current);
  }
  return Array.from(byAccount.entries()).map(([accountCode, totals]) => ({ accountCode, ...totals }));
}
