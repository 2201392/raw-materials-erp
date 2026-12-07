import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';
import { demoStore } from '../lib/demoAdapter/storage';

const ZERO_UUID = '00000000-0000-0000-0000-000000000000';

export const systemResetService = {
  async resetAll(): Promise<void> {
    if (isRealMode && supabase) {
      for (const table of ['customers', 'suppliers', 'warehouses'] as const) {
        const { error } = await supabase.from(table).delete().neq('id', ZERO_UUID);
        if (error) throw error;
      }
    }
    demoStore.set('customers', []);
    demoStore.set('suppliers', []);
    demoStore.set('warehouses', []);
    demoStore.set('stockByWarehouse', {});
  },
};