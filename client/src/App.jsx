import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import PortfolioPage from './pages/PortfolioPage';

const AdminRouter = lazy(() => import('./admin/AdminRouter'));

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
      <Routes>
        <Route
          path="/"
          element={<PortfolioPage theme={theme} onToggleTheme={handleToggleTheme} />}
        />

        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
              <AdminRouter theme={theme} onToggleTheme={handleToggleTheme} />
            </Suspense>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
