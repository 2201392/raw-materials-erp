import { useEffect, useState } from 'react';
import { customersService } from '../../services/customers.service';
import { warehousesService } from '../../services/warehouses.service';
import {
  inventoryService,
  type ProductOption,
  type SalesInvoiceFullRow,
} from '../../services/inventory.service';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import type { Customer, Warehouse } from '../../types/core';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

export function SalesInvoicesPage() {
  const [invoices, setInvoices] = useState<SalesInvoiceFullRow[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [selected, setSelected] = useState<SalesInvoiceFullRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    warehouseId: '',
    productId: '',
    qty: '',
    unitPrice: '',
    paidAmount: '0',
  });

  async function refresh() {
    try {
      setErrorMsg('');
      const [invList, custList, whList, prodList] = await Promise.all([
        inventoryService.listSalesInvoices(),
        customersService.list(),
        warehousesService.list(),
        inventoryService.listProducts(),
      ]);
      setInvoices(invList);
      setCustomers(custList);
      setWarehouses(
        whList.map((w) => {
          const raw = w as unknown as Record<string, unknown>;
          return { ...w, isActive: Boolean(raw.isActive ?? raw.is_active ?? true) };
        })
      );
      setProducts(prodList);
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل الفواتير'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setErrorMsg('');
    setForm({
      customerId: customers.find((c) => c.status === 'active')?.id ?? '',
      warehouseId: warehouses.find((w) => w.isActive)?.id ?? '',
      productId: products[0]?.id ?? '',
      qty: '',
      unitPrice: '',
      paidAmount: '0',
    });
    setCreating(true);
  }

  async function submitCreate() {
    const qty = Number(form.qty);
    const unitPrice = Number(form.unitPrice);
    const paidAmount = Number(form.paidAmount) || 0;
    if (!form.customerId || !form.warehouseId || !form.productId || !Number.isFinite(qty) || qty <= 0 || unitPrice < 0) {
      setErrorMsg('كمّلي العميل والمخزن والخامة والكمية والسعر');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.createSalesInvoice({
        customerId: form.customerId,
        warehouseId: form.warehouseId,
        productId: form.productId,
        qty,
        unitPrice,
        paidAmount,
      });
      setCreating(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر إصدار الفاتورة (تأكدي من توفر الكمية في المخزن)'));
    }
  }

  if (selected) {
    return (
      <div className="space-y-4">
        <div>
          <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للفواتير</Button>
          <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.invoiceNumber}</h1>
          <p className="text-xs text-slate-400">
            العميل: {selected.customerName} · التاريخ: {selected.invoiceDate}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي الفاتورة</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{selected.grandTotal.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">المدفوع</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{selected.paidTotal.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">المتبقي</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {(selected.grandTotal - selected.paidTotal).toLocaleString('ar-EG')} ج.م
            </p>
          </Card>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">الصنف</th>
                <th className="p-3">المخزن</th>
                <th className="p-3">الكمية</th>
                <th className="p-3">سعر الوحدة</th>
                <th className="p-3">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {selected.items.map((it, idx) => (
                <tr key={idx} className="border-t border-slate-100">
                  <td className="p-3">{it.productName}</td>
                  <td className="p-3">{selected.isDirect ? 'تسليم مباشر من مورد' : it.warehouseName}</td>
                  <td className="p-3">{it.quantity.toLocaleString('ar-EG')}</td>
                  <td className="p-3">{it.unitPrice.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">{(it.quantity * it.unitPrice).toLocaleString('ar-EG')} ج.م</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = invoices.filter(
    (inv) =>
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q)
  );

  const totalSales = filtered.reduce((s, inv) => s + inv.grandTotal, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-navy-800">فواتير البيع</h1>
          <p className="text-xs text-slate-400">
            عدد الفواتير: {filtered.length} · الإجمالي: {totalSales.toLocaleString('ar-EG')} ج.م
          </p>
        </div>
        <Button onClick={openCreate}>+ فاتورة بيع جديدة</Button>
      </div>

      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <Input
        placeholder="بحث برقم الفاتورة أو اسم العميل"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">رقم الفاتورة</th>
              <th className="p-3">العميل</th>
              <th className="p-3">التاريخ</th>
              <th className="p-3">النوع</th>
              <th className="p-3">الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => (
              <tr
                key={inv.id}
                onDoubleClick={() => setSelected(inv)}
                className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
              >
                <td className="p-3 font-medium text-navy-800">
                  <button type="button" onClick={() => setSelected(inv)} className="hover:underline">
                    {inv.invoiceNumber}
                  </button>
                </td>
                <td className="p-3">{inv.customerName}</td>
                <td className="p-3">{inv.invoiceDate}</td>
                <td className="p-3">
                  <Badge tone={inv.isDirect ? 'warning' : 'success'}>
                    {inv.isDirect ? 'مباشر من مورد' : 'صرف من مخزن'}
                  </Badge>
                </td>
                <td className="p-3">{inv.grandTotal.toLocaleString('ar-EG')} ج.م</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-slate-400">لا توجد فواتير مسجلة</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {creating && (
        <Modal title="إصدار فاتورة بيع من المخزن" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            >
              <option value="">اختاري العميل</option>
              {customers.filter((c) => c.status === 'active').map((c) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.warehouseId}
              onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
            >
              <option value="">اختاري المخزن الصارف</option>
              {warehouses.filter((w) => w.isActive).map((w) => (
                <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
              ))}
            </select>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
            >
              <option value="">اختاري الخامة</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.code} — {p.name} ({p.unitName})</option>
              ))}
            </select>
            <Input placeholder="الكمية" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
            <Input placeholder="سعر البيع للوحدة" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
            <Input placeholder="المدفوع نقداً (اختياري)" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} />
            <Button onClick={submitCreate}>اعتماد الفاتورة</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}