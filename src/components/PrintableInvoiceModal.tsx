import { Button, Modal } from './ui';

export interface PrintableInvoiceData {
  invoiceNumber: string;
  direction: 'sale' | 'purchase';
  invoiceDate: string;
  partyName: string;
  notes?: string;
  isDirect?: boolean;
  grandTotal: number;
  paidTotal: number;
  items: {
    productName: string;
    warehouseName: string;
    unitName?: string;
    quantity: number;
    unitPrice: number;
  }[];
}

interface Props {
  invoice: PrintableInvoiceData | null;
  onClose: () => void;
}

export function printInvoiceDocument(invoice: PrintableInvoiceData) {
  const remaining = Math.max(0, invoice.grandTotal - invoice.paidTotal);
  const title = invoice.direction === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات';
  const partyLabel = invoice.direction === 'sale' ? 'العميل' : 'المورد';

  const rowsHtml = invoice.items
    .map(
      (item) => `
      <tr>
        <td>${item.productName}</td>
        <td>${item.warehouseName || '—'}</td>
        <td>${item.quantity.toLocaleString('ar-EG')} ${item.unitName || ''}</td>
        <td>${item.unitPrice.toLocaleString('ar-EG')} ج.م</td>
        <td><strong>${(item.quantity * item.unitPrice).toLocaleString('ar-EG')} ج.م</strong></td>
      </tr>`
    )
    .join('');

  const printWin = window.open('', '_blank', 'width=850,height=700');
  if (!printWin) {
    alert('المتصفح منع فتح نافذة الطباعة. اسمحي بالنوافذ المنبثقة (Pop-ups) لهذا الموقع.');
    return;
  }

  printWin.document.write(`
    <!doctype html>
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <title>${title} - ${invoice.invoiceNumber}</title>
        <style>
          body { font-family: Arial, Tahoma, sans-serif; color: #0f172a; margin: 24px; direction: rtl; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
          h1 { margin: 0 0 6px; font-size: 20px; }
          .muted { color: #334155; font-size: 13px; margin: 3px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: right; }
          th { background: #f1f5f9; }
          .notes { margin-top: 14px; background: #f8fafc; padding: 10px; border-radius: 6px; font-size: 12px; }
          .totals { margin-top: 16px; text-align: left; font-size: 13px; line-height: 1.9; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>${title}</h1>
            <p class="muted"><strong>رقم الفاتورة:</strong> ${invoice.invoiceNumber}${invoice.isDirect ? ' · تسليم مباشر' : ''}</p>
            <p class="muted"><strong>التاريخ:</strong> ${invoice.invoiceDate}</p>
          </div>
          <div style="text-align:left;">
            <p class="muted"><strong>${partyLabel}:</strong> ${invoice.partyName || '—'}</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>الخامة / الصنف</th>
              <th>المخزن</th>
              <th>العدد / الوزن</th>
              <th>سعر الوحدة</th>
              <th>الإجمالي</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        ${invoice.notes ? `<div class="notes"><strong>البيان / ملاحظات:</strong> ${invoice.notes}</div>` : ''}

        <div class="totals">
          <div>الإجمالي الكلي: <strong>${invoice.grandTotal.toLocaleString('ar-EG')} ج.م</strong></div>
          <div>الدفعة / المحصّل: <strong>${invoice.paidTotal.toLocaleString('ar-EG')} ج.م</strong></div>
          <div>المتبقي: <strong>${remaining.toLocaleString('ar-EG')} ج.م</strong></div>
        </div>

        <script>
          window.onload = function () {
            window.print();
            window.close();
          };
        </script>
      </body>
    </html>
  `);
  printWin.document.close();
}

export function PrintableInvoiceModal({ invoice, onClose }: Props) {
  if (!invoice) return null;

  const remaining = Math.max(0, invoice.grandTotal - invoice.paidTotal);

  return (
    <Modal title={`طباعة الفاتورة ${invoice.invoiceNumber}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-900">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {invoice.direction === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات'}
              </h2>
              <p className="text-xs text-slate-600">
                رقم الفاتورة: <strong>{invoice.invoiceNumber}</strong>
                {invoice.isDirect ? ' · تسليم مباشر' : ''}
              </p>
              <p className="text-xs text-slate-600">التاريخ: {invoice.invoiceDate}</p>
            </div>
            <div className="text-left text-xs text-slate-700">
              <p>
                {invoice.direction === 'sale' ? 'العميل' : 'المورد'}: <strong>{invoice.partyName || '—'}</strong>
              </p>
            </div>
          </div>

          <table className="mt-4 w-full border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="p-2">الخامة / الصنف</th>
                <th className="p-2">المخزن</th>
                <th className="p-2">العدد / الوزن</th>
                <th className="p-2">سعر الوحدة</th>
                <th className="p-2">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  <td className="p-2 font-medium">{item.productName}</td>
                  <td className="p-2">{item.warehouseName || '—'}</td>
                  <td className="p-2">
                    {item.quantity.toLocaleString('ar-EG')} {item.unitName || ''}
                  </td>
                  <td className="p-2">{item.unitPrice.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-2 font-semibold">
                    {(item.quantity * item.unitPrice).toLocaleString('ar-EG')} ج.م
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {invoice.notes && (
            <p className="mt-3 rounded bg-slate-50 p-2 text-xs text-slate-700">
              <strong>البيان / ملاحظات:</strong> {invoice.notes}
            </p>
          )}

          <div className="mt-4 flex flex-col items-end gap-1 border-t border-slate-200 pt-3 text-xs">
            <p>الإجمالي الكلي: <strong>{invoice.grandTotal.toLocaleString('ar-EG')} ج.م</strong></p>
            <p>الدفعة / المحصّل: <strong>{invoice.paidTotal.toLocaleString('ar-EG')} ج.م</strong></p>
            <p>المتبقي: <strong>{remaining.toLocaleString('ar-EG')} ج.م</strong></p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>إغلاق</Button>
          <Button onClick={() => printInvoiceDocument(invoice)}>طباعة الفاتورة</Button>
        </div>
      </div>
    </Modal>
  );
}
