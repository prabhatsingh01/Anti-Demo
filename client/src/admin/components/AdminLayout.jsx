import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  User,
  X
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { apiRequest } from '../api';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { to: '/admin/content', label: 'Website Content', icon: FileText },
  { to: '/admin/profile', label: 'Profile', icon: User },
  { to: '/admin/inquiries', label: 'Client Inquiries', icon: MessageSquare, hasBadge: true },
  { to: '/admin/emails', label: 'Email / Replies', icon: Mail },
  { to: '/admin/settings', label: 'Settings', icon: Settings }
];

const PAGE_TITLES = {
  '/admin': 'Dashboard Overview',
  '/admin/projects': 'Project Management',
  '/admin/content': 'Website Content CMS',
  '/admin/profile': 'Profile & Security',
  '/admin/inquiries': 'Client Inquiries',
  '/admin/emails': 'Email & Reply Logs',
  '/admin/settings': 'System Settings'
};

export default function AdminLayout({ theme, onToggleTheme }) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  const notify = useCallback((text, type = 'success') => {
    setToast({ text, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const data = await apiRequest('/api/admin/inquiries?limit=1');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore background poll errors
    }
  }, []);

  useEffect(() => {
    refreshUnreadCount();
  }, [location.pathname, refreshUnreadCount]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const pageTitle = PAGE_TITLES[location.pathname] || 'Admin Dashboard';

  return (
    <div className="adm-shell">
      {sidebarOpen && (
        <div className="adm-sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}

      <aside className={`adm-sidebar${sidebarOpen ? ' open' : ''}`} aria-label="Admin Navigation">
        <div className="adm-sidebar-brand">
          <div className="adm-brand-logo">
            <span className="adm-brand-mark">
              {(admin?.name || 'PS')
                .split(/\s+/)
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div>
              <strong>Portfolio CMS</strong>
              <span>Admin Console</span>
            </div>
          </div>
          <button
            type="button"
            className="adm-icon-btn adm-mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `adm-nav-item${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.hasBadge && unreadCount > 0 && (
                  <span className="adm-badge-count">{unreadCount}</span>
                )}
              </NavLink>
            );
          })}

          <button type="button" className="adm-nav-item adm-nav-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </nav>

        <div className="adm-sidebar-footer">
          <a href="/" target="_blank" rel="noopener noreferrer" className="adm-live-link">
            <span>View Live Portfolio</span>
            <ExternalLink size={14} />
          </a>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-icon-btn adm-mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="adm-page-title">{pageTitle}</h1>
          </div>

          <div className="adm-topbar-right">
            <button
              type="button"
              className="adm-icon-btn adm-bell-btn"
              onClick={() => navigate('/admin/inquiries?isRead=false')}
              title={unreadCount > 0 ? `${unreadCount} unread inquiries` : 'Client inquiries'}
              aria-label="Unread inquiries notification"
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="adm-bell-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>

            <button
              type="button"
              className="adm-icon-btn"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="adm-user-pill">
              <span className="adm-user-avatar">
                {(admin?.name || 'A').slice(0, 1).toUpperCase()}
              </span>
              <div className="adm-user-meta">
                <strong>{admin?.name || 'Administrator'}</strong>
                <span>{admin?.email}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="adm-content">
          <Outlet context={{ notify, refreshUnreadCount, unreadCount, theme, onToggleTheme }} />
        </main>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.type}`} role="status" aria-live="polite">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
