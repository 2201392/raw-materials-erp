import { useEffect, useState } from 'react';
import { customersService } from '../../services/customers.service';
import { warehousesService } from '../../services/warehouses.service';
import {
  inventoryService,
  type ProductOption,
  type UnifiedInvoiceRow,
  type WarehouseStockRow,
} from '../../services/inventory.service';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import {
  PrintableInvoiceModal,
  printInvoiceDocument,
  type PrintableInvoiceData,
} from '../../components/PrintableInvoiceModal';
import type { Customer, Warehouse } from '../../types/core';

type CustomerWithContact = Customer & {
  address?: string;
  phone?: string;
};

type InvoiceUnit = 'كرتونة' | 'شيكارة' | 'كيلو' | 'طن';

interface DraftLine {
  productId: string;
  productName: string;
  unit: InvoiceUnit;
  conversionFactorToBase: number;
  qty: number;
  unitCost: number;
  unitPrice: number;
}

interface StoredInvoiceItemUnit {
  unitName: string;
  quantity: number;
  unitPrice: number;
}

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

function resolveUnitFactor(unit: InvoiceUnit, product?: ProductOption): number {
  if (unit === 'طن') return 1;
  if (unit === 'كيلو') return 0.001;
  if (
    product?.packsPerBaseUnit &&
    product.packsPerBaseUnit > 0 &&
    (!product.packUnitName || product.packUnitName === unit)
  ) {
    return 1 / product.packsPerBaseUnit;
  }
  return 1;
}

function loadInvoiceUnitsMap(): Record<string, StoredInvoiceItemUnit[]> {
  try {
    const raw = window.localStorage.getItem('erp_invoice_units_v1');
    return raw ? (JSON.parse(raw) as Record<string, StoredInvoiceItemUnit[]>) : {};
  } catch {
    return {};
  }
}

function saveInvoiceUnitsMap(invoiceNumber: string, items: DraftLine[]) {
  try {
    const current = loadInvoiceUnitsMap();
    current[invoiceNumber] = items.map((l) => ({
      unitName: l.unit,
      quantity: l.qty,
      unitPrice: l.unitPrice,
    }));
    window.localStorage.setItem('erp_invoice_units_v1', JSON.stringify(current));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

export function SalesInvoicesPage() {
  const [invoices, setInvoices] = useState<UnifiedInvoiceRow[]>([]);
  const [customers, setCustomers] = useState<CustomerWithContact[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'sale' | 'purchase'>('all');
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [selected, setSelected] = useState<UnifiedInvoiceRow | null>(null);
  const [printingInvoice, setPrintingInvoice] = useState<PrintableInvoiceData | null>(null);
  const [creating, setCreating] = useState(false);

  const [returningInv, setReturningInv] = useState<UnifiedInvoiceRow | null>(null);
  const [returnItemIdx, setReturnItemIdx] = useState(0);
  const [returnQty, setReturnQty] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [returnErr, setReturnErr] = useState('');
  const [savingReturn, setSavingReturn] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [whStock, setWhStock] = useState<WarehouseStockRow[]>([]);
  const [lineProductId, setLineProductId] = useState('');
  const [lineUnit, setLineUnit] = useState<InvoiceUnit>('كرتونة');
  const [lineQty, setLineQty] = useState('');
  const [linePrice, setLinePrice] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [paidAmount, setPaidAmount] = useState('0');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [modalErr, setModalErr] = useState('');

  function toPrintableInvoice(inv: UnifiedInvoiceRow, notes?: string): PrintableInvoiceData {
    const matchedCustomer = customers.find((c) => c.name === inv.partyName);
    const storedMap = loadInvoiceUnitsMap();
    const storedItems = storedMap[inv.invoiceNumber] ?? [];

    return {
      invoiceNumber: inv.invoiceNumber,
      direction: inv.direction,
      invoiceDate: inv.invoiceDate,
      partyName: inv.partyName,
      partyAddress: matchedCustomer?.address,
      partyPhone: matchedCustomer?.phone,
      notes,
      isDirect: inv.isDirect,
      grandTotal: inv.grandTotal,
      paidTotal: inv.paidTotal,
      items: inv.items.map((it, idx) => {
        const raw = it as unknown as Record<string, unknown>;
        const draftMatch = lines.find((l) => l.productName === it.productName);
        const storedMatch =
          storedItems.find(
            (s) => s.quantity === it.quantity && s.unitPrice === it.unitPrice
          ) ?? storedItems[idx];

        return {
          productName: it.productName,
          warehouseName: it.warehouseName,
          unitName:
            (typeof raw.unitName === 'string' && raw.unitName) ||
            (typeof raw.unit === 'string' && raw.unit) ||
            draftMatch?.unit ||
            storedMatch?.unitName,
          quantity: storedMatch?.quantity ?? it.quantity,
          unitPrice: it.unitPrice,
        };
      }),
    };
  }

  async function refresh() {
    try {
      setErrorMsg('');
      const [invList, custList, whList, prodList] = await Promise.all([
        inventoryService.listAllInvoices(),
        customersService.list(),
        warehousesService.list(),
        inventoryService.listProducts().catch(() => []),
      ]);
      setInvoices(invList);
      setCustomers(custList as CustomerWithContact[]);
      setProducts(prodList);
      setWarehouses(
        whList.map((w) => {
          const raw = w as unknown as Record<string, unknown>;
          return { ...w, isActive: Boolean(raw.isActive ?? raw.is_active ?? true) };
        })
      );
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل الفواتير'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleSelectWarehouse(newWhId: string) {
    setWarehouseId(newWhId);
    setLines([]);
    setLineQty('');
    setLinePrice('');
    setModalErr('');
    if (!newWhId) {
      setWhStock([]);
      setLineProductId('');
      return;
    }
    try {
      const stock = await inventoryService.warehouseStock(newWhId);
      setWhStock(stock);
      setLineProductId(stock[0]?.productId ?? '');
      setLinePrice(stock[0] ? String(stock[0].averageCost) : '');
    } catch (err) {
      setModalErr(getErrMsg(err, 'تعذر تحميل أصناف المخزن'));
    }
  }

  async function openCreate() {
    setModalErr('');
    const firstCust = customers.find((c) => c.status === 'active')?.id ?? '';
    const firstWh = warehouses.find((w) => w.isActive)?.id ?? '';
    setCustomerId(firstCust);
    setLineUnit('كرتونة');
    setPaidAmount('0');
    setInvoiceNotes('');
    setCreating(true);
    await handleSelectWarehouse(firstWh);
  }

  function openReturnModal(inv: UnifiedInvoiceRow) {
    setReturnErr('');
    setReturningInv(inv);
    setReturnItemIdx(0);
    setReturnQty(String(inv.items[0]?.quantity ?? ''));
    setReturnReason('');
  }

  async function submitReturn() {
    if (!returningInv) return;
    const item = returningInv.items[returnItemIdx];
    if (!item) return;

    const qty = Number(returnQty);
    if (!Number.isFinite(qty) || qty <= 0 || qty > item.quantity) {
      setReturnErr(`أدخلي كمية مرتجع صحيحة لا تتجاوز ${item.quantity}`);
      return;
    }

    const matchedWh =
      warehouses.find((w) => w.name === item.warehouseName) ??
      warehouses.find((w) => w.isActive);
    const matchedProd = products.find((p) => p.name === item.productName);
    if (!matchedWh || !matchedProd) {
      setReturnErr('تعذر تحديد المخزن أو الصنف المرتبط بالمرتجع');
      return;
    }

    try {
      setSavingReturn(true);
      setReturnErr('');
      await inventoryService.postInvoiceReturn({
        invoiceId: returningInv.id,
        direction: returningInv.direction,
        warehouseId: matchedWh.id,
        productId: matchedProd.id,
        qtyBase: qty,
        unitPrice: item.unitPrice,
        reason: returnReason || undefined,
      });
      setReturningInv(null);
      await refresh();
    } catch (err) {
      setReturnErr(getErrMsg(err, 'تعذر تسجيل المرتجع'));
    } finally {
      setSavingReturn(false);
    }
  }

  const chosenStock = whStock.find((s) => s.productId === lineProductId);
  const chosenProduct = products.find((p) => p.id === lineProductId);
  const activeFactor = resolveUnitFactor(lineUnit, chosenProduct);
  const alreadyAddedBaseQty = lines
    .filter((l) => l.productId === lineProductId)
    .reduce((sum, l) => sum + l.qty * l.conversionFactorToBase, 0);
  const remainingBaseAvailable = Math.max((chosenStock?.quantity ?? 0) - alreadyAddedBaseQty, 0);
  const numericLineQty = Number(lineQty) || 0;
  const numericLinePrice = Number(linePrice) || 0;
  const requestedBaseQty = numericLineQty * activeFactor;
  const exceedsStock = Boolean(chosenStock) && requestedBaseQty > remainingBaseAvailable;
  const lineTotalCost = requestedBaseQty * (chosenStock?.averageCost ?? 0);
  const lineTotalSell = numericLineQty * numericLinePrice;

  function addLine() {
    setModalErr('');
    if (!chosenStock) {
      setModalErr('اختاري صنفاً متوفراً في المخزن');
      return;
    }
    if (!Number.isFinite(numericLineQty) || numericLineQty <= 0) {
      setModalErr('اكتبي عدداً أو كمية أكبر من صفر');
      return;
    }
    if (requestedBaseQty > remainingBaseAvailable) {
      setModalErr(
        `الكمية غير متوفرة في المخزن (المتاح: ${remainingBaseAvailable} ${chosenStock.unit})`
      );
      return;
    }
    if (!Number.isFinite(numericLinePrice) || numericLinePrice < 0) {
      setModalErr('اكتبي سعر وحدة صحيح');
      return;
    }

    setLines((prev) => {
      const idx = prev.findIndex(
        (l) => l.productId === chosenStock.productId && l.unit === lineUnit
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          qty: copy[idx].qty + numericLineQty,
          unitPrice: numericLinePrice,
        };
        return copy;
      }
      return [
        ...prev,
        {
          productId: chosenStock.productId,
          productName: chosenStock.productName,
          unit: lineUnit,
          conversionFactorToBase: activeFactor,
          qty: numericLineQty,
          unitCost: chosenStock.averageCost,
          unitPrice: numericLinePrice,
        },
      ];
    });
    setLineQty('');
  }

  function removeLine(productId: string, unit: InvoiceUnit) {
    setLines((prev) => prev.filter((l) => !(l.productId === productId && l.unit === unit)));
  }

  async function submitCreate() {
    setModalErr('');
    if (!customerId || !warehouseId) {
      setModalErr('اختاري العميل والمخزن الأول');
      return;
    }
    if (lines.length === 0) {
      setModalErr('أضيفي صنفاً واحداً على الأقل لجدول الفاتورة');
      return;
    }
    const parsedPaid = Number(paidAmount);
    if (!Number.isFinite(parsedPaid) || parsedPaid < 0) {
      setModalErr('اكتبي دفعة العميل بشكل صحيح أو 0');
      return;
    }
    try {
      const payload = {
        customerId,
        warehouseId,
        items: lines.map((l) => ({
          product_id: l.productId,
          qty: l.qty,
          unit_price: l.unitPrice,
          conversion_factor_to_base: l.conversionFactorToBase,
        })),
        paidAmount: parsedPaid,
      };

      const latestBeforeCreate = await inventoryService.listAllInvoices().catch(() => invoices);
      const knownIds = new Set(latestBeforeCreate.map((i) => `${i.direction}-${i.id}`));

      await inventoryService.createSalesInvoiceMulti(payload);
      await refresh();

      const updatedInvoices = await inventoryService.listAllInvoices().catch(() => []);
      const newlyCreated = updatedInvoices.find(
        (i) => i.direction === 'sale' && !knownIds.has(`${i.direction}-${i.id}`)
      );
      if (newlyCreated?.invoiceNumber) {
        saveInvoiceUnitsMap(newlyCreated.invoiceNumber, lines);
      }

      setCreating(false);
    } catch (err) {
      setModalErr(getErrMsg(err, 'تعذر اعتماد الفاتورة'));
    }
  }

  const duplicateCountByNumber = invoices.reduce<Record<string, number>>((acc, inv) => {
    acc[inv.invoiceNumber] = (acc[inv.invoiceNumber] ?? 0) + 1;
    return acc;
  }, {});

  async function handleDeleteInvoice(inv: UnifiedInvoiceRow) {
    const isDup = (duplicateCountByNumber[inv.invoiceNumber] ?? 0) > 1;
    const msg = isDup
      ? `الفاتورة ${inv.invoiceNumber} مكررة. هل أنتِ متأكدة من حذف هذه النسخة وإرجاع محتوياتها للمخزن؟`
      : `هل أنتِ متأكدة من حذف الفاتورة ${inv.invoiceNumber} وإرجاع محتوياتها للمخزن؟`;

    if (!window.confirm(msg)) return;

    const key = `${inv.direction}-${inv.id}`;
    try {
      setDeletingId(key);
      setErrorMsg('');
      await inventoryService.deleteInvoice({ id: inv.id, direction: inv.direction });
      if (selected?.id === inv.id && selected?.direction === inv.direction) {
        setSelected(null);
      }
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حذف الفاتورة وإرجاع المخزون'));
    } finally {
      setDeletingId(null);
    }
  }

  if (selected) {
    const printableSelected = toPrintableInvoice(selected, invoiceNotes || undefined);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>
              ← رجوع للفواتير
            </Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.invoiceNumber}</h1>
            <p className="text-xs text-slate-400">
              {selected.direction === 'sale' ? 'العميل' : 'المورد'}: {selected.partyName} ·
              التاريخ: {selected.invoiceDate}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setPrintingInvoice(printableSelected)}>
              معاينة الطباعة
            </Button>
            <Button onClick={() => printInvoiceDocument(printableSelected)}>
              طباعة الفاتورة
            </Button>
            <Button variant="secondary" onClick={() => openReturnModal(selected)}>
              {selected.direction === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'}
            </Button>
            <button
              type="button"
              disabled={deletingId === `${selected.direction}-${selected.id}`}
              onClick={() => handleDeleteInvoice(selected)}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              {deletingId === `${selected.direction}-${selected.id}`
                ? 'جارِ الحذف...'
                : 'حذف وإرجاع للمخزن'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي الفاتورة</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {selected.grandTotal.toLocaleString('ar-EG')} ج.م
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">المدفوع</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {selected.paidTotal.toLocaleString('ar-EG')} ج.م
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">المتبقي</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {Math.max(0, selected.grandTotal - selected.paidTotal).toLocaleString('ar-EG')} ج.م
            </p>
          </Card>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">الصنف</th>
                <th className="p-3">المخزن</th>
                <th className="p-3">العدد / الكمية</th>
                <th className="p-3">سعر الوحدة</th>
                <th className="p-3">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {selected.items.map((it, idx) => (
                <tr key={idx} className="border-t border-slate-100">
                  <td className="p-3">{it.productName}</td>
                  <td className="p-3">
                    {selected.isDirect ? 'تسليم مباشر (دون مخزن)' : it.warehouseName || '—'}
                  </td>
                  <td className="p-3">{it.quantity.toLocaleString('ar-EG')}</td>
                  <td className="p-3">{it.unitPrice.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">
                    {(it.quantity * it.unitPrice).toLocaleString('ar-EG')} ج.م
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <PrintableInvoiceModal
          invoice={printingInvoice}
          onClose={() => setPrintingInvoice(null)}
        />
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = invoices.filter((inv) => {
    if (filterType !== 'all' && inv.direction !== filterType) return false;
    return (
      inv.invoiceNumber.toLowerCase().includes(q) || inv.partyName.toLowerCase().includes(q)
    );
  });

  const draftCostTotal = lines.reduce(
    (s, l) => s + l.qty * l.conversionFactorToBase * l.unitCost,
    0
  );
  const draftSellTotal = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-navy-800">الفواتير (العملاء والموردون)</h1>
        <Button onClick={openCreate}>+ فاتورة بيع للعميل</Button>
      </div>

      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="بحث برقم الفاتورة أو اسم العميل / المورد"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Button
          variant={filterType === 'all' ? 'primary' : 'secondary'}
          onClick={() => setFilterType('all')}
        >
          الكل ({invoices.length})
        </Button>
        <Button
          variant={filterType === 'sale' ? 'primary' : 'secondary'}
          onClick={() => setFilterType('sale')}
        >
          فواتير العملاء
        </Button>
        <Button
          variant={filterType === 'purchase' ? 'primary' : 'secondary'}
          onClick={() => setFilterType('purchase')}
        >
          فواتير الموردين
        </Button>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">رقم الفاتورة</th>
              <th className="p-3">النوع</th>
              <th className="p-3">العميل / المورد</th>
              <th className="p-3">التاريخ</th>
              <th className="p-3">الإجمالي</th>
              <th className="p-3">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => {
              const rowKey = `${inv.direction}-${inv.id}`;
              const isDup = (duplicateCountByNumber[inv.invoiceNumber] ?? 0) > 1;
              return (
                <tr
                  key={rowKey}
                  onDoubleClick={() => setSelected(inv)}
                  className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="p-3 font-medium text-navy-800">
                    <button
                      type="button"
                      onClick={() => setSelected(inv)}
                      className="hover:underline"
                    >
                      {inv.invoiceNumber}
                    </button>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={inv.direction === 'sale' ? 'success' : 'warning'}>
                        {inv.direction === 'sale'
                          ? inv.isDirect
                            ? 'بيع مباشر'
                            : 'فاتورة عميل'
                          : inv.isDirect
                            ? 'توريد مباشر'
                            : 'فاتورة مورد'}
                      </Badge>
                      {isDup && <Badge tone="warning">مكررة</Badge>}
                    </div>
                  </td>
                  <td className="p-3">{inv.partyName}</td>
                  <td className="p-3">{inv.invoiceDate}</td>
                  <td className="p-3">{inv.grandTotal.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => printInvoiceDocument(toPrintableInvoice(inv))}
                      >
                        طباعة
                      </Button>
                      <Button variant="secondary" onClick={() => openReturnModal(inv)}>
                        {inv.direction === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء'}
                      </Button>
                      <button
                        type="button"
                        disabled={deletingId === rowKey}
                        onClick={() => handleDeleteInvoice(inv)}
                        className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === rowKey ? 'جارِ الحذف...' : 'حذف'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-slate-400">
                  لا توجد فواتير مطابقة
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {creating && (
        <Modal title="إصدار فاتورة بيع متعددة الأصناف" onClose={() => setCreating(false)}>
          <div className="space-y-3 text-sm">
            {modalErr && (
              <p className="rounded bg-red-50 p-2 text-xs text-red-700">{modalErr}</p>
            )}

            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">اختاري العميل</option>
              {customers
                .filter((c) => c.status === 'active')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
            </select>

            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={warehouseId}
              onChange={(e) => handleSelectWarehouse(e.target.value)}
            >
              <option value="">اختاري المخزن الصارف</option>
              {warehouses
                .filter((w) => w.isActive)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} — {w.name}
                  </option>
                ))}
            </select>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold text-navy-800">إضافة صنف من المخزن المختار</p>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                value={lineProductId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setLineProductId(pid);
                  const found = whStock.find((s) => s.productId === pid);
                  setLinePrice(found ? String(found.averageCost) : '');
                  setModalErr('');
                }}
              >
                <option value="">
                  {whStock.length === 0
                    ? 'المخزن فارغ — لا توجد أصناف متاحة'
                    : 'اختاري الصنف'}
                </option>
                {whStock.map((s) => (
                  <option key={s.productId} value={s.productId}>
                    {s.productName} — المتاح: {s.quantity} {s.unit}
                    {s.packQuantity && s.packUnitName ? ` (${s.packQuantity} ${s.packUnitName})` : ''}
                    {' '}(التكلفة: {s.averageCost} ج.م)
                  </option>
                ))}
              </select>

              {chosenStock && (
                <p className="text-xs text-slate-600">
                  المتاح في المخزن:{' '}
                  <strong>
                    {remainingBaseAvailable} {chosenStock.unit}
                  </strong>{' '}
                  · تكلفة الوحدة بالمخزن:{' '}
                  <strong>{chosenStock.averageCost.toLocaleString('ar-EG')} ج.م</strong>
                </p>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  aria-label="وحدة البيع"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={lineUnit}
                  onChange={(e) => setLineUnit(e.target.value as InvoiceUnit)}
                >
                  <option value="كرتونة">كرتونة</option>
                  <option value="شيكارة">شيكارة</option>
                  <option value="كيلو">كيلو</option>
                  <option value="طن">طن</option>
                </select>
                <Input
                  placeholder={`العدد / الكمية (${lineUnit})`}
                  value={lineQty}
                  onChange={(e) => setLineQty(e.target.value)}
                />
                <Input
                  placeholder={`سعر ال${lineUnit}`}
                  value={linePrice}
                  onChange={(e) => setLinePrice(e.target.value)}
                />
              </div>

              {exceedsStock && chosenStock && (
                <p className="rounded bg-red-100 p-2 text-xs font-semibold text-red-700">
                  الكمية غير متوفرة في المخزن (المتاح حالياً: {remainingBaseAvailable} {chosenStock.unit})
                </p>
              )}

              {chosenStock && numericLineQty > 0 && !exceedsStock && (
                <div className="flex flex-wrap justify-between rounded bg-white p-2 text-xs text-slate-700">
                  <span>
                    تكلفة المخزن: <strong>{lineTotalCost.toLocaleString('ar-EG')} ج.م</strong>
                  </span>
                  <span>
                    قيمة البيع: <strong>{lineTotalSell.toLocaleString('ar-EG')} ج.م</strong>
                  </span>
                </div>
              )}

              <Button
                variant="secondary"
                onClick={addLine}
                disabled={exceedsStock || !chosenStock}
              >
                + إضافة الصنف للفاتورة
              </Button>
            </div>

            {lines.length > 0 && (
              <div className="overflow-x-auto rounded border border-slate-200">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="p-2">الصنف</th>
                      <th className="p-2">الكمية</th>
                      <th className="p-2">التكلفة</th>
                      <th className="p-2">البيع</th>
                      <th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l) => (
                      <tr key={`${l.productId}-${l.unit}`} className="border-t border-slate-100">
                        <td className="p-2">{l.productName}</td>
                        <td className="p-2">
                          {l.qty} {l.unit}
                        </td>
                        <td className="p-2">
                          {(l.qty * l.conversionFactorToBase * l.unitCost).toLocaleString('ar-EG')}
                        </td>
                        <td className="p-2 font-semibold">
                          {(l.qty * l.unitPrice).toLocaleString('ar-EG')}
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => removeLine(l.productId, l.unit)}
                            className="text-red-600"
                          >
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex flex-wrap justify-between bg-slate-50 p-2 text-xs font-bold text-navy-800">
                  <span>إجمالي التكلفة: {draftCostTotal.toLocaleString('ar-EG')} ج.م</span>
                  <span>إجمالي الفاتورة: {draftSellTotal.toLocaleString('ar-EG')} ج.م</span>
                </div>
              </div>
            )}

            <Input
              placeholder="الدفعة المستلمة من العميل (0 إذا آجل)"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
            />
            <Input
              placeholder="البيان / ملاحظات الفاتورة (اختياري)"
              value={invoiceNotes}
              onChange={(e) => setInvoiceNotes(e.target.value)}
            />
            <Button onClick={submitCreate} disabled={lines.length === 0}>
              اعتماد الفاتورة ({lines.length} أصناف)
            </Button>
          </div>
        </Modal>
      )}

      {returningInv && (
        <Modal
          title={returningInv.direction === 'sale' ? 'تسجيل مرتجع بيع' : 'تسجيل مرتجع شراء'}
          onClose={() => setReturningInv(null)}
        >
          <div className="space-y-3 text-sm">
            {returnErr && (
              <p className="rounded bg-red-50 p-2 text-xs text-red-700">{returnErr}</p>
            )}

            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={returnItemIdx}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setReturnItemIdx(idx);
                setReturnQty(String(returningInv.items[idx]?.quantity ?? ''));
              }}
            >
              {returningInv.items.map((it, i) => (
                <option key={i} value={i}>
                  {it.productName} — المتاح في الفاتورة: {it.quantity}
                </option>
              ))}
            </select>

            <Input
              placeholder="كمية المرتجع (بالوحدة الأساسية)"
              value={returnQty}
              onChange={(e) => setReturnQty(e.target.value)}
            />

            <Input
              placeholder="سبب المرتجع (اختياري)"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
            />

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReturningInv(null)}>
                إلغاء
              </Button>
              <Button onClick={submitReturn} disabled={savingReturn}>
                {savingReturn ? 'جارِ الحفظ...' : 'تأكيد المرتجع'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <PrintableInvoiceModal
        invoice={printingInvoice}
        onClose={() => setPrintingInvoice(null)}
      />
    </div>
  );
}
