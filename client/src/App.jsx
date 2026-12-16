import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import PortfolioPage from './pages/PortfolioPage';
import { AuthProvider } from './admin/AuthContext';
import ProtectedRoute from './admin/ProtectedRoute';
import AdminLayout from './admin/components/AdminLayout';
import LoginPage from './admin/pages/LoginPage';
import OverviewPage from './admin/pages/OverviewPage';
import ProjectsPage from './admin/pages/ProjectsPage';
import ContentPage from './admin/pages/ContentPage';
import ProfilePage from './admin/pages/ProfilePage';
import InquiriesPage from './admin/pages/InquiriesPage';
import EmailsPage from './admin/pages/EmailsPage';
import SettingsPage from './admin/pages/SettingsPage';

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('portfolio-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio-theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/"
            element={<PortfolioPage theme={theme} onToggleTheme={handleToggleTheme} />}
          />

          <Route path="/admin/login" element={<LoginPage />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout theme={theme} onToggleTheme={handleToggleTheme} />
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

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
