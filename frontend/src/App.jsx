import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import RegisterPage from './pages/public/RegisterPage';
import GuestPassPage from './pages/public/GuestPassPage';
import PhotoUploadPage from './pages/public/PhotoUploadPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminLayout from './layouts/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import CommonQRPage from './pages/admin/CommonQRPage';
import GuestsPage from './pages/admin/GuestsPage';
import TablesPage from './pages/admin/TablesPage';
import EventsPage from './pages/admin/EventsPage';
import ScanLogsPage from './pages/admin/ScanLogsPage';
import SettingsPage from './pages/admin/SettingsPage';
import PhotoSubmissionsPage from './pages/admin/PhotoSubmissionsPage';

function ProtectedAdminRoute({ children }) {
  const { admin, loading } = useAuth();
  if (loading) return null;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Navigate to="/register" replace />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/pass" element={<GuestPassPage />} />
          <Route path="/upload-photo" element={<PhotoUploadPage />} />

          {/* Admin Auth */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="qr" element={<CommonQRPage />} />
            <Route path="guests" element={<GuestsPage />} />
            <Route path="tables" element={<TablesPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="photos" element={<PhotoSubmissionsPage />} />
            <Route path="logs" element={<ScanLogsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
