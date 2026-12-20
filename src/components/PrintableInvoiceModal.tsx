import { Button, Modal } from './ui';

export interface PrintableInvoiceData {
  invoiceNumber: string;
  direction: 'sale' | 'purchase';
  invoiceDate: string;
  partyName: string;
  partyAddress?: string;
  partyPhone?: string;
  logoUrl?: string;
  notes?: string;
  isDirect?: boolean;
  grandTotal: number;
  paidTotal: number;
  items: {
    productName: string;
    warehouseName?: string;
    unitName?: string;
    quantity: number;
    unitPrice: number;
  }[];
}

interface Props {
  invoice: PrintableInvoiceData | null;
  onClose: () => void;
}

const DEFAULT_LOGO_PATH = '/logo.jpg';

export function printInvoiceDocument(invoice: PrintableInvoiceData) {
  const remaining = Math.max(0, invoice.grandTotal - invoice.paidTotal);
  const title = invoice.direction === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات';
  const partyLabel = invoice.direction === 'sale' ? 'العميل' : 'المورد';
  const logoSrc = invoice.logoUrl || `${window.location.origin}${DEFAULT_LOGO_PATH}`;

  const rowsHtml = invoice.items
    .map(
      (item) => `
      <tr>
        <td>${item.productName}</td>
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
          @page { margin: 14mm; }
          body { font-family: Arial, Tahoma, sans-serif; color: #0f172a; margin: 0; direction: rtl; }
          .sheet { border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 18px; }
          .top-title { text-align: center; font-size: 22px; font-weight: 700; margin: 0 0 14px; padding-bottom: 10px; border-bottom: 2px solid #e2e8f0; }
          .meta-grid { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
          .right-box { font-size: 13px; line-height: 1.8; }
          .left-box { text-align: left; font-size: 13px; line-height: 1.8; }
          .logo { max-height: 54px; max-width: 150px; object-fit: contain; margin-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: right; }
          th { background: #f8fafc; }
          .notes { margin-top: 12px; background: #f8fafc; padding: 8px 10px; border-radius: 6px; font-size: 12px; }
          .totals { margin-top: 14px; text-align: left; font-size: 13px; line-height: 1.9; }
        </style>
      </head>
      <body>
        <div class="sheet">
          <h1 class="top-title">${title}</h1>
          <div class="meta-grid">
            <div class="right-box">
              <div><strong>${partyLabel}:</strong> ${invoice.partyName || '—'}</div>
              <div><strong>العنوان:</strong> ${invoice.partyAddress || '—'}</div>
              <div><strong>التليفون:</strong> ${invoice.partyPhone || '—'}</div>
            </div>
            <div class="left-box">
              <img class="logo" src="${logoSrc}" alt="شعار الشركة" onerror="this.style.display='none'" />
              <div><strong>رقم الفاتورة:</strong> ${invoice.invoiceNumber}</div>
              <div><strong>التاريخ:</strong> ${invoice.invoiceDate}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>الخامة / الصنف</th>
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
        </div>

        <script>
          // استنى الصورة تتحمل الأول وبعدين اطبعي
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
  const logoSrc = invoice.logoUrl || DEFAULT_LOGO_PATH;

  return (
    <Modal title={`طباعة الفاتورة ${invoice.invoiceNumber}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-900">
          <h2 className="border-b border-slate-200 pb-3 text-center text-lg font-bold text-slate-900">
            {invoice.direction === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات'}
          </h2>

          <div className="mt-3 flex items-start justify-between gap-4 border-b border-slate-200 pb-3 text-xs">
            <div className="space-y-1 text-slate-700">
              <p>
                {invoice.direction === 'sale' ? 'العميل' : 'المورد'}: <strong>{invoice.partyName || '—'}</strong>
              </p>
              <p>العنوان: {invoice.partyAddress || '—'}</p>
              <p>التليفون: {invoice.partyPhone || '—'}</p>
            </div>
            <div className="space-y-1 text-left text-slate-700">
              <img
                src={logoSrc}
                alt="شعار الشركة"
                className="mb-1 ml-auto max-h-12 object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <p>رقم الفاتورة: <strong>{invoice.invoiceNumber}</strong></p>
              <p>التاريخ: {invoice.invoiceDate}</p>
            </div>
          </div>

          <table className="mt-4 w-full border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="p-2">الخامة / الصنف</th>
                <th className="p-2">العدد / الوزن</th>
                <th className="p-2">سعر الوحدة</th>
                <th className="p-2">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  <td className="p-2 font-medium">{item.productName}</td>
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