import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { setSessionId, getSessionId } from '@/lib/queryClient';
import type { User, UserRole, PermissionKey } from '@shared/schema';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  canAccessPond: (pondId: string) => boolean;
  hasPermission: (permission: PermissionKey) => boolean;
}

const rolePermissions: Record<UserRole, PermissionKey[]> = {
  ADMIN: ['*', 'bulk_operations', 'edit_catalogs', 'edit_alerts', 'view_audit'],
  MANAGER: ['bulk_operations', 'edit_catalogs', 'edit_alerts', 'view_audit'],
  EMPLOYEE: [],
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }, [user]);

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      
      if (data.user && data.sessionId) {
        setUser(data.user);
        setSessionId(data.sessionId);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    const sessionId = getSessionId();
    
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: sessionId ? { 'x-session-id': sessionId } : {},
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    setUser(null);
    setSessionId(null);
    localStorage.removeItem('user');
  }, []);

  const canAccessPond = useCallback(
    (pondId: string): boolean => {
      if (!user) return false;
      if (user.role === 'ADMIN' || user.role === 'MANAGER') return true;
      if (user.assignedPonds) {
        return user.assignedPonds.includes(pondId);
      }
      return false;
    },
    [user]
  );

  const hasPermission = useCallback(
    (permission: PermissionKey): boolean => {
      if (!user) return false;
      const permissions = rolePermissions[user.role];
      return permissions.includes('*') || permissions.includes(permission);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        canAccessPond,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
