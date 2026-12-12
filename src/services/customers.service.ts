import { demoStore } from '../lib/demoAdapter/storage';
import { ensureSeeded } from '../lib/demoAdapter/seedData';
import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';
import type { Customer } from '../types/core';

function uid() {
  return 'c-' + Math.random().toString(36).slice(2, 10);
}

function normalizeCustomer(row: Record<string, unknown>, invoicesTotal = 0): Customer {
  const status: Customer['status'] =
    row.status === 'inactive' || row.is_active === false ? 'inactive' : 'active';
  const opening = Number(row.balance ?? row.opening_balance ?? 0) || 0;

  return {
    id: String(row.id ?? ''),
    code: String(row.code ?? row.customer_code ?? ''),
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

function toDbCustomer(patch: Partial<Customer>) {
  const payload: Record<string, unknown> = {};
  if (patch.code !== undefined) payload.customer_code = patch.code.trim();
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.contactPerson !== undefined) payload.contact_person = patch.contactPerson.trim() || null;
  if (patch.phone !== undefined) payload.phone = patch.phone.trim() || null;
  if (patch.email !== undefined) payload.email = patch.email.trim() || null;
  if (patch.address !== undefined) payload.address = patch.address.trim() || null;
  if (patch.balance !== undefined) payload.opening_balance = Number(patch.balance) || 0;
  if (patch.status !== undefined) payload.status = patch.status;
  return payload;
}

export const customersService = {
  async list(): Promise<Customer[]> {
    if (isRealMode && supabase) {
      const [{ data, error }, { data: invoices, error: invErr }] = await Promise.all([
        supabase.from('customers').select('*').order('created_at'),
        supabase
          .from('sales_invoices')
          .select('customer_id, grand_total')
          .eq('status', 'approved'),
      ]);
      if (error) throw error;
      if (invErr) throw invErr;

      const totalsByCustomer = new Map<string, number>();
      for (const inv of invoices ?? []) {
        const cid = String((inv as { customer_id?: string }).customer_id ?? '');
        const amt = Number((inv as { grand_total?: number }).grand_total) || 0;
        totalsByCustomer.set(cid, (totalsByCustomer.get(cid) ?? 0) + amt);
      }

      return (data ?? []).map((row) => {
        const r = row as Record<string, unknown>;
        return normalizeCustomer(r, totalsByCustomer.get(String(r.id ?? '')) ?? 0);
      });
    }
    ensureSeeded();
    return demoStore
      .get<Customer[]>('customers', [])
      .map((row) => normalizeCustomer(row as unknown as Record<string, unknown>));
  },

  async create(input: Omit<Customer, 'id' | 'isDemoData'>): Promise<Customer> {
    if (isRealMode && supabase) {
      const { data, error } = await supabase
        .from('customers')
        .insert(toDbCustomer(input))
        .select()
        .single();
      if (error) throw error;
      return normalizeCustomer(data as Record<string, unknown>);
    }
    const list = demoStore.get<Customer[]>('customers', []);
    const created: Customer = {
      ...input,
      balance: Number(input.balance) || 0,
      createdAt: new Date().toISOString(),
      id: uid(),
      isDemoData: false,
    };
    demoStore.set('customers', [...list, created]);
    return created;
  },

  async update(id: string, patch: Partial<Customer>): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase.from('customers').update(toDbCustomer(patch)).eq('id', id);
      if (error) throw error;
      return;
    }
    const list = demoStore.get<Customer[]>('customers', []);
    demoStore.set('customers', list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  },

  async setStatus(id: string, status: Customer['status']): Promise<void> {
    return customersService.update(id, { status });
  },

  async remove(id: string): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase.from('customers').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const list = demoStore.get<Customer[]>('customers', []);
    demoStore.set('customers', list.filter((c) => c.id !== id));
  },
};