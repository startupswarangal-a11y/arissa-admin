import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { exchangeCustomToken } from '@/lib/firebase';
import { setAuthToken } from '@/lib/api';

const STORAGE_KEY = 'nb_admin_token';

interface AuthState {
  token: string | null;
  loading: boolean;
  signInWithCustomToken: (customToken: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthState>({
  token: null,
  loading: true,
  signInWithCustomToken: async () => {},
  signOut: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setToken(saved);
      setAuthToken(saved);
    }
    setLoading(false);
  }, []);

  const signInWithCustomToken = useCallback(async (customToken: string) => {
    const idToken = await exchangeCustomToken(customToken);
    setAuthToken(idToken);
    setToken(idToken);
    localStorage.setItem(STORAGE_KEY, idToken);
  }, []);

  const signOut = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({ token, loading, signInWithCustomToken, signOut }),
    [token, loading, signInWithCustomToken, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
