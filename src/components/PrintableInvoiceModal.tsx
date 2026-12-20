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
    quantity: number;
    unitPrice: number;
  }[];
}

interface Props {
  invoice: PrintableInvoiceData | null;
  onClose: () => void;
}

export function PrintableInvoiceModal({ invoice, onClose }: Props) {
  if (!invoice) return null;

  const remaining = Math.max(0, invoice.grandTotal - invoice.paidTotal);

  return (
    <Modal title={`طباعة الفاتورة ${invoice.invoiceNumber}`} onClose={onClose}>
      <div className="space-y-4">
        <div
          id="printable-invoice"
          className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-900"
        >
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {invoice.direction === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات'}
              </h2>
              <p className="text-xs text-slate-500">
                رقم الفاتورة: {invoice.invoiceNumber}
                {invoice.isDirect ? ' · تسليم مباشر' : ''}
              </p>
            </div>
            <div className="text-left text-xs text-slate-600">
              <p>التاريخ: {invoice.invoiceDate}</p>
              <p>
                {invoice.direction === 'sale' ? 'العميل' : 'المورد'}: {invoice.partyName || '—'}
              </p>
            </div>
          </div>

          <table className="mt-4 w-full border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="p-2">الخامة / الصنف</th>
                <th className="p-2">المخزن</th>
                <th className="p-2">الكمية</th>
                <th className="p-2">سعر الوحدة</th>
                <th className="p-2">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-100">
                  <td className="p-2 font-medium">{item.productName}</td>
                  <td className="p-2">{item.warehouseName || '—'}</td>
                  <td className="p-2">{item.quantity.toLocaleString('ar-EG')}</td>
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
            <p>
              الإجمالي الكلي: <strong>{invoice.grandTotal.toLocaleString('ar-EG')} ج.م</strong>
            </p>
            <p>
              المدفوع / المحصّل: <strong>{invoice.paidTotal.toLocaleString('ar-EG')} ج.م</strong>
            </p>
            <p>
              المتبقي: <strong>{remaining.toLocaleString('ar-EG')} ج.م</strong>
            </p>
          </div>
        </div>

        <div className="no-print flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            إغلاق
          </Button>
          <Button onClick={() => window.print()}>طباعة الفاتورة</Button>
        </div>
      </div>
    </Modal>
  );
}
