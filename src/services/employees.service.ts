import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';

export interface EmployeeLoanRow {
  id: string;
  amount: number;
  startedAt: string;
  status: string;
}

export interface EmployeeOvertimeRow {
  id: string;
  workDate: string;
  hours: number;
  hourlyRate: number;
  totalAmount: number;
}

export interface EmployeeBonusRow {
  id: string;
  bonusDate: string;
  amount: number;
  reason: string;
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
  overtimeHourlyRate: number;
  totalLoans: number;
  totalOvertime: number;
  totalBonuses: number;
  presentToday: boolean;
  attendanceDays: number;
  status: 'active' | 'inactive';
}

function db() {
  if (!isRealMode || !supabase) throw new Error('Supabase غير مفعّل');
  return supabase;
}

export const employeesService = {
  async list(): Promise<Employee[]> {
    const today = new Date().toISOString().slice(0, 10);
    const [
      { data: emps, error },
      { data: loans },
      { data: ovt },
      { data: bons },
      { data: att },
    ] = await Promise.all([
      db().from('employees').select('*').order('created_at'),
      db().from('employee_loans').select('employee_id, principal_amount').eq('status', 'active'),
      db().from('employee_overtime').select('employee_id, total_amount'),
      db().from('employee_bonuses').select('employee_id, amount'),
      db().from('employee_attendance').select('employee_id, work_date'),
    ]);
    if (error) throw error;

    const sumBy = (rows: unknown[] | null, key: string) => {
      const m = new Map<string, number>();
      for (const r of rows ?? []) {
        const obj = r as Record<string, unknown>;
        const id = String(obj.employee_id ?? '');
        m.set(id, (m.get(id) ?? 0) + (Number(obj[key]) || 0));
      }
      return m;
    };

    const loanMap = sumBy(loans, 'principal_amount');
    const ovtMap = sumBy(ovt, 'total_amount');
    const bonMap = sumBy(bons, 'amount');

    const attCountMap = new Map<string, number>();
    const presentTodaySet = new Set<string>();
    for (const a of att ?? []) {
      const obj = a as Record<string, unknown>;
      const id = String(obj.employee_id ?? '');
      attCountMap.set(id, (attCountMap.get(id) ?? 0) + 1);
      if (String(obj.work_date) === today) presentTodaySet.add(id);
    }

    return (emps ?? []).map((r) => {
      const row = r as Record<string, unknown>;
      const id = String(row.id ?? '');
      return {
        id,
        code: String(row.employee_code ?? ''),
        fullName: String(row.full_name ?? ''),
        phone: String(row.phone ?? ''),
        address: String(row.address ?? ''),
        jobTitle: String(row.job_title ?? ''),
        employmentDate: String(row.employment_date ?? ''),
        basicSalary: Number(row.basic_salary ?? 0) || 0,
        overtimeHourlyRate: Number(row.overtime_hourly_rate ?? 0) || 0,
        totalLoans: loanMap.get(id) ?? 0,
        totalOvertime: ovtMap.get(id) ?? 0,
        totalBonuses: bonMap.get(id) ?? 0,
        presentToday: presentTodaySet.has(id),
        attendanceDays: attCountMap.get(id) ?? 0,
        status: row.employment_status === 'inactive' ? 'inactive' : 'active',
      };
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
    overtimeHourlyRate: number;
  }): Promise<void> {
    const { error } = await db().from('employees').insert({
      employee_code: input.code.trim(),
      full_name: input.fullName.trim(),
      phone: input.phone.trim() || null,
      address: input.address.trim() || null,
      job_title: input.jobTitle.trim() || null,
      employment_date: input.employmentDate || null,
      basic_salary: Number(input.basicSalary) || 0,
      overtime_hourly_rate: Number(input.overtimeHourlyRate) || 0,
      employment_status: 'active',
    });
    if (error) throw error;
  },

  async remove(id: string): Promise<void> {
    const { error } = await db().from('employees').delete().eq('id', id);
    if (error) throw error;
  },

  async markPresentToday(employeeId: string): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await db()
      .from('employee_attendance')
      .upsert(
        { employee_id: employeeId, work_date: today, shift_hours: 10 },
        { onConflict: 'employee_id,work_date' }
      );
    if (error) throw error;
  },

  async addLoan(employeeId: string, amount: number): Promise<void> {
    const { error } = await db().from('employee_loans').insert({
      employee_id: employeeId,
      principal_amount: amount,
      installments_count: 1,
      started_at: new Date().toISOString().slice(0, 10),
      status: 'active',
    });
    if (error) throw error;
  },

  async addOvertime(employeeId: string, hours: number, hourlyRate: number): Promise<void> {
    const { error } = await db().from('employee_overtime').insert({
      employee_id: employeeId,
      work_date: new Date().toISOString().slice(0, 10),
      hours,
      hourly_rate: hourlyRate,
    });
    if (error) throw error;
  },

  async addBonus(employeeId: string, amount: number, reason: string): Promise<void> {
    const { error } = await db().from('employee_bonuses').insert({
      employee_id: employeeId,
      bonus_date: new Date().toISOString().slice(0, 10),
      amount,
      reason: reason.trim() || null,
    });
    if (error) throw error;
  },

  async settleEmployeeAccount(employeeId: string): Promise<void> {
    await Promise.all([
      db()
        .from('employee_loans')
        .update({ status: 'settled' })
        .eq('employee_id', employeeId)
        .eq('status', 'active'),
      db().from('employee_overtime').delete().eq('employee_id', employeeId),
      db().from('employee_bonuses').delete().eq('employee_id', employeeId),
    ]);
  },
};