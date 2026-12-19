import { Route, Routes } from "react-router";
import { RequireAuth } from "./auth/RequireAuth";
import { ComingSoon } from "./components/ComingSoon";
import { Footer } from "./components/Footer";
import { Navbar } from "./components/Navbar";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AuthPage } from "./pages/AuthPage";
import { BrandPage } from "./pages/BrandPage";
import { CalendarPage } from "./pages/CalendarPage";
import { PromoDetailPage } from "./pages/PromoDetailPage";

export function App() {
  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <Navbar />
      <main id="konten">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/promo/:id" element={<PromoDetailPage />} />
          <Route path="/brand/:slug" element={<BrandPage />} />
          <Route path="/kalender" element={<RequireAuth><CalendarPage /></RequireAuth>} />
          <Route path="/bandingkan" element={<ComingSoon title="Bandingkan promo" />} />
          <Route path="/notifikasi" element={<RequireAuth><ComingSoon title="Notifikasi" /></RequireAuth>} />
          <Route path="/masuk" element={<AuthPage />} />
          <Route path="/admin" element={<RequireAuth admin><ComingSoon title="Panel admin" /></RequireAuth>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
