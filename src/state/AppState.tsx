import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AREAS, type Area } from "../data/mock";

export interface NotificationPrefs {
  newProjects: boolean;
  budgetApprovals: boolean;
  tenderPublication: boolean;
  paymentRelease: boolean;
  projectCompletion: boolean;
  projectDelays: boolean;
}

interface AppState {
  dark: boolean;
  toggleDark: () => void;
  highContrast: boolean;
  toggleContrast: () => void;
  location: Area | null;
  setLocation: (a: Area | null) => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  followedAreas: string[];
  toggleFollowArea: (name: string) => void;
  prefs: NotificationPrefs;
  setPref: (k: keyof NotificationPrefs, v: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );
  const [highContrast, setHighContrast] = useState(
    () => document.documentElement.getAttribute("data-contrast") === "high",
  );
  const [location, setLocationState] = useState<Area | null>(() => {
    const name = load<string | null>("jk-location", null);
    return AREAS.find((a) => a.name === name) ?? null;
  });
  const [saved, setSaved] = useState<string[]>(() => load("jk-saved", []));
  const [followedAreas, setFollowed] = useState<string[]>(() =>
    load("jk-followed", []),
  );
  const [prefs, setPrefs] = useState<NotificationPrefs>(() =>
    load("jk-prefs", {
      newProjects: true,
      budgetApprovals: true,
      tenderPublication: false,
      paymentRelease: true,
      projectCompletion: true,
      projectDelays: true,
    }),
  );
  const [toast, setToast] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const toggleDark = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("jk-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  const toggleContrast = useCallback(() => {
    setHighContrast((c) => {
      const next = !c;
      if (next) document.documentElement.setAttribute("data-contrast", "high");
      else document.documentElement.removeAttribute("data-contrast");
      localStorage.setItem("jk-contrast", next ? "high" : "normal");
      return next;
    });
  }, []);

  const setLocation = useCallback((a: Area | null) => {
    setLocationState(a);
    localStorage.setItem("jk-location", JSON.stringify(a?.name ?? null));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout((showToast as any)._t);
    (showToast as any)._t = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const toggleSaved = useCallback(
    (id: string) => {
      setSaved((s) => {
        const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
        localStorage.setItem("jk-saved", JSON.stringify(next));
        showToast(s.includes(id) ? "Removed from saved" : "Saved to your profile");
        return next;
      });
    },
    [showToast],
  );

  const toggleFollowArea = useCallback(
    (name: string) => {
      setFollowed((s) => {
        const next = s.includes(name) ? s.filter((x) => x !== name) : [...s, name];
        localStorage.setItem("jk-followed", JSON.stringify(next));
        showToast(s.includes(name) ? `Unfollowed ${name}` : `Following ${name}`);
        return next;
      });
    },
    [showToast],
  );

  const setPref = useCallback((k: keyof NotificationPrefs, v: boolean) => {
    setPrefs((p) => {
      const next = { ...p, [k]: v };
      localStorage.setItem("jk-prefs", JSON.stringify(next));
      return next;
    });
  }, []);

  // Global ⌘K / Ctrl+K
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
    () => ({
      dark,
      toggleDark,
      highContrast,
      toggleContrast,
      location,
      setLocation,
      saved,
      toggleSaved,
      followedAreas,
      toggleFollowArea,
      prefs,
      setPref,
      toast,
      showToast,
      paletteOpen,
      setPaletteOpen,
    }),
    [dark, highContrast, location, saved, followedAreas, prefs, toast, paletteOpen,
     toggleDark, toggleContrast, setLocation, toggleSaved, toggleFollowArea, setPref, showToast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside provider");
  return v;
}
