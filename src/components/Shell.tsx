import { Link, NavLink } from "react-router-dom";
import { useApp } from "../state/AppState";
import { useBrief } from "../data/store";
import { fmtDate } from "../lib/format";
import { Icon, type IconName } from "./icons";
import { SealMark } from "./ui";

/** Height of the fixed header (strip 26px + bar 58px). Keep in sync with App/main padding. */
export const HEADER_PX = 84;

export function Wordmark() {
  return (
    <span className="flex items-center gap-3">
      <SealMark />
      <span className="leading-none">
        <span className="block text-[22px] font-medium tracking-[-0.01em]">JanKharch</span>
        <span className="folio mt-1 block !text-[9px]">Bengaluru public ledger</span>
      </span>
    </span>
  );
}

const NAV: { to: string; label: string; short: string; icon: IconName }[] = [
  { to: "/area", label: "My area", short: "Area", icon: "home" },
  { to: "/city", label: "Bengaluru", short: "City", icon: "trendingUp" },
  { to: "/ledger", label: "Ledger", short: "Ledger", icon: "file" },
  { to: "/map", label: "Map", short: "Map", icon: "layers" },
  { to: "/search", label: "Search", short: "Search", icon: "search" },
  { to: "/watchlist", label: "Watchlist", short: "Watch", icon: "bookmark" },
  { to: "/data", label: "Data desk", short: "Data", icon: "shield" },
];

function SourceStrip() {
  const s = useBrief();
  const text =
    s.status === "ready"
      ? `Published BBMP/GBA payment records, FY ${s.summary.fys[0]} to ${s.summary.fys[s.summary.fys.length - 1]} · compiled ${fmtDate(s.meta.builtAt.slice(0, 10))} · not an official government site`
      : "Independent civic ledger · not an official government site";
  return (
    <div className="flex h-[26px] items-center justify-center border-b border-rule bg-ink px-4 text-paper">
      <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em]">{text}</p>
    </div>
  );
}

export function Navbar() {
  const { dark, toggleDark, highContrast, toggleContrast, setPaletteOpen } = useApp();
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-paper/95 backdrop-blur-sm">
      <SourceStrip />
      <div className="border-b border-ink">
        <div className="mx-auto flex h-[58px] max-w-page items-center gap-6 px-5 sm:px-8">
          <Link to="/" aria-label="JanKharch, front page" className="shrink-0">
            <Wordmark />
          </Link>

          <nav className="ml-4 hidden h-full items-stretch md:flex" aria-label="Primary">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `relative flex items-center px-3 font-mono text-[11.5px] uppercase tracking-[0.12em] transition-colors ${
                    isActive ? "text-ink after:absolute after:inset-x-3 after:bottom-[-1px] after:h-[2px] after:bg-sindoor" : "text-ink3 hover:text-ink"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden min-h-11 items-center gap-3 px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink3 transition-colors hover:text-ink lg:flex"
              aria-label="Search the ledger (Ctrl+K)"
            >
              <Icon name="search" size={15} />
              <span>Find a record</span>
              <kbd className="border border-rule px-1.5 py-0.5 text-[10px] normal-case tracking-normal">Ctrl K</kbd>
            </button>
            <button onClick={() => setPaletteOpen(true)} aria-label="Search the ledger" className="grid h-11 w-11 place-items-center text-ink2 hover:text-ink lg:hidden">
              <Icon name="search" size={17} />
            </button>
            <button onClick={toggleContrast} aria-pressed={highContrast} aria-label={highContrast ? "Turn off high contrast" : "Turn on high contrast"} title="High contrast" className={`grid h-11 w-11 place-items-center transition-colors ${highContrast ? "text-sindoor" : "text-ink2 hover:text-ink"}`}>
              <Icon name="contrast" size={17} />
            </button>
            <button onClick={toggleDark} aria-label={dark ? "Use light paper" : "Use dark paper"} title={dark ? "Light paper" : "Dark paper"} className="grid h-11 w-11 place-items-center text-ink2 transition-colors hover:text-ink">
              <Icon name={dark ? "sun" : "moon"} size={17} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-ink bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden" aria-label="Mobile">
      <div className="grid grid-cols-7">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) => `relative flex min-h-[58px] flex-col items-center justify-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.08em] ${isActive ? "text-ink" : "text-ink3"}`}
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute inset-x-5 top-0 h-[2px] bg-sindoor" />}
                <Icon name={n.icon} size={18} strokeWidth={isActive ? 2.2 : 1.7} />
                {n.short}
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
    <footer className="mt-28 border-t-[3px] border-double border-ink">
      <div className="mx-auto grid max-w-page gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-6 max-w-sm text-[22px] italic leading-snug">Public money is public knowledge.</p>
        </div>
        <div>
          <p className="folio mb-4">The ledger</p>
          <ul className="space-y-2 text-[17px]">
            <li><Link to="/ledger" className="link">Latest entries</Link></li>
            <li><Link to="/map" className="link">Ward map</Link></li>
            <li><Link to="/search" className="link">Search records</Link></li>
            <li><Link to="/data" className="link">Sources and method</Link></li>
          </ul>
        </div>
        <div>
          <p className="folio mb-4">Principle</p>
          <p className="text-[16px] text-ink2">
            Every figure here is copied from a published file and points to the exact row it came from. Where a stage of the money trail is not published, the ledger says so instead of guessing.
          </p>
        </div>
      </div>
      <div className="mx-auto flex max-w-page flex-col gap-2 border-t border-rule px-5 py-5 sm:flex-row sm:justify-between sm:px-8">
        <p className="folio">JanKharch · Bengaluru · independent and unofficial</p>
        <p className="folio">Data: OpenCity · BBMP/GBA IFMS releases</p>
      </div>
    </footer>
  );
}

export function Toast() {
  const { toast } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[95] -translate-x-1/2 md:bottom-8" role="status" aria-live="polite">
      {toast && <div className="animate-ink border border-ink bg-paper px-4 py-2.5 font-mono text-[12px] uppercase tracking-[0.1em]">{toast}</div>}
    </div>
  );
}
