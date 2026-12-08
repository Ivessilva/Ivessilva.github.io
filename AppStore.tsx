import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { emptyDay } from '@/lib/calc';
import { newProfile } from '@/lib/constants';
import { keyOf } from '@/lib/format';
import type { Day, Days, Profile } from '@/lib/types';

const PROFILE_KEY = 'tim.profile';
const DAY_PREFIX = 'tim.day-';

interface Toast { text: string; undo?: () => void }

interface Store {
  ready: boolean;
  profile: Profile | null;
  days: Days;
  now: number; // atualizado a cada segundo
  toast: Toast | null;
  setProfile: (p: Profile) => void;
  updateProfile: (fn: (p: Profile) => void) => void;
  updateDay: (key: string, fn: (d: Day) => void) => void;
  showToast: (text: string, undo?: () => void) => void;
  dismissToast: () => void;
  resetToday: () => void;
  resetAll: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [days, setDays] = useState<Days>({});
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Carrega tudo do aparelho uma vez
  useEffect(() => {
    (async () => {
      try {
        const keys = await AsyncStorage.getAllKeys();
        const pairs = await AsyncStorage.multiGet(keys.filter(k => k === PROFILE_KEY || k.startsWith(DAY_PREFIX)));
        const loaded: Days = {};
        let p: Profile | null = null;
        for (const [k, v] of pairs) {
          if (!v) continue;
          try {
            const parsed = JSON.parse(v);
            if (k === PROFILE_KEY) p = { ...newProfile(), ...parsed };
            else loaded[k.slice(DAY_PREFIX.length)] = { ...emptyDay(), ...parsed };
          } catch { /* registro corrompido: ignora */ }
        }
        setProfileState(p);
        setDays(loaded);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const setProfile = useCallback((p: Profile) => {
    setProfileState(p);
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(p)).catch(() => {});
  }, []);

  const updateProfile = useCallback((fn: (p: Profile) => void) => {
    setProfileState(prev => {
      const next = clone(prev ?? newProfile());
      fn(next);
      AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const updateDay = useCallback((key: string, fn: (d: Day) => void) => {
    setDays(prev => {
      const d = clone(prev[key] ?? emptyDay());
      fn(d);
      AsyncStorage.setItem(DAY_PREFIX + key, JSON.stringify(d)).catch(() => {});
      return { ...prev, [key]: d };
    });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);
  const showToast = useCallback((text: string, undo?: () => void) => {
    setToast({ text, undo });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const resetToday = useCallback(() => {
    const k = keyOf(new Date());
    setDays(prev => ({ ...prev, [k]: emptyDay() }));
    AsyncStorage.setItem(DAY_PREFIX + k, JSON.stringify(emptyDay())).catch(() => {});
  }, []);

  const resetAll = useCallback(async () => {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter(k => k === PROFILE_KEY || k.startsWith(DAY_PREFIX)));
    setDays({});
    setProfileState(null);
  }, []);

  const value = useMemo<Store>(() => ({ ready, profile, days, now, toast, setProfile, updateProfile, updateDay, showToast, dismissToast, resetToday, resetAll }),
    [ready, profile, days, now, toast, setProfile, updateProfile, updateDay, showToast, dismissToast, resetToday, resetAll]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fora do AppStoreProvider');
  return s;
}

/** Perfil garantido (as telas do app só aparecem depois do cadastro). */
export function useProfile() {
  const s = useStore();
  return s.profile ?? newProfile();
}
