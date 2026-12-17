import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import ProtectedRoute from './ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import '../styles/admin.css';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ContentPage = lazy(() => import('./pages/ContentPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const InquiriesPage = lazy(() => import('./pages/InquiriesPage'));
const EmailsPage = lazy(() => import('./pages/EmailsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function AdminLoader() {
  return (
    <div className="adm-loading-box" style={{ minHeight: '40vh' }}>
      <div className="adm-spinner" />
      <p>Loading admin view...</p>
    </div>
  );
}

export default function AdminRouter({ theme, onToggleTheme }) {
  return (
    <AuthProvider>
      <Suspense fallback={<AdminLoader />}>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminLayout theme={theme} onToggleTheme={onToggleTheme} />
              </ProtectedRoute>
            }
          >
            <Route index element={<OverviewPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="content" element={<ContentPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="inquiries" element={<InquiriesPage />} />
            <Route path="emails" element={<EmailsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
