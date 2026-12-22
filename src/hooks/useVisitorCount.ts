import { useCallback, useEffect, useState } from 'react';

const COUNTER_KEY = 'ilhamify-o1-tamim311mbt-visits';
const SESSION_FLAG_KEY = 'ilhamify_visit_counted_v1';
const DAILY_HIT_DATE_KEY = 'ilhamify_visit_counted_date_v1';
const LAST_COUNT_CACHE_KEY = 'ilhamify_last_visitor_count_v1';
export const OWNER_EXCLUDE_STORAGE_KEY = 'ilhamify_exclude_owner_hits_v1';
const OWNER_EXCLUDE_EVENT = 'ilhamify:owner-exclude-changed';

export type VisitorCountStatus = 'loading' | 'ready' | 'unavailable';

interface VisitorCountState {
  count: number | null;
  status: VisitorCountStatus;
  isOwnerExcluded: boolean;
  countedThisDay: boolean;
  setOwnerExcluded: (excluded: boolean) => void;
}

// React StrictMode ডাবল-মাউন্ট বা একই লোডে ডুপ্লিকেট হিট আটকাতে মডিউল-লেভেল ফ্ল্যাগ
let hitAttemptedThisLoad = false;

function getTodayLocalKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function readOwnerExcludedFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(OWNER_EXCLUDE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeOwnerExcludedFlag(excluded: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (excluded) {
      localStorage.setItem(OWNER_EXCLUDE_STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(OWNER_EXCLUDE_STORAGE_KEY);
    }
  } catch {
    // স্টোরেজ ত্রুটি উপেক্ষা করুন
  }
  window.dispatchEvent(
    new CustomEvent<boolean>(OWNER_EXCLUDE_EVENT, { detail: excluded })
  );
}

function syncOwnerFlagFromHash(): boolean | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.trim().toLowerCase();
  if (hash === '#owner' || hash === '#owner=1' || hash === '#owner=true') {
    writeOwnerExcludedFlag(true);
    return true;
  }
  if (hash === '#owner=0' || hash === '#owner=off' || hash === '#owner=false') {
    writeOwnerExcludedFlag(false);
    return false;
  }
  return null;
}

function hasAlreadyCountedTodayOrSession(): boolean {
  if (hitAttemptedThisLoad) return true;
  const todayKey = getTodayLocalKey();
  try {
    if (sessionStorage.getItem(SESSION_FLAG_KEY) === '1') {
      return true;
    }
  } catch {
    // সেশন স্টোরেজ ত্রুটি উপেক্ষা করুন
  }
  try {
    if (localStorage.getItem(DAILY_HIT_DATE_KEY) === todayKey) {
      return true;
    }
  } catch {
    // লোকাল স্টোরেজ ত্রুটি উপেক্ষা করুন
  }
  return false;
}

function markCountedTodayAndSession(): void {
  const todayKey = getTodayLocalKey();
  try {
    sessionStorage.setItem(SESSION_FLAG_KEY, '1');
  } catch {
    // সেশন স্টোরেজ ত্রুটি উপেক্ষা করুন
  }
  try {
    localStorage.setItem(DAILY_HIT_DATE_KEY, todayKey);
  } catch {
    // লোকাল স্টোরেজ ত্রুটি উপেক্ষা করুন
  }
}

function readCachedCount(): number | null {
  try {
    const raw = localStorage.getItem(LAST_COUNT_CACHE_KEY);
    if (!raw) return null;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function useVisitorCount(): VisitorCountState {
  const [isOwnerExcluded, setIsOwnerExcludedState] = useState<boolean>(() => {
    const fromHash = syncOwnerFlagFromHash();
    return fromHash ?? readOwnerExcludedFlag();
  });

  const [state, setState] = useState<{
    count: number | null;
    status: VisitorCountStatus;
    countedThisDay: boolean;
  }>({
    count: null,
    status: 'loading',
    countedThisDay: hasAlreadyCountedTodayOrSession(),
  });

  const setOwnerExcluded = useCallback((excluded: boolean) => {
    writeOwnerExcludedFlag(excluded);
    setIsOwnerExcludedState(excluded);
  }, []);

  // URL #owner হ্যাশ পরিবর্তন ও অন্য ট্যাব/কম্পোনেন্ট থেকে আসা ফ্ল্যাগ সিঙ্ক রাখুন
  useEffect(() => {
    const handleHashChange = () => {
      const fromHash = syncOwnerFlagFromHash();
      if (fromHash !== null) {
        setIsOwnerExcludedState(fromHash);
      }
    };

    const handleCustomToggle = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setIsOwnerExcludedState(custom.detail);
      } else {
        setIsOwnerExcludedState(readOwnerExcludedFlag());
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === OWNER_EXCLUDE_STORAGE_KEY) {
        setIsOwnerExcludedState(event.newValue === '1');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener(OWNER_EXCLUDE_EVENT, handleCustomToggle);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener(OWNER_EXCLUDE_EVENT, handleCustomToggle);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    const fetchCount = async () => {
      const fromHash = syncOwnerFlagFromHash();
      const ownerExcludedNow = fromHash ?? readOwnerExcludedFlag();
      const skipIncrement = ownerExcludedNow || hasAlreadyCountedTodayOrSession();

      if (!skipIncrement) {
        hitAttemptedThisLoad = true;
      }

      const mode = skipIncrement ? 'get' : 'hit';
      const endpoint = `https://countapi.mileshilliard.com/api/v1/${mode}/${COUNTER_KEY}`;

      try {
        const res = await fetch(endpoint, {
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as { value?: number | string };
        const parsed =
          typeof data.value === 'number'
            ? data.value
            : typeof data.value === 'string'
            ? parseInt(data.value, 10)
            : NaN;

        if (!Number.isFinite(parsed) || parsed < 0) {
          throw new Error('Invalid count value');
        }

        if (!skipIncrement) {
          markCountedTodayAndSession();
        }

        try {
          localStorage.setItem(LAST_COUNT_CACHE_KEY, String(parsed));
        } catch {
          // লোকাল স্টোরেজ ত্রুটি উপেক্ষা করুন
        }

        setState({
          count: parsed,
          status: 'ready',
          countedThisDay: hasAlreadyCountedTodayOrSession(),
        });
      } catch {
        const cached = readCachedCount();
        setState(
          cached !== null
            ? {
                count: cached,
                status: 'ready',
                countedThisDay: hasAlreadyCountedTodayOrSession(),
              }
            : {
                count: null,
                status: 'unavailable',
                countedThisDay: hasAlreadyCountedTodayOrSession(),
              }
        );
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    fetchCount();

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  return {
    ...state,
    isOwnerExcluded,
    setOwnerExcluded,
  };
}
