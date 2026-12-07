import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { MobileTabBar, Navbar, Toast } from "./components/Shell";
import { SearchPalette } from "./components/SearchPalette";
import Landing from "./pages/Landing";
import Ledger from "./pages/Ledger";
import WorkPage from "./pages/WorkPage";
import MapPage from "./pages/MapPage";
import SearchPage from "./pages/SearchPage";
import AreaPick from "./pages/AreaPick";
import AreaReport from "./pages/AreaReport";
import CityPage from "./pages/CityPage";
import Watchlist from "./pages/Watchlist";
import DataDesk from "./pages/DataDesk";
import Report from "./pages/Report";
import WardReport from "./pages/WardReport";

function LegacyWork() {
  const { id = "" } = useParams();
  return <Navigate to={`/work/${id}`} replace />;
}

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        onClick={(e) => {
          // Focus main directly rather than mutating the hash (HashRouter owns it)
          e.preventDefault();
          const el = document.getElementById("main");
          el?.scrollIntoView();
          el?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:font-mono focus:text-[12px] focus:uppercase focus:tracking-[0.12em] focus:text-paper"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="pb-20 pt-[84px] outline-none md:pb-0">
        <div key={pathname} className="page-enter">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/ledger" element={<Ledger />} />
            <Route path="/work/:id" element={<WorkPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/area" element={<AreaPick />} />
            <Route path="/a/:id" element={<AreaReport />} />
            <Route path="/city" element={<CityPage />} />
            <Route path="/ward" element={<Navigate to="/area" replace />} />
            <Route path="/w/:key" element={<WardReport />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/data" element={<DataDesk />} />
            <Route path="/report" element={<Report />} />
            {/* earlier routes */}
            <Route path="/feed" element={<Navigate to="/ledger" replace />} />
            <Route path="/project/:id" element={<LegacyWork />} />
            <Route path="/onboarding" element={<Navigate to="/area" replace />} />
            <Route path="/notifications" element={<Navigate to="/watchlist" replace />} />
            <Route path="/profile" element={<Navigate to="/watchlist" replace />} />
            <Route path="/admin" element={<Navigate to="/data" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
      <MobileTabBar />
      <SearchPalette />
      <Toast />
    </div>
  );
}
