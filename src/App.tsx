import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { MobileTabBar, Navbar, Toast } from "./components/Shell";
import { SearchPalette } from "./components/SearchPalette";
import Landing from "./pages/Landing";
import Onboarding from "./pages/Onboarding";
import Feed from "./pages/Feed";
import ProjectDetail from "./pages/ProjectDetail";
import MapPage from "./pages/MapPage";
import SearchPage from "./pages/SearchPage";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

export default function App() {
  const { pathname } = useLocation();

  // Scroll to top on navigation for a clean page transition
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="grain min-h-screen">
      <a
        href="#main"
        onClick={(e) => {
          // Focus main directly rather than mutating the hash (HashRouter owns it)
          e.preventDefault();
          const el = document.getElementById("main");
          el?.scrollIntoView();
          el?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-royal-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="pb-20 pt-[98px] outline-none md:pb-0">
        {/* key remounts the routed page so the enter animation plays per navigation */}
        <div key={pathname} className="page-enter">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/feed" element={<Feed />} />
            <Route path="/project/:id" element={<ProjectDetail />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        </div>
      </main>
      <MobileTabBar />
      <SearchPalette />
      <Toast />
    </div>
  );
}
