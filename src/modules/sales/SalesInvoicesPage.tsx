import { useEffect, useState } from 'react';
import { customersService } from '../../services/customers.service';
import { warehousesService } from '../../services/warehouses.service';
import {
  inventoryService,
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

type UnitLabel = 'unit' | 'carton' | 'bag' | 'kg' | 'ton';

const UNIT_LABELS: Record<UnitLabel, string> = {
  unit: 'وحدة المخزن',
  carton: 'كرتونة',
  bag: 'شيكارة',
  kg: 'كيلو',
  ton: 'طن',
};

interface DraftLine {
  productId: string;
  productName: string;
  unit: string; // وحدة المخزن الأساسية
  unitLabel: UnitLabel; // وحدة البيع المختارة
  factor: number; // كام وحدة مخزن في وحدة البيع (1 = نفس وحدة المخزن)
  qty: number; // الكمية بوحدة البيع
  unitCost: number; // تكلفة وحدة المخزن
  unitPrice: number; // سعر وحدة البيع
}

function lineKey(l: Pick<DraftLine, 'productId' | 'unitLabel' | 'factor'>) {
  return `${l.productId}|${l.unitLabel}|${l.factor}`;
}

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

function toPrintableInvoice(inv: UnifiedInvoiceRow, notes?: string): PrintableInvoiceData {
  return {
    invoiceNumber: inv.invoiceNumber,
    direction: inv.direction,
    invoiceDate: inv.invoiceDate,
    partyName: inv.partyName,
    notes,
    isDirect: inv.isDirect,
    grandTotal: inv.grandTotal,
    paidTotal: inv.paidTotal,
    items: inv.items,
  };
}

export function SalesInvoicesPage() {
  const [invoices, setInvoices] = useState<UnifiedInvoiceRow[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'sale' | 'purchase'>('all');
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [selected, setSelected] = useState<UnifiedInvoiceRow | null>(null);
  const [printingInvoice, setPrintingInvoice] = useState<PrintableInvoiceData | null>(null);
  const [creating, setCreating] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [whStock, setWhStock] = useState<WarehouseStockRow[]>([]);
  const [lineProductId, setLineProductId] = useState('');
  const [lineQty, setLineQty] = useState('');
  const [linePrice, setLinePrice] = useState('');
  const [lineUnitLabel, setLineUnitLabel] = useState<UnitLabel>('unit');
  const [unitFactor, setUnitFactor] = useState('1'); // كام وحدة مخزن في وحدة البيع
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [paidAmount, setPaidAmount] = useState('0');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [modalErr, setModalErr] = useState('');

  async function refresh() {
    try {
      setErrorMsg('');
      const [invList, custList, whList] = await Promise.all([
        inventoryService.listAllInvoices(),
        customersService.list(),
        warehousesService.list(),
      ]);
      setInvoices(invList);
      setCustomers(custList);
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

  function resetUnit() {
    setLineUnitLabel('unit');
    setUnitFactor('1');
  }

  async function handleSelectWarehouse(newWhId: string) {
    setWarehouseId(newWhId);
    setLines([]);
    setLineQty('');
    setLinePrice('');
    resetUnit();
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
    setPaidAmount('0');
    setInvoiceNotes('');
    setCreating(true);
    await handleSelectWarehouse(firstWh);
  }

  function handleUnitLabelChange(next: UnitLabel) {
    setLineUnitLabel(next);
    if (next === 'unit') setUnitFactor('1');
    setModalErr('');
  }

  const chosenStock = whStock.find((s) => s.productId === lineProductId);
  const numericFactor = lineUnitLabel === 'unit' ? 1 : Number(unitFactor) || 0;

  // المستهلك من المخزن بوحدة المخزن الأساسية
  const alreadyAddedBaseQty = lines
    .filter((l) => l.productId === lineProductId)
    .reduce((sum, l) => sum + l.qty * l.factor, 0);
  const remainingAvailable = Math.max((chosenStock?.quantity ?? 0) - alreadyAddedBaseQty, 0);

  const numericLineQty = Number(lineQty) || 0;
  const numericLinePrice = Number(linePrice) || 0;
  const lineBaseQty = numericLineQty * numericFactor;
  const exceedsStock = Boolean(chosenStock) && lineBaseQty > remainingAvailable;
  const lineTotalCost = lineBaseQty * (chosenStock?.averageCost ?? 0);
  const lineTotalSell = numericLineQty * numericLinePrice;

  function addLine() {
    setModalErr('');
    if (!chosenStock) {
      setModalErr('اختاري صنفاً متوفراً في المخزن');
      return;
    }
    if (!Number.isFinite(numericLineQty) || numericLineQty <= 0) {
      setModalErr('اكتبي العدد أو الوزن أكبر من صفر');
      return;
    }
    if (!Number.isFinite(numericFactor) || numericFactor <= 0) {
      setModalErr(`اكتبي كام ${chosenStock.unit} في ال${UNIT_LABELS[lineUnitLabel]} (أكبر من صفر)`);
      return;
    }
    if (lineBaseQty > remainingAvailable) {
      setModalErr(`الكمية غير متوفرة في المخزن (المتاح: ${remainingAvailable} ${chosenStock.unit})`);
      return;
    }
    if (!Number.isFinite(numericLinePrice) || numericLinePrice < 0) {
      setModalErr('اكتبي سعر بيع صحيح');
      return;
    }

    const newLine: DraftLine = {
      productId: chosenStock.productId,
      productName: chosenStock.productName,
      unit: chosenStock.unit,
      unitLabel: lineUnitLabel,
      factor: numericFactor,
      qty: numericLineQty,
      unitCost: chosenStock.averageCost,
      unitPrice: numericLinePrice,
    };

    setLines((prev) => {
      const idx = prev.findIndex((l) => lineKey(l) === lineKey(newLine));
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          qty: copy[idx].qty + numericLineQty,
          unitPrice: numericLinePrice,
        };
        return copy;
      }
      return [...prev, newLine];
    });
    setLineQty('');
  }

  function removeLine(key: string) {
    setLines((prev) => prev.filter((l) => lineKey(l) !== key));
  }

  const draftCostTotal = lines.reduce((s, l) => s + l.qty * l.factor * l.unitCost, 0);
  const draftSellTotal = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  const paidNumeric = Number(paidAmount) || 0;
  const remainingDraft = Math.max(draftSellTotal - paidNumeric, 0);
  const overpaid = paidNumeric > draftSellTotal;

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
    if (paidNumeric < 0) {
      setModalErr('الدفعة لا يمكن أن تكون سالبة');
      return;
    }
    if (overpaid) {
      setModalErr('الدفعة أكبر من إجمالي الفاتورة');
      return;
    }
    try {
      await inventoryService.createSalesInvoiceMulti({
        customerId,
        warehouseId,
        // الخصم من المخزن بوحدة المخزن الأساسية، والإجمالي ثابت:
        // (qty × factor) × (price ÷ factor) = qty × price
        items: lines.map((l) => ({
          product_id: l.productId,
          qty: Number((l.qty * l.factor).toFixed(6)),
          unit_price: Number((l.unitPrice / l.factor).toFixed(6)),
        })),
        paidAmount: paidNumeric,
      });
      setCreating(false);
      await refresh();
    } catch (err) {
      setModalErr(getErrMsg(err, 'تعذر اعتماد الفاتورة'));
    }
  }

  if (selected) {
    const printableSelected = toPrintableInvoice(selected, invoiceNotes || undefined);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للفواتير</Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.invoiceNumber}</h1>
            <p className="text-xs text-slate-400">
              {selected.direction === 'sale' ? 'العميل' : 'المورد'}: {selected.partyName} · التاريخ: {selected.invoiceDate}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setPrintingInvoice(printableSelected)}>
              معاينة الطباعة
            </Button>
            <Button onClick={() => printInvoiceDocument(printableSelected)}>
              طباعة الفاتورة
            </Button>
          </div>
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
                  <td className="p-3">{selected.isDirect ? 'تسليم مباشر (دون مخزن)' : it.warehouseName || '—'}</td>
                  <td className="p-3">{it.quantity.toLocaleString('ar-EG')}</td>
                  <td className="p-3">{it.unitPrice.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">{(it.quantity * it.unitPrice).toLocaleString('ar-EG')} ج.م</td>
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
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.partyName.toLowerCase().includes(q)
    );
  });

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
        <Button variant={filterType === 'all' ? 'primary' : 'secondary'} onClick={() => setFilterType('all')}>
          الكل ({invoices.length})
        </Button>
        <Button variant={filterType === 'sale' ? 'primary' : 'secondary'} onClick={() => setFilterType('sale')}>
          فواتير العملاء
        </Button>
        <Button variant={filterType === 'purchase' ? 'primary' : 'secondary'} onClick={() => setFilterType('purchase')}>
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
              <th className="p-3">طباعة</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => (
              <tr
                key={`${inv.direction}-${inv.id}`}
                onDoubleClick={() => setSelected(inv)}
                className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
              >
                <td className="p-3 font-medium text-navy-800">
                  <button type="button" onClick={() => setSelected(inv)} className="hover:underline">
                    {inv.invoiceNumber}
                  </button>
                </td>
                <td className="p-3">
                  <Badge tone={inv.direction === 'sale' ? 'success' : 'warning'}>
                    {inv.direction === 'sale'
                      ? inv.isDirect ? 'بيع مباشر' : 'فاتورة عميل'
                      : inv.isDirect ? 'توريد مباشر' : 'فاتورة مورد'}
                  </Badge>
                </td>
                <td className="p-3">{inv.partyName}</td>
                <td className="p-3">{inv.invoiceDate}</td>
                <td className="p-3">{inv.grandTotal.toLocaleString('ar-EG')} ج.م</td>
                <td className="p-3">
                  <Button
                    variant="secondary"
                    onClick={() => printInvoiceDocument(toPrintableInvoice(inv))}
                  >
                    طباعة
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-slate-400">لا توجد فواتير مطابقة</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {creating && (
        <Modal title="إصدار فاتورة بيع متعددة الأصناف" onClose={() => setCreating(false)}>
          <div className="space-y-3 text-sm">
            {modalErr && <p className="rounded bg-red-50 p-2 text-xs text-red-700">{modalErr}</p>}

            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">اختاري العميل</option>
              {customers.filter((c) => c.status === 'active').map((c) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>

            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={warehouseId}
              onChange={(e) => handleSelectWarehouse(e.target.value)}
            >
              <option value="">اختاري المخزن الصارف</option>
              {warehouses.filter((w) => w.isActive).map((w) => (
                <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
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
                  resetUnit();
                  setModalErr('');
                }}
              >
                <option value="">
                  {whStock.length === 0 ? 'المخزن فارغ — لا توجد أصناف متاحة' : 'اختاري الصنف'}
                </option>
                {whStock.map((s) => (
                  <option key={s.productId} value={s.productId}>
                    {s.productName} — المتاح: {s.quantity} {s.unit} (التكلفة: {s.averageCost} ج.م)
                  </option>
                ))}
              </select>

              {chosenStock && (
                <p className="text-xs text-slate-600">
                  المتاح في المخزن: <strong>{remainingAvailable} {chosenStock.unit}</strong> · تكلفة الوحدة بالمخزن: <strong>{chosenStock.averageCost.toLocaleString('ar-EG')} ج.م</strong>
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <select
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={lineUnitLabel}
                  onChange={(e) => handleUnitLabelChange(e.target.value as UnitLabel)}
                >
                  {(Object.keys(UNIT_LABELS) as UnitLabel[]).map((k) => (
                    <option key={k} value={k}>
                      {k === 'unit' && chosenStock ? chosenStock.unit : UNIT_LABELS[k]}
                    </option>
                  ))}
                </select>

                {lineUnitLabel !== 'unit' ? (
                  <Input
                    placeholder={`كام ${chosenStock?.unit ?? 'وحدة مخزن'} في ال${UNIT_LABELS[lineUnitLabel]}؟`}
                    value={unitFactor}
                    onChange={(e) => setUnitFactor(e.target.value)}
                  />
                ) : (
                  <div className="flex items-center rounded-lg border border-dashed border-slate-200 px-3 text-xs text-slate-400">
                    البيع بنفس وحدة المخزن
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="العدد أو الوزن (مثال: 20)"
                  value={lineQty}
                  onChange={(e) => setLineQty(e.target.value)}
                />
                <Input
                  placeholder={`سعر ال${lineUnitLabel === 'unit' ? 'وحدة' : UNIT_LABELS[lineUnitLabel]} المختارة (كرتونة / شيكارة / طن)`}
                  value={linePrice}
                  onChange={(e) => setLinePrice(e.target.value)}
                />
              </div>

              {chosenStock && numericLineQty > 0 && numericFactor > 0 && numericFactor !== 1 && (
                <p className="text-xs text-slate-600">
                  يعادل <strong>{lineBaseQty.toLocaleString('ar-EG')} {chosenStock.unit}</strong> من المخزن
                </p>
              )}

              {exceedsStock && chosenStock && (
                <p className="rounded bg-red-100 p-2 text-xs font-semibold text-red-700">
                  الكمية غير متوفرة في المخزن (المتاح حالياً: {remainingAvailable} {chosenStock.unit})
                </p>
              )}

              {chosenStock && numericLineQty > 0 && !exceedsStock && (
                <div className="flex flex-wrap justify-between rounded bg-white p-2 text-xs text-slate-700">
                  <span>تكلفة المخزن: <strong>{lineTotalCost.toLocaleString('ar-EG')} ج.م</strong></span>
                  <span>قيمة البيع: <strong>{lineTotalSell.toLocaleString('ar-EG')} ج.م</strong></span>
                </div>
              )}

              <Button variant="secondary" onClick={addLine} disabled={exceedsStock || !chosenStock}>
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
                      <th className="p-2">سعر الوحدة</th>
                      <th className="p-2">التكلفة</th>
                      <th className="p-2">البيع</th>
                      <th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l) => (
                      <tr key={lineKey(l)} className="border-t border-slate-100">
                        <td className="p-2">{l.productName}</td>
                        <td className="p-2">
                          {l.qty.toLocaleString('ar-EG')}{' '}
                          {l.unitLabel === 'unit' ? l.unit : UNIT_LABELS[l.unitLabel]}
                          {l.factor !== 1 && (
                            <span className="block text-[10px] text-slate-400">
                              = {(l.qty * l.factor).toLocaleString('ar-EG')} {l.unit}
                            </span>
                          )}
                        </td>
                        <td className="p-2">{l.unitPrice.toLocaleString('ar-EG')}</td>
                        <td className="p-2">{(l.qty * l.factor * l.unitCost).toLocaleString('ar-EG')}</td>
                        <td className="p-2 font-semibold">{(l.qty * l.unitPrice).toLocaleString('ar-EG')}</td>
                        <td className="p-2">
                          <button type="button" onClick={() => removeLine(lineKey(l))} className="text-red-600">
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
              placeholder="دفعة العميل المستلمة (مطلوبة أو 0)"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
            />
            <div className="flex flex-wrap justify-between rounded bg-slate-50 p-2 text-xs font-bold text-navy-800">
              <span>الدفعة: {paidNumeric.toLocaleString('ar-EG')} ج.م</span>
              <span>المتبقي على العميل: {remainingDraft.toLocaleString('ar-EG')} ج.م</span>
            </div>
            {overpaid && (
              <p className="rounded bg-red-100 p-2 text-xs font-semibold text-red-700">
                الدفعة أكبر من إجمالي الفاتورة
              </p>
            )}

            <Input
              placeholder="البيان / ملاحظات الفاتورة (اختياري)"
              value={invoiceNotes}
              onChange={(e) => setInvoiceNotes(e.target.value)}
            />
            <Button onClick={submitCreate} disabled={lines.length === 0 || overpaid}>
              اعتماد الفاتورة ({lines.length} أصناف)
            </Button>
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