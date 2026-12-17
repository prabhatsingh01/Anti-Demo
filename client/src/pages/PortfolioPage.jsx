import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import About from '../components/About';
import Skills from '../components/Skills';
import Projects from '../components/Projects';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import Toast from '../components/Toast';
import { DEFAULT_SITE_SETTINGS, FALLBACK_PROJECTS, PROFILE } from '../data/portfolioData';

const ProjectModal = lazy(() => import('../components/ProjectModal'));

const PORTFOLIO_CACHE_KEY = 'portfolio_cache_v1';

function readCachedPortfolio() {
  try {
    const raw = sessionStorage.getItem(PORTFOLIO_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function PortfolioPage({ theme, onToggleTheme }) {
  const initialCache = useRef(readCachedPortfolio());
  const [profile, setProfile] = useState(() => initialCache.current?.profile || PROFILE);
  const [settings, setSettings] = useState(() => initialCache.current?.settings || DEFAULT_SITE_SETTINGS);
  const [projects, setProjects] = useState(() =>
    Array.isArray(initialCache.current?.projects) ? initialCache.current.projects : FALLBACK_PROJECTS
  );
  const [dataSource, setDataSource] = useState(() => initialCache.current?.source || 'local-preview');
  const [selectedProject, setSelectedProject] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const restoreFocusRef = useRef(null);
  const toastTimerRef = useRef(null);
  const lastFetchedRef = useRef(0);

  useEffect(() => {
    let active = true;
    const loadPortfolio = (force = false) => {
      const now = Date.now();
      if (!force && now - lastFetchedRef.current < 5000) return;
      lastFetchedRef.current = now;

      fetch('/api/portfolio')
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Portfolio API unavailable'))))
        .then((data) => {
          if (!active) return;
          if (data.profile) setProfile(data.profile);
          if (data.settings) setSettings(data.settings);
          if (Array.isArray(data.projects)) setProjects(data.projects);
          setDataSource(data.source || 'postgresql');
          try {
            sessionStorage.setItem(PORTFOLIO_CACHE_KEY, JSON.stringify(data));
          } catch {
            // Ignore storage quota errors
          }
        })
        .catch(() => {
          // Keep fallback or cached data if backend is unreachable
        });
    };

    loadPortfolio(true);
    const onFocus = () => loadPortfolio(false);
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    const title = settings?.seoTitle || settings?.siteTitle;
    if (title) document.title = title;

    const desc = settings?.seoDescription || settings?.siteDescription;
    if (desc) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', desc);
    }
  }, [settings]);

  const showToast = (msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  };

  const handleToggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    onToggleTheme();
    showToast(`Switched to ${next} mode`);
  };

  const handleSelectProject = (project, triggerEl) => {
    restoreFocusRef.current = triggerEl;
    setSelectedProject(project);
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-orb orb-1" />
        <div className="ambient-orb orb-2" />
        <div className="ambient-grid" />
      </div>

      <Navbar theme={theme} onToggleTheme={handleToggle} profile={profile} settings={settings} />

      <main id="main-content">
        <Hero profile={profile} settings={settings} />
        <About profile={profile} settings={settings} />
        <Skills profile={profile} settings={settings} />
        <Projects projects={projects} dataSource={dataSource} onSelectProject={handleSelectProject} />
        <Contact onToast={showToast} profile={profile} settings={settings} />
      </main>

      <Footer profile={profile} settings={settings} />

      {selectedProject && (
        <Suspense fallback={null}>
          <ProjectModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
            restoreFocusRef={restoreFocusRef}
          />
        </Suspense>
      )}

      <Toast message={toastMsg} />
    </>
  );
}
