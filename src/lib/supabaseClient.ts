import { createClient } from '@supabase/supabase-js';
import { isRealMode } from './runtimeMode';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// في Demo Mode لا يوجد اتصال فعلي بأي خادم؛ هذا العميل يُستخدم فقط عندما isRealMode = true.
export const supabase = isRealMode ? createClient(url!, anonKey!) : null;
