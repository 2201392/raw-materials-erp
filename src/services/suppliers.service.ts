import { demoStore } from '../lib/demoAdapter/storage';
import { ensureSeeded } from '../lib/demoAdapter/seedData';
import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';
import type { Supplier } from '../types/core';

function uid() {
  return 's-' + Math.random().toString(36).slice(2, 10);
}

function normalizeSupplier(row: Record<string, unknown>, invoicesTotal = 0): Supplier {
  const status: Supplier['status'] =
    row.status === 'inactive' || row.is_active === false ? 'inactive' : 'active';
  const opening = Number(row.balance ?? row.opening_balance ?? 0) || 0;

  return {
    id: String(row.id ?? ''),
    code: String(row.code ?? row.supplier_code ?? ''),
    name: String(row.name ?? ''),
    contactPerson: String(row.contactPerson ?? row.contact_person ?? ''),
    phone: String(row.phone ?? ''),
    email: String(row.email ?? ''),
    address: String(row.address ?? ''),
    createdAt: String(row.createdAt ?? row.created_at ?? ''),
    balance: opening + invoicesTotal,
    status,
    isDemoData: Boolean(row.isDemoData ?? false),
  };
}

function toDbSupplier(patch: Partial<Supplier>) {
  const payload: Record<string, unknown> = {};
  if (patch.code !== undefined) payload.supplier_code = patch.code.trim();
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.contactPerson !== undefined) payload.contact_person = patch.contactPerson.trim() || null;
  if (patch.phone !== undefined) payload.phone = patch.phone.trim() || null;
  if (patch.email !== undefined) payload.email = patch.email.trim() || null;
  if (patch.address !== undefined) payload.address = patch.address.trim() || null;
  if (patch.balance !== undefined) payload.opening_balance = Number(patch.balance) || 0;
  if (patch.status !== undefined) payload.status = patch.status;
  return payload;
}

export const suppliersService = {
  async list(): Promise<Supplier[]> {
    if (isRealMode && supabase) {
      const [{ data, error }, { data: invoices, error: invErr }] = await Promise.all([
        supabase.from('suppliers').select('*').order('created_at'),
        supabase
          .from('purchase_invoices')
          .select('supplier_id, grand_total')
          .eq('status', 'approved'),
      ]);
      if (error) throw error;
      if (invErr) throw invErr;

      const totalsBySupplier = new Map<string, number>();
      for (const inv of invoices ?? []) {
        const sid = String((inv as { supplier_id?: string }).supplier_id ?? '');
        const amt = Number((inv as { grand_total?: number }).grand_total) || 0;
        totalsBySupplier.set(sid, (totalsBySupplier.get(sid) ?? 0) + amt);
      }

      return (data ?? []).map((row) => {
        const r = row as Record<string, unknown>;
        return normalizeSupplier(r, totalsBySupplier.get(String(r.id ?? '')) ?? 0);
      });
    }
    ensureSeeded();
    return demoStore
      .get<Supplier[]>('suppliers', [])
      .map((row) => normalizeSupplier(row as unknown as Record<string, unknown>));
  },

  async create(input: Omit<Supplier, 'id' | 'isDemoData'>): Promise<Supplier> {
    if (isRealMode && supabase) {
      const { data, error } = await supabase
        .from('suppliers')
        .insert(toDbSupplier(input))
        .select()
        .single();
      if (error) throw error;
      return normalizeSupplier(data as Record<string, unknown>);
    }
    const list = demoStore.get<Supplier[]>('suppliers', []);
    const created: Supplier = {
      ...input,
      balance: Number(input.balance) || 0,
      createdAt: new Date().toISOString(),
      id: uid(),
      isDemoData: false,
    };
    demoStore.set('suppliers', [...list, created]);
    return created;
  },

  async update(id: string, patch: Partial<Supplier>): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase.from('suppliers').update(toDbSupplier(patch)).eq('id', id);
      if (error) throw error;
      return;
    }
    const list = demoStore.get<Supplier[]>('suppliers', []);
    demoStore.set('suppliers', list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  },

  async setStatus(id: string, status: Supplier['status']): Promise<void> {
    return suppliersService.update(id, { status });
  },

  async remove(id: string): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase.from('suppliers').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const list = demoStore.get<Supplier[]>('suppliers', []);
    demoStore.set('suppliers', list.filter((s) => s.id !== id));
  }
};