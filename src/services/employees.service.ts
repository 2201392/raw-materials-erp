import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';

export interface Employee {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  address: string;
  jobTitle: string;
  employmentDate: string;
  basicSalary: number;
  status: 'active' | 'inactive';
  createdAt: string;
}

function db() {
  if (!isRealMode || !supabase) throw new Error('Supabase غير مفعّل');
  return supabase;
}

function normalizeEmployee(row: Record<string, unknown>): Employee {
  return {
    id: String(row.id ?? ''),
    code: String(row.employee_code ?? ''),
    fullName: String(row.full_name ?? ''),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    jobTitle: String(row.job_title ?? ''),
    employmentDate: String(row.employment_date ?? ''),
    basicSalary: Number(row.basic_salary ?? 0) || 0,
    status: row.employment_status === 'inactive' ? 'inactive' : 'active',
    createdAt: String(row.created_at ?? ''),
  };
}

export const employeesService = {
  async list(): Promise<Employee[]> {
    const { data, error } = await db().from('employees').select('*').order('created_at');
    if (error) throw error;
    return (data ?? []).map((r) => normalizeEmployee(r as Record<string, unknown>));
  },

  async create(input: {
    code: string;
    fullName: string;
    phone: string;
    address: string;
    jobTitle: string;
    employmentDate: string;
    basicSalary: number;
  }): Promise<Employee> {
    const { data, error } = await db()
      .from('employees')
      .insert({
        employee_code: input.code.trim(),
        full_name: input.fullName.trim(),
        phone: input.phone.trim() || null,
        address: input.address.trim() || null,
        job_title: input.jobTitle.trim() || null,
        employment_date: input.employmentDate || null,
        basic_salary: Number(input.basicSalary) || 0,
        employment_status: 'active',
      })
      .select()
      .single();
    if (error) throw error;
    return normalizeEmployee(data as Record<string, unknown>);
  },

  async update(
    id: string,
    patch: Partial<{
      fullName: string;
      phone: string;
      address: string;
      jobTitle: string;
      employmentDate: string;
      basicSalary: number;
      status: 'active' | 'inactive';
    }>
  ): Promise<void> {
    const payload: Record<string, unknown> = {};
    if (patch.fullName !== undefined) payload.full_name = patch.fullName.trim();
    if (patch.phone !== undefined) payload.phone = patch.phone.trim() || null;
    if (patch.address !== undefined) payload.address = patch.address.trim() || null;
    if (patch.jobTitle !== undefined) payload.job_title = patch.jobTitle.trim() || null;
    if (patch.employmentDate !== undefined) payload.employment_date = patch.employmentDate || null;
    if (patch.basicSalary !== undefined) payload.basic_salary = Number(patch.basicSalary) || 0;
    if (patch.status !== undefined) payload.employment_status = patch.status;

    const { error } = await db().from('employees').update(payload).eq('id', id);
    if (error) throw error;
  },
};