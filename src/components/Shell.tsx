import { Link, NavLink, useLocation } from "react-router-dom";
import { useApp } from "../state/AppState";
import { Icon, type IconName } from "./icons";
import { IconButton } from "./ui";

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" className="fill-royal-600" />
        <path d="M9 22.5c2 1.4 4.5 1.4 6-.5V9h4v13c0 3-2.5 5-6 5-2.2 0-4.4-.8-6-2.2l2-2.3z" fill="white" />
        <circle cx="22.5" cy="10.5" r="2.5" className="fill-gold-400" />
      </svg>
      <span className="text-[19px] font-extrabold tracking-tight text-ink-900 dark:text-white">
        Jan<span className="text-royal-600 dark:text-royal-400">Kharch</span>
      </span>
    </span>
  );
}

const NAV = [
  { to: "/feed", label: "Feed", icon: "compass" as IconName },
  { to: "/map", label: "Map", icon: "layers" as IconName },
  { to: "/search", label: "Search", icon: "search" as IconName },
  { to: "/notifications", label: "Alerts", icon: "bell" as IconName },
  { to: "/profile", label: "Profile", icon: "user" as IconName },
];

export function Navbar() {
  const { dark, toggleDark, highContrast, toggleContrast, setPaletteOpen, location } = useApp();
  const { pathname } = useLocation();
  const onLanding = pathname === "/";

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="glass-strong border-b border-ink-100/70 dark:border-ink-800/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" aria-label="JanKharch home" className="shrink-0">
            <Logo />
          </Link>

          {/* Desktop nav */}
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV.slice(0, 2).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-[14px] font-medium transition-colors ${
                    isActive
                      ? "bg-royal-50 text-royal-700 dark:bg-royal-950/60 dark:text-royal-300"
                      : "text-ink-500 hover:text-ink-900 dark:text-ink-400 dark:hover:text-white"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-[14px] font-medium transition-colors ${
                  isActive
                    ? "bg-royal-50 text-royal-700 dark:bg-royal-950/60 dark:text-royal-300"
                    : "text-ink-500 hover:text-ink-900 dark:text-ink-400 dark:hover:text-white"
                }`
              }
            >
              Admin
            </NavLink>
          </nav>

          {/* Search trigger */}
          <button
            onClick={() => setPaletteOpen(true)}
            className="ml-auto hidden w-72 items-center gap-2.5 rounded-xl border border-ink-200 bg-white/70 px-3.5 py-2 text-left text-[13.5px] text-ink-400 transition-all hover:border-royal-300 hover:shadow-soft dark:border-ink-700 dark:bg-ink-900/70 dark:hover:border-royal-700 sm:flex"
            aria-label="Open search (Ctrl+K)"
          >
            <Icon name="search" size={15} />
            <span className="flex-1">Search projects, wards…</span>
            <kbd className="rounded-md border border-ink-200 px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-400 dark:border-ink-700">
              ⌘K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-1 sm:ml-2">
            <IconButton
              name="search"
              label="Search"
              className="sm:hidden"
              onClick={() => setPaletteOpen(true)}
            />
            {location && (
              <Link
                to="/onboarding"
                className="hidden items-center gap-1.5 rounded-xl bg-civic-50 px-3 py-2 text-[13px] font-semibold text-civic-700 transition hover:bg-civic-100 dark:bg-civic-950/60 dark:text-civic-300 dark:hover:bg-civic-950 lg:flex"
              >
                <Icon name="mapPin" size={14} />
                {location.name}
              </Link>
            )}
            <IconButton
              name="contrast"
              label={highContrast ? "Disable high contrast" : "Enable high contrast"}
              active={highContrast}
              onClick={toggleContrast}
            />
            <IconButton
              name={dark ? "sun" : "moon"}
              label={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleDark}
            />
            <NavLink to="/notifications" className="relative hidden md:block">
              {({ isActive }) => (
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${isActive ? "bg-royal-600 text-white" : "text-ink-500 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-ink-800"}`}>
                  <Icon name="bell" size={17} />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-ink-925" />
                </span>
              )}
            </NavLink>
            {onLanding ? (
              <Link
                to="/onboarding"
                className="ml-1 hidden rounded-xl bg-royal-600 px-4 py-2 text-[13.5px] font-semibold text-white shadow-soft transition hover:bg-royal-700 hover:shadow-glow-royal sm:block"
              >
                Get Started
              </Link>
            ) : (
              <NavLink to="/profile" className="ml-1 hidden md:block" aria-label="Profile">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-royal-500 to-civic-600 text-[13px] font-bold text-white">
                  T
                </span>
              </NavLink>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-100/70 pb-[env(safe-area-inset-bottom)] glass-strong dark:border-ink-800/70 md:hidden"
      aria-label="Mobile"
    >
      <div className="grid grid-cols-5">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold transition-colors ${
                isActive
                  ? "text-royal-600 dark:text-royal-400"
                  : "text-ink-400 dark:text-ink-500"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon name={n.icon} size={20} strokeWidth={isActive ? 2.4 : 2} />
                {n.label}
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
    <footer className="mt-24 border-t border-ink-100 bg-white dark:border-ink-800 dark:bg-ink-925">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-ink-500 dark:text-ink-400">
              India's public money operating system. Every rupee, from budget
              line to completion certificate — visible to every citizen.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-civic-50 px-3 py-1 text-[12px] font-semibold text-civic-700 dark:bg-civic-950/60 dark:text-civic-300">
              <Icon name="shield" size={12} /> Built on public records
            </p>
          </div>
          {[
            {
              h: "Platform",
              links: [
                ["Spending Feed", "/feed"],
                ["City Map", "/map"],
                ["Search", "/search"],
                ["Alerts", "/notifications"],
              ],
            },
            {
              h: "Data",
              links: [
                ["Departments", "/search?q=BBMP"],
                ["Contractors", "/search?q=construction"],
                ["Wards", "/search?q=ward"],
                ["Admin Console", "/admin"],
              ],
            },
            {
              h: "Company",
              links: [
                ["About JanKharch", "/"],
                ["Methodology", "/"],
                ["Data Sources", "/"],
                ["Contact", "/"],
              ],
            },
          ].map((col) => (
            <nav key={col.h} aria-label={col.h}>
              <p className="label-caps mb-4">{col.h}</p>
              <ul className="space-y-2.5">
                {col.links.map(([label, to]) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-[13.5px] text-ink-500 transition-colors hover:text-royal-600 dark:text-ink-400 dark:hover:text-royal-400"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ink-100 pt-6 text-[12.5px] text-ink-400 dark:border-ink-800 dark:text-ink-500 sm:flex-row sm:items-center">
          <p>© 2026 JanKharch Civic Technologies · Made with 🇮🇳 in Bengaluru</p>
          <p>Data shown is illustrative demo data, not live government records.</p>
        </div>
      </div>
    </footer>
  );
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[95] -translate-x-1/2 md:bottom-8">
      <div className="animate-scale-in rounded-xl bg-ink-900 px-4 py-2.5 text-[13.5px] font-medium text-white shadow-pop dark:bg-white dark:text-ink-900">
        {toast}
      </div>
    </div>
  );
}
