import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

interface AppState {
  dark: boolean;
  toggleDark: () => void;
  highContrast: boolean;
  toggleContrast: () => void;
  /** ward key, e.g. "198:112" */
  homeWard: string | null;
  setHomeWard: (key: string | null) => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  followed: string[];
  toggleFollow: (key: string, label?: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

// v2 keys: the mock-data era stored area names that no longer mean anything.
const K = { home: "jk2-home", saved: "jk2-saved", followed: "jk2-followed" };

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function store(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [highContrast, setHighContrast] = useState(() => document.documentElement.getAttribute("data-contrast") === "high");
  const [homeWard, setHome] = useState<string | null>(() => load(K.home, null));
  const [saved, setSaved] = useState<string[]>(() => load(K.saved, []));
  const [followed, setFollowed] = useState<string[]>(() => load(K.followed, []));
  const [toast, setToast] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const toastTimer = useRef<number>();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const toggleDark = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      try { localStorage.setItem("jk-theme", next ? "dark" : "light"); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const toggleContrast = useCallback(() => {
    setHighContrast((c) => {
      const next = !c;
      if (next) document.documentElement.setAttribute("data-contrast", "high");
      else document.documentElement.removeAttribute("data-contrast");
      try { localStorage.setItem("jk-contrast", next ? "high" : "normal"); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const setHomeWard = useCallback((key: string | null) => {
    setHome(key);
    store(K.home, key);
  }, []);

  const toggleSaved = useCallback((id: string) => {
    setSaved((s) => {
      const had = s.includes(id);
      const next = had ? s.filter((x) => x !== id) : [...s, id];
      store(K.saved, next);
      showToast(had ? "Removed from your watchlist" : "Entry kept in your watchlist");
      return next;
    });
  }, [showToast]);

  const toggleFollow = useCallback((key: string, label?: string) => {
    setFollowed((s) => {
      const had = s.includes(key);
      const next = had ? s.filter((x) => x !== key) : [...s, key];
      store(K.followed, next);
      showToast(had ? `Stopped watching ${label ?? "ward"}` : `Watching ${label ?? "ward"}`);
      return next;
    });
  }, [showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(
    () => ({ dark, toggleDark, highContrast, toggleContrast, homeWard, setHomeWard, saved, toggleSaved, followed, toggleFollow, toast, showToast, paletteOpen, setPaletteOpen }),
    [dark, toggleDark, highContrast, toggleContrast, homeWard, setHomeWard, saved, toggleSaved, followed, toggleFollow, toast, showToast, paletteOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside provider");
  return v;
}
