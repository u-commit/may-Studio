import { useEffect, useState } from 'react';
import { AuthContext, AUTH_EXPIRED_EVENT, SESSION_KEY } from './authContext';
import { getJSON, removeItem, setJSON } from '../utils/storage.js';
import { useContext } from 'react';
import { ToastContext } from './ToastContext.js';

function readSession() {
  return getJSON(SESSION_KEY, null);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [sessionExpired, setSessionExpired] = useState(false);
  const { toast } = useContext(ToastContext);

  useEffect(() => {
    const expire = () => {
      removeItem(SESSION_KEY);
      setSession(null);
      setSessionExpired(true);
      toast('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expire);
  }, [toast]);

  function signIn(nextSession) {
    setJSON(SESSION_KEY, nextSession);
    setSession(nextSession);
    setSessionExpired(false);
  }

  function signOut() {
    removeItem(SESSION_KEY);
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, signIn, signOut, sessionExpired }}>
      {children}
    </AuthContext.Provider>
  );
}
