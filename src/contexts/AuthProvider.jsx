import { useCallback, useEffect, useState } from 'react';
import { AuthContext, AUTH_EXPIRED_EVENT, SESSION_KEY } from './authContext';
import { getJSON, removeItem, setJSON } from '../utils/storage.js';
import { useContext } from 'react';
import { ToastContext } from './ToastContext.js';
import { addRegisteredCustomer, isCustomerClosed, subscribeCustomers } from '../utils/customerStore';

function readSession() {
  return getJSON(SESSION_KEY, null);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [expiredUser, setExpiredUser] = useState(null);
  const { toast } = useContext(ToastContext);

  useEffect(() => {
    function readOtherTab(event) {
      if (event.key !== SESSION_KEY && event.key !== null) return;
      setSession(readSession());
      setExpiredUser(null);
      setSessionExpired(false);
    }
    window.addEventListener('storage', readOtherTab);
    return () => window.removeEventListener('storage', readOtherTab);
  }, []);

  useEffect(() => {
    const expire = () => {
      const previous = readSession();
      if (previous?.user) setExpiredUser(previous.user);
      removeItem(SESSION_KEY);
      setSession(null);
      setSessionExpired(true);
      toast('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expire);
  }, [toast]);

  useEffect(() => {
    if (!session?.user) return;
    function checkStatus() {
      if (!isCustomerClosed(session.user)) return;
      // A different tab may already have signed in as the administrator.
      if (readSession()?.token === session.token) removeItem(SESSION_KEY);
      setSession(null);
      setExpiredUser(null);
      toast('Tài khoản đã được quản trị viên đóng.');
    }
    checkStatus();
    return subscribeCustomers(checkStatus);
  }, [session, toast]);

  const syncCustomerProfile = useCallback((token, profile) => {
    const current = readSession();
    if (!token || current?.token !== token || isCustomerClosed(current.user)) return;
    const previous = current.user;
    const user = { ...previous, username: previous.username || previous.email || previous.phone };
    for (const field of ['fullName', 'displayName', 'avatarUrl', 'email', 'phone']) {
      if (Object.hasOwn(profile, field)) user[field] = profile[field];
    }
    if (user.fullName) user.name = user.fullName;
    const next = { ...current, user };
    if (Object.keys(user).some(key => user[key] !== previous[key]) && setJSON(SESSION_KEY, next)) {
      setSession(next);
    }
    addRegisteredCustomer(user, previous);
  }, []);

  function signIn(nextSession) {
    if (isCustomerClosed(nextSession.user)) {
      throw Object.assign(new Error('Tài khoản đã được quản trị viên đóng.'), { status: 403 });
    }
    setExpiredUser(null);
    setJSON(SESSION_KEY, nextSession);
    setSession(nextSession);
    setSessionExpired(false);
  }

  function signOut() {
    setExpiredUser(null);
    setSessionExpired(false);
    removeItem(SESSION_KEY);
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, signIn, signOut, sessionExpired, expiredUser, syncCustomerProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
