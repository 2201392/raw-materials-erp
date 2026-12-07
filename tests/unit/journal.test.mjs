import test from 'node:test';
import assert from 'node:assert/strict';
import { assertJournalBalanced, buildTrialBalance } from '../../src/domain/accounting/journal.js';

test('قبول قيد متوازن', () => {
  const r = assertJournalBalanced([{ debit: 500, credit: 0 }, { debit: 0, credit: 500 }]);
  assert.equal(r.totalDebit, 500);
});

test('رفض قيد غير متوازن', () => {
  assert.throws(() => assertJournalBalanced([{ debit: 500, credit: 0 }, { debit: 0, credit: 400 }]));
});

test('بناء ميزان المراجعة من سطور القيود', () => {
  const tb = buildTrialBalance([
    { accountCode: '1000', debit: 500, credit: 0 },
    { accountCode: '4000', debit: 0, credit: 500 },
  ]);
  assert.equal(tb.length, 2);
});
