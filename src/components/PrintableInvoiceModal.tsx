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

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printInvoiceDocument(invoice: PrintableInvoiceData) {
  const remaining = Math.max(0, invoice.grandTotal - invoice.paidTotal);
  const title = invoice.direction === 'sale' ? 'فاتورة' : 'فاتورة مشتريات';
  const partyLabel = invoice.direction === 'sale' ? 'اسم العميل' : 'اسم المورد';
  const logoSrc = invoice.logoUrl || `${window.location.origin}${DEFAULT_LOGO_PATH}`;

  const rowsHtml = invoice.items
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(item.productName)}</td>
        <td style="text-align:center;">${item.quantity.toLocaleString('en-US')}${item.unitName ? ` ${escapeHtml(item.unitName)}` : ''}</td>
        <td style="text-align:center;">${item.unitPrice.toLocaleString('en-US')}</td>
        <td style="text-align:center;"><strong>${(item.quantity * item.unitPrice).toLocaleString('en-US')}</strong></td>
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
        <title>${escapeHtml(title)} - ${escapeHtml(invoice.invoiceNumber)}</title>
        <style>
          @page { margin: 14mm; }
          body { font-family: Arial, Tahoma, sans-serif; color: #0f172a; margin: 0; direction: rtl; }
          .sheet { padding: 8px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 12px; }
          .meta { font-size: 13px; line-height: 1.9; }
          .logo-box { text-align: left; }
          .logo { max-height: 60px; max-width: 150px; object-fit: contain; margin-bottom: 6px; }
          .title { text-align: center; font-size: 24px; font-weight: 700; margin: 6px 0 14px; }
          table { width: 100%; border-collapse: collapse; font-size: 14px; }
          th, td { border: 1.5px solid #1e293b; padding: 8px 10px; }
          th { background: #f1f5f9; text-align: center; font-weight: 700; }
          .total-row td { background: #f8fafc; font-weight: 700; font-size: 15px; }
          .notes { margin-top: 12px; font-size: 12px; color: #334155; }
          .sub-totals { margin-top: 10px; font-size: 13px; display: flex; gap: 20px; justify-content: flex-end; }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="header">
            <div class="meta">
              <div><strong>${partyLabel}:</strong> ${escapeHtml(invoice.partyName || '—')}</div>
              <div><strong>التاريخ:</strong> ${escapeHtml(invoice.invoiceDate)}</div>
              <div><strong>العنوان:</strong> ${escapeHtml(invoice.partyAddress || '—')}</div>
              ${invoice.partyPhone ? `<div><strong>التليفون:</strong> ${escapeHtml(invoice.partyPhone)}</div>` : ''}
            </div>
            <div class="logo-box">
              <img class="logo" src="${escapeHtml(logoSrc)}" alt="شعار الشركة" onerror="this.style.display='none'" />
              <div style="font-size:12px; color:#475569;"><strong>رقم الفاتورة:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
            </div>
          </div>

          <div class="title">${escapeHtml(title)}</div>

          <table>
            <thead>
              <tr>
                <th style="width:45px;">م</th>
                <th>الصنف</th>
                <th style="width:110px;">الكمية</th>
                <th style="width:95px;">السعر</th>
                <th style="width:120px;">القيمة</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              <tr class="total-row">
                <td colspan="4" style="text-align:right; padding-right:16px;">الاجمالي</td>
                <td style="text-align:center;">${invoice.grandTotal.toLocaleString('en-US')}</td>
              </tr>
            </tbody>
          </table>

          ${invoice.notes ? `<div class="notes"><strong>البيان / ملاحظات:</strong> ${escapeHtml(invoice.notes)}</div>` : ''}

          <div class="sub-totals">
            <span>الدفعة / المحصّل: <strong>${invoice.paidTotal.toLocaleString('en-US')}</strong></span>
            <span>المتبقي: <strong>${remaining.toLocaleString('en-US')}</strong></span>
          </div>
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
  const logoSrc = invoice.logoUrl || DEFAULT_LOGO_PATH;

  return (
    <Modal title={`طباعة الفاتورة ${invoice.invoiceNumber}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-900">
          <div className="flex items-start justify-between gap-4 pb-3 text-xs">
            <div className="space-y-1 text-slate-700">
              <p>
                <strong>{invoice.direction === 'sale' ? 'اسم العميل' : 'اسم المورد'}:</strong>{' '}
                {invoice.partyName || '—'}
              </p>
              <p>
                <strong>التاريخ:</strong> {invoice.invoiceDate}
              </p>
              <p>
                <strong>العنوان:</strong> {invoice.partyAddress || '—'}
              </p>
              {invoice.partyPhone && (
                <p>
                  <strong>التليفون:</strong> {invoice.partyPhone}
                </p>
              )}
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
              <p>
                <strong>رقم الفاتورة:</strong> {invoice.invoiceNumber}
              </p>
            </div>
          </div>

          <h2 className="mb-3 text-center text-lg font-bold text-slate-900">
            {invoice.direction === 'sale' ? 'فاتورة' : 'فاتورة مشتريات'}
          </h2>

          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="w-10 border border-slate-800 p-2 text-center">م</th>
                <th className="border border-slate-800 p-2 text-right">الصنف</th>
                <th className="w-28 border border-slate-800 p-2 text-center">الكمية</th>
                <th className="w-24 border border-slate-800 p-2 text-center">السعر</th>
                <th className="w-28 border border-slate-800 p-2 text-center">القيمة</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-800 p-2 text-center">{idx + 1}</td>
                  <td className="border border-slate-800 p-2">{item.productName}</td>
                  <td className="border border-slate-800 p-2 text-center">
                    {item.quantity.toLocaleString('en-US')}
                    {item.unitName ? ` ${item.unitName}` : ''}
                  </td>
                  <td className="border border-slate-800 p-2 text-center">
                    {item.unitPrice.toLocaleString('en-US')}
                  </td>
                  <td className="border border-slate-800 p-2 text-center font-semibold">
                    {(item.quantity * item.unitPrice).toLocaleString('en-US')}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={4} className="border border-slate-800 p-2 text-right">
                  الاجمالي
                </td>
                <td className="border border-slate-800 p-2 text-center">
                  {invoice.grandTotal.toLocaleString('en-US')}
                </td>
              </tr>
            </tbody>
          </table>

          {invoice.notes && (
            <p className="mt-3 text-xs text-slate-700">
              <strong>البيان / ملاحظات:</strong> {invoice.notes}
            </p>
          )}

          <div className="mt-3 flex justify-end gap-4 text-xs text-slate-700">
            <span>
              الدفعة / المحصّل: <strong>{invoice.paidTotal.toLocaleString('en-US')}</strong>
            </span>
            <span>
              المتبقي: <strong>{remaining.toLocaleString('en-US')}</strong>
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            إغلاق
          </Button>
          <Button onClick={() => printInvoiceDocument(invoice)}>طباعة الفاتورة</Button>
        </div>
      </div>
    </Modal>
  );
}
