import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { auth } from './supabase';
import * as api from './api';

const SessionContext = createContext(null);

/**
 * Signed-in member, login modal, shortlist and unread counts — shared app state.
 * requireAuth(reason) opens the OTP sheet and resolves true once signed in.
 */
export function SessionProvider({ children }) {
  const [user, setUser] = useState(auth.user);
  const [profile, setProfile] = useState(null);
  const [login, setLogin] = useState(null); // { reason, resolve }
  const [shortlist, setShortlist] = useState(() => new Set());
  const [counts, setCounts] = useState({ chats: 0, notifications: 0 });
  const pending = useRef([]);

  useEffect(() => auth.onChange((s) => setUser(s?.user || null)), []);

  const refreshProfile = useCallback(async () => {
    if (!auth.uid) {
      setProfile(null);
      return null;
    }
    try {
      const p = await api.myProfile();
      setProfile(p || { id: auth.uid, name: '' });
      return p;
    } catch {
      return null;
    }
  }, []);

  const refreshShortlist = useCallback(async () => {
    if (!auth.uid) {
      setShortlist(new Set());
      return;
    }
    try {
      setShortlist(new Set(await api.shortlistIds()));
    } catch {
      /* keep old */
    }
  }, []);

  const refreshCounts = useCallback(async () => {
    if (!auth.uid) {
      setCounts({ chats: 0, notifications: 0 });
      return;
    }
    try {
      const [rows, unread] = await Promise.all([api.inbox(), api.unreadNotifications()]);
      setCounts({ chats: rows.reduce((n, r) => n + (Number(r.unread) || 0), 0), notifications: unread || 0 });
    } catch {
      /* counts are optional */
    }
  }, []);

  const userId = user?.id;
  useEffect(() => {
    refreshProfile();
    refreshShortlist();
    refreshCounts();
    if (!userId) return undefined;
    const t = setInterval(refreshCounts, 30000);
    return () => clearInterval(t);
  }, [userId, refreshProfile, refreshShortlist, refreshCounts]);

  const requireAuth = useCallback(
    (reason) =>
      new Promise((resolve) => {
        if (auth.uid) {
          resolve(true);
          return;
        }
        pending.current.push(resolve);
        setLogin({ reason: reason || 'Sign in to continue' });
      }),
    [],
  );

  const finishLogin = useCallback((ok) => {
    setLogin(null);
    const list = pending.current;
    pending.current = [];
    list.forEach((r) => r(ok));
  }, []);

  const toggleShortlist = useCallback(
    async (id) => {
      if (!(await requireAuth('Sign in to shortlist properties'))) return null;
      const on = !shortlist.has(id);
      setShortlist((s) => {
        const next = new Set(s);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
      try {
        await api.setShortlisted(id, on);
        return on;
      } catch (e) {
        refreshShortlist();
        throw e;
      }
    },
    [requireAuth, shortlist, refreshShortlist],
  );

  const signOut = useCallback(async () => {
    await auth.signOut();
    setProfile(null);
  }, []);

  const value = {
    user, uid: user?.id || null, profile, refreshProfile, login, requireAuth, finishLogin,
    shortlist, toggleShortlist, refreshShortlist, counts, refreshCounts, signOut,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
