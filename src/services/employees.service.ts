import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';

export interface EmployeeLoanRow {
  id: string;
  amount: number;
  startedAt: string;
  status: string;
}

export interface Employee {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  address: string;
  jobTitle: string;
  employmentDate: string;
  basicSalary: number;
  totalLoans: number;
  status: 'active' | 'inactive';
  createdAt: string;
}

function db() {
  if (!isRealMode || !supabase) throw new Error('Supabase غير مفعّل');
  return supabase;
}

function normalizeEmployee(row: Record<string, unknown>, totalLoans = 0): Employee {
  return {
    id: String(row.id ?? ''),
    code: String(row.employee_code ?? ''),
    fullName: String(row.full_name ?? ''),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    jobTitle: String(row.job_title ?? ''),
    employmentDate: String(row.employment_date ?? ''),
    basicSalary: Number(row.basic_salary ?? 0) || 0,
    totalLoans,
    status: row.employment_status === 'inactive' ? 'inactive' : 'active',
    createdAt: String(row.created_at ?? ''),
  };
}

export const employeesService = {
  async list(): Promise<Employee[]> {
    const [{ data, error }, { data: loans, error: loanErr }] = await Promise.all([
      db().from('employees').select('*').order('created_at'),
      db().from('employee_loans').select('employee_id, principal_amount').eq('status', 'active'),
    ]);
    if (error) throw error;
    if (loanErr) throw loanErr;

    const loansByEmp = new Map<string, number>();
    for (const l of loans ?? []) {
      const eid = String((l as { employee_id?: string }).employee_id ?? '');
      const amt = Number((l as { principal_amount?: number }).principal_amount) || 0;
      loansByEmp.set(eid, (loansByEmp.get(eid) ?? 0) + amt);
    }

    return (data ?? []).map((r) => {
      const row = r as Record<string, unknown>;
      return normalizeEmployee(row, loansByEmp.get(String(row.id ?? '')) ?? 0);
    });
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

  async listLoans(employeeId: string): Promise<EmployeeLoanRow[]> {
    const { data, error } = await db()
      .from('employee_loans')
      .select('id, principal_amount, started_at, status')
      .eq('employee_id', employeeId)
      .order('started_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: String(r.id),
      amount: Number(r.principal_amount) || 0,
      startedAt: String(r.started_at),
      status: String(r.status),
    }));
  },

  async addLoan(employeeId: string, amount: number): Promise<void> {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('مبلغ السلفة يجب أن يكون أكبر من صفر');
    }
    const { error } = await db().from('employee_loans').insert({
      employee_id: employeeId,
      principal_amount: amount,
      installments_count: 1,
      started_at: new Date().toISOString().slice(0, 10),
      status: 'active',
    });
    if (error) throw error;
  },
};