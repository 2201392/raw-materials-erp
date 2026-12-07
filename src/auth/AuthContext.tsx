import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Role } from './roles';

interface AuthUser { name: string; role: Role; }

interface AuthContextValue {
  user: AuthUser | null;
  login: (name: string, role: Role) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// تسجيل دخول توضيحي (Demo) فقط لاستعراض نظام الأدوار في Phase 1.
// في وضع الإنتاج الحقيقي يجب استبداله بـ Supabase Auth الكامل — راجع docs/INSTALLATION.md.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>({ name: 'مستخدم تجريبي', role: 'super_admin' });

  return (
    <AuthContext.Provider
      value={{
        user,
        login: (name, role) => setUser({ name, role }),
        logout: () => setUser(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
