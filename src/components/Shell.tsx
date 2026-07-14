import { Link, NavLink, useLocation } from "react-router-dom";
import { useApp } from "../state/AppState";
import { Icon, type IconName } from "./icons";
import { IconButton } from "./ui";

export function Logo({ size = 38 }: { size?: number }) {
  return (
    <span className="flex items-center gap-3">
      <span
        className="grid shrink-0 place-items-center rounded-full border border-ink-900 bg-saffron-400 text-ink-950 shadow-[2px_2px_0_#17242c] dark:border-saffron-300 dark:shadow-[2px_2px_0_#f9c54b]"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <span className="font-display text-lg font-bold leading-none">ज</span>
      </span>
      <span>
        <span className="block font-display text-[21px] font-bold leading-none tracking-[-0.02em] text-ink-900 dark:text-white">
          JanKharch
        </span>
        <span className="mt-1 block text-[8px] font-extrabold uppercase tracking-[0.2em] text-ink-500 dark:text-ink-400">
          Bengaluru public ledger
        </span>
      </span>
    </span>
  );
}

const NAV = [
  { to: "/feed", label: "City feed", icon: "compass" as IconName },
  { to: "/map", label: "Ward map", icon: "layers" as IconName },
  { to: "/search", label: "Find records", icon: "search" as IconName },
  { to: "/notifications", label: "Watchlist", icon: "bell" as IconName },
  { to: "/profile", label: "Profile", icon: "user" as IconName },
];

export function Navbar() {
  const { dark, toggleDark, highContrast, toggleContrast, setPaletteOpen, location } = useApp();
  const { pathname } = useLocation();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink-900/15 bg-[#fffdf8]/95 backdrop-blur-xl dark:border-white/10 dark:bg-ink-950/95">
      <div className="border-b border-ink-200/70 bg-ink-900 px-4 py-1.5 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-white dark:bg-saffron-400 dark:text-ink-950">
        Independent civic prototype · Data shown is illustrative and must be checked against official records
      </div>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="JanKharch home" className="flex min-h-11 shrink-0 items-center">
          <Logo />
        </Link>

        <nav className="ml-5 hidden h-full items-center gap-1 lg:flex" aria-label="Primary navigation">
          {NAV.slice(0, 3).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex h-full items-center px-3 text-[13px] font-bold transition-colors ${
                  isActive
                    ? "text-royal-700 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:bg-saffron-500 dark:text-white"
                    : "text-ink-600 hover:text-ink-950 dark:text-ink-300 dark:hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={() => setPaletteOpen(true)}
          className="ml-auto hidden min-h-11 w-72 items-center gap-3 border-b border-ink-400 bg-transparent px-1 text-left text-[13px] text-ink-500 transition hover:border-royal-700 hover:text-ink-800 dark:border-ink-600 dark:text-ink-400 dark:hover:border-white sm:flex"
          aria-label="Search public records"
        >
          <Icon name="search" size={16} />
          <span className="flex-1">Search tender, ward, contractor…</span>
          <kbd className="text-[10px] font-bold">Ctrl K</kbd>
        </button>

        <div className="flex items-center gap-1">
          <IconButton name="search" label="Search" className="sm:hidden" onClick={() => setPaletteOpen(true)} />
          {location ? (
            <Link
              to="/onboarding"
              className="hidden min-h-11 items-center gap-2 border-l border-ink-200 px-3 text-[12px] font-bold text-ink-700 hover:text-royal-700 dark:border-ink-800 dark:text-ink-200 xl:flex"
            >
              <Icon name="mapPin" size={14} className="text-saffron-600" />
              <span><span className="block text-[9px] uppercase tracking-wider text-ink-400">Watching</span>{location.name}</span>
            </Link>
          ) : null}
          <IconButton name="contrast" label={highContrast ? "Disable high contrast" : "Enable high contrast"} active={highContrast} onClick={toggleContrast} />
          <IconButton name={dark ? "sun" : "moon"} label={dark ? "Use light theme" : "Use dark theme"} onClick={toggleDark} />
          {pathname === "/" ? (
            <Link to="/onboarding" className="ml-1 hidden min-h-11 items-center bg-ink-900 px-4 text-[12px] font-extrabold uppercase tracking-wider text-white transition hover:bg-royal-800 dark:bg-saffron-400 dark:text-ink-950 sm:flex">
              Track my ward
            </Link>
          ) : (
            <NavLink to="/notifications" aria-label="Open watchlist" className="relative ml-1 hidden h-11 w-11 items-center justify-center border border-ink-300 text-ink-700 hover:bg-ink-100 dark:border-ink-700 dark:text-ink-200 dark:hover:bg-ink-800 md:flex">
              <Icon name="bell" size={17} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-saffron-500 ring-2 ring-[#fffdf8] dark:ring-ink-950" />
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-300 bg-[#fffdf8]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-ink-700 dark:bg-ink-950/96 md:hidden" aria-label="Mobile navigation">
      <div className="grid grid-cols-5">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[9px] font-extrabold uppercase tracking-wide ${isActive ? "text-royal-700 dark:text-saffron-300" : "text-ink-500 dark:text-ink-400"}`}
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute inset-x-5 top-0 h-[3px] bg-saffron-500" />}
                <Icon name={item.icon} size={19} strokeWidth={isActive ? 2.5 : 2} />
                {item.label.split(" ")[0]}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t-4 border-ink-900 bg-[#fffdf8] dark:border-saffron-400 dark:bg-ink-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-sm font-display text-xl leading-snug text-ink-800 dark:text-ink-100">
              Public money should be public knowledge.
            </p>
            <p className="mt-3 max-w-md text-[12px] leading-relaxed text-ink-500 dark:text-ink-400">
              A citizen-first prototype translating Bengaluru expenditure records into location-aware, verifiable stories.
            </p>
          </div>
          <nav aria-label="Explore">
            <p className="data-label mb-4">Explore the ledger</p>
            <ul className="space-y-3 text-sm font-semibold text-ink-700 dark:text-ink-300">
              <li><Link to="/feed" className="hover:text-royal-700">Latest spending</Link></li>
              <li><Link to="/map" className="hover:text-royal-700">Ward map</Link></li>
              <li><Link to="/search" className="hover:text-royal-700">Search records</Link></li>
              <li><Link to="/admin" className="hover:text-royal-700">Data desk</Link></li>
            </ul>
          </nav>
          <div>
            <p className="data-label mb-4">Source principle</p>
            <p className="text-[12px] leading-relaxed text-ink-500 dark:text-ink-400">
              Every claim should lead back to a tender, work order, budget line, payment record, or completion certificate.
            </p>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-ink-300 pt-5 text-[10px] font-bold uppercase tracking-wider text-ink-500 dark:border-ink-700 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 JanKharch · Bengaluru MVP · Illustrative demo data</p>
          <a href="https://deerflow.tech" target="_blank" rel="noreferrer" className="transition hover:text-royal-700">Created By Deerflow ↗</a>
        </div>
      </div>
    </footer>
  );
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[95] -translate-x-1/2 md:bottom-8" role="status" aria-live="polite">
      <div className="border border-saffron-300 bg-ink-900 px-4 py-3 text-[13px] font-semibold text-white shadow-pop dark:bg-saffron-300 dark:text-ink-950">
        {toast}
      </div>
    </div>
  );
}
