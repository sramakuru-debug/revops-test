import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import { SlateProvider } from "./contexts/SlateContext";
import CaptainsLogPage from "./pages/CaptainsLogPage";
import IndexPage from "./pages/Index";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <SlateProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<IndexPage />} />
            <Route path="/captains-log" element={<CaptainsLogPage />} />
            <Route path="/settings" element={<Navigate to="/" replace />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SlateProvider>
    </BrowserRouter>
  );
}
