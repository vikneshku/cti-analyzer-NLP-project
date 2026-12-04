import { Routes, Route } from "react-router-dom";
import { AnalysisProvider } from "./context/AnalysisContext";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import Processing from "./pages/Processing";
import ReportDetail from "./pages/ReportDetail";
import Correlation from "./pages/Correlation";
import Severity from "./pages/Severity";
import ExportPage from "./pages/Export";
import SettingsPage from "./pages/Settings";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <AnalysisProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/processing" element={<Processing />} />
          <Route path="/processing/:analysisId" element={<Processing />} />
          <Route path="/report/:analysisId/:fileId" element={<ReportDetail />} />
          <Route path="/correlation" element={<Correlation />} />
          <Route path="/severity" element={<Severity />} />
          <Route path="/export" element={<ExportPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AnalysisProvider>
  );
}
