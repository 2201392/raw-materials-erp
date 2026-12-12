import { demoStore } from '../lib/demoAdapter/storage';
import { ensureSeeded } from '../lib/demoAdapter/seedData';
import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';
import type { Warehouse } from '../types/core';

function uid() {
  return 'wh-' + Math.random().toString(36).slice(2, 10);
}

function normalizeWarehouse(row: Record<string, unknown>): Warehouse {
  return {
    id: String(row.id ?? ''),
    code: String(row.code ?? ''),
    name: String(row.name ?? ''),
    isActive: Boolean(row.isActive ?? row.is_active ?? true),
    isDemoData: Boolean(row.isDemoData ?? false),
  };
}

function toDbWarehouse(patch: Partial<Warehouse>) {
  const payload: Record<string, unknown> = {};
  if (patch.code !== undefined) payload.code = patch.code.trim();
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.isActive !== undefined) payload.is_active = Boolean(patch.isActive);
  return payload;
}

export const warehousesService = {
  async list(): Promise<Warehouse[]> {
    if (isRealMode && supabase) {
      const { data, error } = await supabase.from('warehouses').select('*').order('created_at');
      if (error) throw error;
      return (data ?? []).map((row) => normalizeWarehouse(row as Record<string, unknown>));
    }
    ensureSeeded();
    return demoStore
      .get<Warehouse[]>('warehouses', [])
      .map((row) => normalizeWarehouse(row as unknown as Record<string, unknown>));
  },

  async create(input: Omit<Warehouse, 'id' | 'isDemoData'>): Promise<Warehouse> {
    if (isRealMode && supabase) {
      const { data, error } = await supabase
        .from('warehouses')
        .insert(toDbWarehouse(input))
        .select()
        .single();
      if (error) throw error;
      return normalizeWarehouse(data as Record<string, unknown>);
    }
    const list = demoStore.get<Warehouse[]>('warehouses', []);
    const created: Warehouse = { ...input, id: uid(), isDemoData: false };
    demoStore.set('warehouses', [...list, created]);
    return created;
  },

  async update(id: string, patch: Partial<Warehouse>): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase
        .from('warehouses')
        .update(toDbWarehouse(patch))
        .eq('id', id);
      if (error) throw error;
      return;
    }
    const list = demoStore.get<Warehouse[]>('warehouses', []);
    demoStore.set('warehouses', list.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  },

  // عرض الكميات للاطلاع فقط داخل تفاصيل المخزن (وحدة "المنتجات" نفسها تبقى غير مفعّلة)
  async stockOf(warehouseId: string): Promise<{ productName: string; quantity: number; unit: string }[]> {
    ensureSeeded();
    const map = demoStore.get<Record<string, { productName: string; quantity: number; unit: string }[]>>('stockByWarehouse', {});
    return map[warehouseId] ?? [];
  },

  async remove(id: string): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase.from('warehouses').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const list = demoStore.get<Warehouse[]>('warehouses', []);
    demoStore.set('warehouses', list.filter((w) => w.id !== id));
  }
};