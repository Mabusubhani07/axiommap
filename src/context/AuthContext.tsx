import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authApi, type UserProfile } from '../services/platformApi';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  signup: (name: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (
    updates: Partial<Pick<UserProfile, 'name' | 'bio' | 'organization' | 'themePreference'>>
  ) => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = (theme?: UserProfile['themePreference']) => {
    document.documentElement.dataset.axiomTheme = theme || 'obsidian';
  };

  const refreshUser = useCallback(async () => {
    try {
      const { user: fetched } = await authApi.me();
      setUser(fetched);
      applyTheme(fetched?.themePreference);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const { user: loggedIn } = await authApi.login({ email, password });
    setUser(loggedIn);
    applyTheme(loggedIn.themePreference);
    return loggedIn;
  }, []);

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const { user: created } = await authApi.signup({ name, email, password });
      setUser(created);
      applyTheme(created.themePreference);
      return created;
    },
    []
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    applyTheme('obsidian');
  }, []);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<UserProfile, 'name' | 'bio' | 'organization' | 'themePreference'>
      >
    ) => {
      const { user: updated } = await authApi.updateProfile(updates);
      setUser(updated);
      applyTheme(updated.themePreference);
      return updated;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, logout, refreshUser, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
