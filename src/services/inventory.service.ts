import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';

export interface UnitOption {
  id: string;
  code: string;
  nameAr: string;
}

export interface ProductOption {
  id: string;
  code: string;
  name: string;
  baseUnitId?: string;
  unitName: string;
  defaultPrice?: number;
  packUnitId?: string;
  packUnitName?: string;
  packsPerBaseUnit?: number;
}

export interface WarehouseStockRow {
  productId: string;
  productCode: string;
  productName: string;
  unit: string;
  quantity: number;
  packQuantity?: number;
  packUnitName?: string;
  averageCost: number;
  totalValue: number;
}

export interface SupplierPurchaseRow {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  grandTotal: number;
  isDirect: boolean;
  items: { productName: string; quantity: number; unitPrice: number }[];
}

export interface CustomerSaleRow {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  grandTotal: number;
  isDirect: boolean;
  items: { productName: string; warehouseName: string; quantity: number; unitPrice: number }[];
}

export interface GlobalStockRow {
  warehouseId: string;
  warehouseName: string;
  productId: string;
  productCode: string;
  productName: string;
  unit: string;
  quantity: number;
  packQuantity?: number;
  packUnitName?: string;
  averageCost: number;
  totalValue: number;
}

export interface StockMovementRow {
  id: string;
  movementType: string;
  warehouseName: string;
  productName: string;
  quantity: number;
  unitCost: number;
  refType: string;
  createdAt: string;
}

export interface SalesInvoiceFullRow {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerId: string;
  customerName: string;
  grandTotal: number;
  paidTotal: number;
  isDirect: boolean;
  items: {
    productName: string;
    warehouseName: string;
    quantity: number;
    unitPrice: number;
  }[];
}

export interface UnifiedInvoiceRow {
  id: string;
  direction: 'sale' | 'purchase';
  invoiceNumber: string;
  invoiceDate: string;
  partyName: string;
  grandTotal: number;
  paidTotal: number;
  isDirect: boolean;
  items: {
    productName: string;
    warehouseName: string;
    quantity: number;
    unitPrice: number;
  }[];
}

export interface SalesInvoiceMultiItemInput {
  product_id: string;
  qty: number;
  unit_price: number;
  conversion_factor_to_base?: number;
}

export interface ReturnInvoiceInput {
  invoiceId: string;
  direction: 'sale' | 'purchase';
  warehouseId: string;
  productId: string;
  qtyBase: number;
  unitPrice: number;
  reason?: string;
}

function db() {
  if (!isRealMode || !supabase) throw new Error('Supabase غير مفعّل');
  return supabase;
}

export const inventoryService = {
  async listUnits(): Promise<UnitOption[]> {
    const { data, error } = await db().from('units').select('id, code, name_ar').order('code');
    if (error) throw error;
    return (data ?? []).map((u) => ({
      id: String(u.id),
      code: String(u.code),
      nameAr: String(u.name_ar),
    }));
  },

  async listProducts(): Promise<ProductOption[]> {
    const { data, error } = await db()
      .from('products')
      .select(
        'id, product_code, name, base_unit_id, default_unit_price, units(name_ar), unit_conversions(unit_id, conversion_factor_to_base, units(name_ar))'
      )
      .eq('is_active', true)
      .order('created_at');
    if (error) throw error;

    return (data ?? []).map((p) => {
      const baseUnit = Array.isArray(p.units) ? p.units[0] : p.units;
      const convs = Array.isArray(p.unit_conversions) ? p.unit_conversions : [];
      const firstConv = convs[0] as
        | {
            unit_id?: string;
            conversion_factor_to_base?: number;
            units?: { name_ar?: string } | { name_ar?: string }[];
          }
        | undefined;
      const packUnit = Array.isArray(firstConv?.units) ? firstConv?.units[0] : firstConv?.units;
      const factor = Number(firstConv?.conversion_factor_to_base ?? 0);

      return {
        id: String(p.id),
        code: String(p.product_code),
        name: String(p.name),
        baseUnitId: p.base_unit_id ? String(p.base_unit_id) : undefined,
        unitName: String((baseUnit as { name_ar?: string } | null)?.name_ar ?? 'طن'),
        defaultPrice: Number(p.default_unit_price ?? 0) || 0,
        packUnitId: firstConv?.unit_id ? String(firstConv.unit_id) : undefined,
        packUnitName: packUnit?.name_ar ? String(packUnit.name_ar) : undefined,
        packsPerBaseUnit: factor > 0 ? Math.round((1 / factor) * 1000) / 1000 : undefined,
      };
    });
  },

  async createProduct(input: {
    code: string;
    name: string;
    baseUnitId: string;
    defaultPrice?: number;
    packUnitId?: string;
    packsPerBaseUnit?: number;
  }): Promise<ProductOption> {
    const { data, error } = await db()
      .from('products')
      .insert({
        product_code: input.code.trim(),
        name: input.name.trim(),
        base_unit_id: input.baseUnitId,
        default_unit_price: Number(input.defaultPrice) || 0,
        is_active: true,
      })
      .select('id, product_code, name, base_unit_id, default_unit_price, units(name_ar)')
      .single();
    if (error) throw error;

    if (input.packUnitId && input.packsPerBaseUnit && input.packsPerBaseUnit > 0) {
      const factorToBase = 1 / input.packsPerBaseUnit;
      const { error: convErr } = await db().from('unit_conversions').insert({
        product_id: data.id,
        unit_id: input.packUnitId,
        conversion_factor_to_base: factorToBase,
      });
      if (convErr) throw convErr;
    }

    const unit = Array.isArray(data.units) ? data.units[0] : data.units;
    return {
      id: String(data.id),
      code: String(data.product_code),
      name: String(data.name),
      baseUnitId: data.base_unit_id ? String(data.base_unit_id) : undefined,
      unitName: String((unit as { name_ar?: string } | null)?.name_ar ?? 'طن'),
      defaultPrice: Number(data.default_unit_price ?? 0) || 0,
    };
  },

  async updateProduct(input: {
    id: string;
    code: string;
    name: string;
    baseUnitId: string;
    defaultPrice?: number;
    packUnitId?: string;
    packsPerBaseUnit?: number;
  }): Promise<void> {
    const { error } = await db()
      .from('products')
      .update({
        product_code: input.code.trim(),
        name: input.name.trim(),
        base_unit_id: input.baseUnitId,
        default_unit_price: Number(input.defaultPrice) || 0,
      })
      .eq('id', input.id);
    if (error) throw error;

    const { error: delErr } = await db().from('unit_conversions').delete().eq('product_id', input.id);
    if (delErr) throw delErr;

    if (input.packUnitId && input.packsPerBaseUnit && input.packsPerBaseUnit > 0) {
      const factorToBase = 1 / input.packsPerBaseUnit;
      const { error: convErr } = await db().from('unit_conversions').insert({
        product_id: input.id,
        unit_id: input.packUnitId,
        conversion_factor_to_base: factorToBase,
      });
      if (convErr) throw convErr;
    }
  },

  async warehouseStock(warehouseId: string): Promise<WarehouseStockRow[]> {
    const [{ data, error }, products] = await Promise.all([
      db()
        .from('stock_balances')
        .select('product_id, quantity_base_unit, average_cost, products(product_code, name, units(name_ar))')
        .eq('warehouse_id', warehouseId)
        .gt('quantity_base_unit', 0),
      this.listProducts().catch(() => [] as ProductOption[]),
    ]);
    if (error) throw error;

    const prodMap = new Map(products.map((p) => [p.id, p]));

    return (data ?? []).map((row) => {
      const prod = (Array.isArray(row.products) ? row.products[0] : row.products) as {
        product_code?: string;
        name?: string;
        units?: { name_ar?: string } | { name_ar?: string }[];
      } | null;
      const unitObj = Array.isArray(prod?.units) ? prod?.units[0] : prod?.units;
      const qty = Number(row.quantity_base_unit) || 0;
      const avg = Number(row.average_cost) || 0;
      const meta = prodMap.get(String(row.product_id));
      const packQty =
        meta?.packsPerBaseUnit && meta.packsPerBaseUnit > 0
          ? Math.round(qty * meta.packsPerBaseUnit * 1000) / 1000
          : undefined;

      return {
        productId: String(row.product_id),
        productCode: String(prod?.product_code ?? ''),
        productName: String(prod?.name ?? ''),
        unit: String(unitObj?.name_ar ?? 'طن'),
        quantity: qty,
        packQuantity: packQty,
        packUnitName: meta?.packUnitName,
        averageCost: avg,
        totalValue: qty * avg,
      };
    });
  },

  async updateWarehouseStockItem(input: {
    warehouseId: string;
    productId: string;
    newName: string;
    newQty: number;
    newCost: number;
  }): Promise<void> {
    const { error } = await db().rpc('update_warehouse_stock_item', {
      p_warehouse_id: input.warehouseId,
      p_product_id: input.productId,
      p_new_name: input.newName,
      p_new_qty: input.newQty,
      p_new_cost: input.newCost,
    });
    if (error) throw error;
  },

  async removeWarehouseStockItem(warehouseId: string, productId: string): Promise<void> {
    const { error } = await db().rpc('remove_warehouse_stock_item', {
      p_warehouse_id: warehouseId,
      p_product_id: productId,
    });
    if (error) throw error;
  },

  async postSupplierReceipt(input: {
    supplierId: string;
    warehouseId: string;
    items: { product_id: string; qty: number; unit_cost: number }[];
  }): Promise<void> {
    const { error } = await db().rpc('post_supplier_receipt', {
      p_supplier_id: input.supplierId,
      p_warehouse_id: input.warehouseId,
      p_items: input.items,
    });
    if (error) throw error;
  },

  async postDirectDropShip(input: {
    supplierId: string;
    customerId: string;
    productId: string;
    qty: number;
    purchasePrice: number;
    salesPrice: number;
  }): Promise<void> {
    const { error } = await db().rpc('post_direct_drop_ship', {
      p_supplier_id: input.supplierId,
      p_customer_id: input.customerId,
      p_product_id: input.productId,
      p_qty: input.qty,
      p_purchase_price: input.purchasePrice,
      p_sales_price: input.salesPrice,
    });
    if (error) throw error;
  },

  async transferStock(input: {
    fromWarehouseId: string;
    toWarehouseId: string;
    productId: string;
    qty: number;
  }): Promise<void> {
    const { error } = await db().rpc('post_stock_transfer', {
      p_from_warehouse_id: input.fromWarehouseId,
      p_to_warehouse_id: input.toWarehouseId,
      p_product_id: input.productId,
      p_qty: input.qty,
    });
    if (error) throw error;
  },

  async adjustStock(input: {
    warehouseId: string;
    productId: string;
    delta: number;
    reason: string;
    unitCost?: number;
  }): Promise<void> {
    const { error } = await db().rpc('post_stock_adjustment', {
      p_warehouse_id: input.warehouseId,
      p_product_id: input.productId,
      p_delta: input.delta,
      p_reason: input.reason,
      p_unit_cost: input.unitCost ?? null,
    });
    if (error) throw error;
  },

  async supplierPurchases(supplierId: string): Promise<SupplierPurchaseRow[]> {
    const { data, error } = await db()
      .from('purchase_invoices')
      .select('id, invoice_number, invoice_date, grand_total, purchase_invoice_items(quantity_base_unit, unit_price, products(name))')
      .eq('supplier_id', supplierId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return (data ?? []).map((inv) => {
      const invNum = String(inv.invoice_number);
      const rawItems = Array.isArray(inv.purchase_invoice_items) ? inv.purchase_invoice_items : [];
      return {
        id: String(inv.id),
        invoiceNumber: invNum,
        invoiceDate: String(inv.invoice_date),
        grandTotal: Number(inv.grand_total) || 0,
        isDirect: invNum.startsWith('PINV-DS-'),
        items: rawItems.map((it) => {
          const prod = Array.isArray(it.products) ? it.products[0] : it.products;
          return {
            productName: String((prod as { name?: string } | null)?.name ?? ''),
            quantity: Number(it.quantity_base_unit) || 0,
            unitPrice: Number(it.unit_price) || 0,
          };
        }),
      };
    });
  },

  async customerSales(customerId: string): Promise<CustomerSaleRow[]> {
    const { data, error } = await db()
      .from('sales_invoices')
      .select('id, invoice_number, invoice_date, grand_total, sales_invoice_items(quantity_base_unit, unit_price, products(name), warehouses(name))')
      .eq('customer_id', customerId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return (data ?? []).map((inv) => {
      const invNum = String(inv.invoice_number);
      const rawItems = Array.isArray(inv.sales_invoice_items) ? inv.sales_invoice_items : [];
      return {
        id: String(inv.id),
        invoiceNumber: invNum,
        invoiceDate: String(inv.invoice_date),
        grandTotal: Number(inv.grand_total) || 0,
        isDirect: invNum.startsWith('SINV-DS-'),
        items: rawItems.map((it) => {
          const prod = Array.isArray(it.products) ? it.products[0] : it.products;
          const wh = Array.isArray(it.warehouses) ? it.warehouses[0] : it.warehouses;
          return {
            productName: String((prod as { name?: string } | null)?.name ?? ''),
            warehouseName: String((wh as { name?: string } | null)?.name ?? ''),
            quantity: Number(it.quantity_base_unit) || 0,
            unitPrice: Number(it.unit_price) || 0,
          };
        }),
      };
    });
  },

  async allStockBalances(): Promise<GlobalStockRow[]> {
    const [{ data, error }, products] = await Promise.all([
      db()
        .from('stock_balances')
        .select(
          'warehouse_id, product_id, quantity_base_unit, average_cost, warehouses(name), products(product_code, name, units(name_ar))'
        )
        .gt('quantity_base_unit', 0),
      this.listProducts().catch(() => [] as ProductOption[]),
    ]);
    if (error) throw error;

    const prodMap = new Map(products.map((p) => [p.id, p]));

    return (data ?? []).map((row) => {
      const wh = Array.isArray(row.warehouses) ? row.warehouses[0] : row.warehouses;
      const prod = (Array.isArray(row.products) ? row.products[0] : row.products) as {
        product_code?: string;
        name?: string;
        units?: { name_ar?: string } | { name_ar?: string }[];
      } | null;
      const unitObj = Array.isArray(prod?.units) ? prod?.units[0] : prod?.units;
      const qty = Number(row.quantity_base_unit) || 0;
      const avg = Number(row.average_cost) || 0;
      const meta = prodMap.get(String(row.product_id));
      const packQty =
        meta?.packsPerBaseUnit && meta.packsPerBaseUnit > 0
          ? Math.round(qty * meta.packsPerBaseUnit * 1000) / 1000
          : undefined;

      return {
        warehouseId: String(row.warehouse_id),
        warehouseName: String((wh as { name?: string } | null)?.name ?? ''),
        productId: String(row.product_id),
        productCode: String(prod?.product_code ?? ''),
        productName: String(prod?.name ?? ''),
        unit: String(unitObj?.name_ar ?? 'طن'),
        quantity: qty,
        packQuantity: packQty,
        packUnitName: meta?.packUnitName,
        averageCost: avg,
        totalValue: qty * avg,
      };
    });
  },

  async recentMovements(): Promise<StockMovementRow[]> {
    const { data, error } = await db()
      .from('stock_movements')
      .select('id, movement_type, quantity_base_unit, unit_cost, reference_document_type, created_at, warehouses(name), products(name)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;

    return (data ?? []).map((m) => {
      const wh = Array.isArray(m.warehouses) ? m.warehouses[0] : m.warehouses;
      const prod = Array.isArray(m.products) ? m.products[0] : m.products;
      return {
        id: String(m.id),
        movementType: String(m.movement_type),
        warehouseName: String((wh as { name?: string } | null)?.name ?? ''),
        productName: String((prod as { name?: string } | null)?.name ?? ''),
        quantity: Number(m.quantity_base_unit) || 0,
        unitCost: Number(m.unit_cost) || 0,
        refType: String(m.reference_document_type ?? ''),
        createdAt: String(m.created_at),
      };
    });
  },

  async listSalesInvoices(): Promise<SalesInvoiceFullRow[]> {
    const { data, error } = await db()
      .from('sales_invoices')
      .select(
        'id, invoice_number, invoice_date, customer_id, grand_total, paid_total, customers(name), sales_invoice_items(quantity_base_unit, unit_price, products(name), warehouses(name))'
      )
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return (data ?? []).map((inv) => {
      const invNum = String(inv.invoice_number);
      const cust = Array.isArray(inv.customers) ? inv.customers[0] : inv.customers;
      const rawItems = Array.isArray(inv.sales_invoice_items) ? inv.sales_invoice_items : [];
      return {
        id: String(inv.id),
        invoiceNumber: invNum,
        invoiceDate: String(inv.invoice_date),
        customerId: String(inv.customer_id),
        customerName: String((cust as { name?: string } | null)?.name ?? ''),
        grandTotal: Number(inv.grand_total) || 0,
        paidTotal: Number(inv.paid_total) || 0,
        isDirect: invNum.startsWith('SINV-DS-'),
        items: rawItems.map((it) => {
          const prod = Array.isArray(it.products) ? it.products[0] : it.products;
          const wh = Array.isArray(it.warehouses) ? it.warehouses[0] : it.warehouses;
          return {
            productName: String((prod as { name?: string } | null)?.name ?? ''),
            warehouseName: String((wh as { name?: string } | null)?.name ?? ''),
            quantity: Number(it.quantity_base_unit) || 0,
            unitPrice: Number(it.unit_price) || 0,
          };
        }),
      };
    });
  },

  async createSalesInvoice(input: {
    customerId: string;
    warehouseId: string;
    productId: string;
    qty: number;
    unitPrice: number;
    paidAmount?: number;
  }): Promise<void> {
    const { error } = await db().rpc('post_sales_invoice', {
      p_customer_id: input.customerId,
      p_warehouse_id: input.warehouseId,
      p_product_id: input.productId,
      p_qty: input.qty,
      p_unit_price: input.unitPrice,
      p_paid_amount: input.paidAmount ?? 0,
    });
    if (error) throw error;
  },

  async createSalesInvoiceMulti(input: {
    customerId: string;
    warehouseId: string;
    items: SalesInvoiceMultiItemInput[];
    paidAmount?: number;
  }): Promise<void> {
    const rpcItems = input.items.map((item) => {
      const factor =
        item.conversion_factor_to_base && item.conversion_factor_to_base > 0
          ? item.conversion_factor_to_base
          : 1;
      const baseQty = item.qty * factor;
      const adjustedUnitPrice = baseQty > 0 ? (item.qty * item.unit_price) / baseQty : item.unit_price;
      return {
        product_id: item.product_id,
        qty: baseQty,
        unit_price: adjustedUnitPrice,
      };
    });

    const { error } = await db().rpc('post_sales_invoice_multi', {
      p_customer_id: input.customerId,
      p_warehouse_id: input.warehouseId,
      p_items: rpcItems,
      p_paid_amount: input.paidAmount ?? 0,
    });
    if (error) throw error;
  },

  async deleteInvoice(input: { id: string; direction: 'sale' | 'purchase' }): Promise<void> {
    const { error } = await db().rpc('delete_and_reverse_invoice', {
      p_direction: input.direction,
      p_invoice_id: input.id,
    });
    if (error) throw error;
  },

  async postInvoiceReturn(input: ReturnInvoiceInput): Promise<void> {
    const rpcName =
      input.direction === 'sale' ? 'post_sales_return' : 'post_purchase_return';
    const { error } = await db().rpc(rpcName, {
      p_invoice_id: input.invoiceId,
      p_warehouse_id: input.warehouseId,
      p_product_id: input.productId,
      p_qty_base: input.qtyBase,
      p_unit_price: input.unitPrice,
      p_reason: input.reason ?? null,
    });
    if (error) throw error;
  },

  async listAllInvoices(): Promise<UnifiedInvoiceRow[]> {
    const [{ data: salesData, error: sErr }, { data: purchData, error: pErr }] = await Promise.all([
      db()
        .from('sales_invoices')
        .select(
          'id, invoice_number, invoice_date, grand_total, paid_total, created_at, customers(name), sales_invoice_items(quantity_base_unit, unit_price, products(name), warehouses(name))'
        )
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
      db()
        .from('purchase_invoices')
        .select(
          'id, invoice_number, invoice_date, grand_total, paid_total, created_at, suppliers(name), goods_receipts(warehouses(name)), purchase_invoice_items(quantity_base_unit, unit_price, products(name))'
        )
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
    ]);
    if (sErr) throw sErr;
    if (pErr) throw pErr;

    const salesRows = (salesData ?? []).map((inv) => {
      const invNum = String(inv.invoice_number);
      const cust = Array.isArray(inv.customers) ? inv.customers[0] : inv.customers;
      const rawItems = Array.isArray(inv.sales_invoice_items) ? inv.sales_invoice_items : [];
      return {
        sortKey: String(inv.created_at ?? inv.invoice_date),
        row: {
          id: String(inv.id),
          direction: 'sale' as const,
          invoiceNumber: invNum,
          invoiceDate: String(inv.invoice_date),
          partyName: String((cust as { name?: string } | null)?.name ?? ''),
          grandTotal: Number(inv.grand_total) || 0,
          paidTotal: Number(inv.paid_total) || 0,
          isDirect: invNum.startsWith('SINV-DS-'),
          items: rawItems.map((it) => {
            const prod = Array.isArray(it.products) ? it.products[0] : it.products;
            const wh = Array.isArray(it.warehouses) ? it.warehouses[0] : it.warehouses;
            return {
              productName: String((prod as { name?: string } | null)?.name ?? ''),
              warehouseName: String((wh as { name?: string } | null)?.name ?? ''),
              quantity: Number(it.quantity_base_unit) || 0,
              unitPrice: Number(it.unit_price) || 0,
            };
          }),
        },
      };
    });

    const purchaseRows = (purchData ?? []).map((inv) => {
      const invNum = String(inv.invoice_number);
      const supp = Array.isArray(inv.suppliers) ? inv.suppliers[0] : inv.suppliers;
      const gr = Array.isArray(inv.goods_receipts) ? inv.goods_receipts[0] : inv.goods_receipts;
      const grWh = (gr as { warehouses?: { name?: string } | { name?: string }[] } | null)?.warehouses;
      const whObj = Array.isArray(grWh) ? grWh[0] : grWh;
      const whName = String(whObj?.name ?? '');
      const rawItems = Array.isArray(inv.purchase_invoice_items) ? inv.purchase_invoice_items : [];
      return {
        sortKey: String(inv.created_at ?? inv.invoice_date),
        row: {
          id: String(inv.id),
          direction: 'purchase' as const,
          invoiceNumber: invNum,
          invoiceDate: String(inv.invoice_date),
          partyName: String((supp as { name?: string } | null)?.name ?? ''),
          grandTotal: Number(inv.grand_total) || 0,
          paidTotal: Number(inv.paid_total) || 0,
          isDirect: invNum.startsWith('PINV-DS-'),
          items: rawItems.map((it) => {
            const prod = Array.isArray(it.products) ? it.products[0] : it.products;
            return {
              productName: String((prod as { name?: string } | null)?.name ?? ''),
              warehouseName: whName,
              quantity: Number(it.quantity_base_unit) || 0,
              unitPrice: Number(it.unit_price) || 0,
            };
          }),
        },
      };
    });

    return [...salesRows, ...purchaseRows]
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .map((x) => x.row);
  },
};
