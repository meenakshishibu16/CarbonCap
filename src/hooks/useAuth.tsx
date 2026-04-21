import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, getCurrentUser } from '../services/auth';

interface AuthCtx { user: any; loading: boolean; }
const AuthContext = createContext<AuthCtx>({ user: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(getCurrentUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(u => { setUser(u); setLoading(false); });
    return unsub;
  }, []);

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
