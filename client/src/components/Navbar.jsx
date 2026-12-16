import { useEffect, useState } from 'react';
import { PROFILE } from '../data/portfolioData';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' }
];

export default function Navbar({ theme, onToggleTheme, profile = PROFILE, settings }) {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandName = profile?.name || PROFILE.name;
  const brandInitials = profile?.brandInitials || PROFILE.brandInitials;
  const resumeUrl = profile?.resumeUrl || settings?.resumeUrl || '';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
      const marker = window.scrollY + 140;
      let current = 'home';

      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && marker >= el.offsetTop) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      <header className={`site-header${scrolled ? ' scrolled' : ''}`} id="site-header">
        <div className="container nav-container">
          <a href="#home" className="brand" aria-label={`${brandName} Home`}>
            <span className="brand-mark" aria-hidden="true">
              {brandInitials}
            </span>
            <span className="brand-text">
              {brandName}
              <span className="accent-dot">.</span>
            </span>
          </a>

          <nav className="nav-links" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`nav-link${activeSection === item.id ? ' active' : ''}`}
              >
                {item.label}
              </a>
            ))}
            {resumeUrl && (
              <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="nav-link">
                Resume
              </a>
            )}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn theme-toggle"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Toggle color theme"
            >
              <svg className="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg className="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            </button>

            <a href="#contact" className="btn btn-sm btn-primary nav-cta">
              Hire Me
            </a>

            <button
              type="button"
              className="icon-btn menu-toggle"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-drawer"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="hamburger" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-drawer${mobileOpen ? ' open' : ''}`} id="mobile-drawer" aria-hidden={!mobileOpen}>
        <nav className="mobile-nav" aria-label="Mobile Navigation">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="mobile-nav-link"
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </a>
          ))}
          {resumeUrl && (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mobile-nav-link"
              onClick={() => setMobileOpen(false)}
            >
              Resume / CV
            </a>
          )}
          <a href="#contact" className="btn btn-primary mobile-cta" onClick={() => setMobileOpen(false)}>
            Let&apos;s Talk
          </a>
        </nav>
      </div>
    </>
  );
}
