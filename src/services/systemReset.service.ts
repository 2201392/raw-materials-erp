import { supabase } from '../lib/supabaseClient';
import { isRealMode } from '../lib/runtimeMode';
import { demoStore } from '../lib/demoAdapter/storage';

export const systemResetService = {
  async resetAll(): Promise<void> {
    if (isRealMode && supabase) {
      const { error } = await supabase.rpc('reset_erp_demo_data');
      if (error) throw error;
    }
    demoStore.set('customers', []);
    demoStore.set('suppliers', []);
    demoStore.set('warehouses', []);
    demoStore.set('stockByWarehouse', {});
  },
};