import { useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import About from '../components/About';
import Skills from '../components/Skills';
import Projects from '../components/Projects';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import ProjectModal from '../components/ProjectModal';
import Toast from '../components/Toast';
import { DEFAULT_SITE_SETTINGS, FALLBACK_PROJECTS, PROFILE } from '../data/portfolioData';

export default function PortfolioPage({ theme, onToggleTheme }) {
  const [profile, setProfile] = useState(PROFILE);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [projects, setProjects] = useState(FALLBACK_PROJECTS);
  const [dataSource, setDataSource] = useState('local-preview');
  const [selectedProject, setSelectedProject] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const restoreFocusRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadPortfolio = () => {
      fetch('/api/portfolio')
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Portfolio API unavailable'))))
        .then((data) => {
          if (!active) return;
          if (data.profile) setProfile(data.profile);
          if (data.settings) setSettings(data.settings);
          if (Array.isArray(data.projects)) setProjects(data.projects);
          setDataSource(data.source || 'mongodb');
        })
        .catch(() => {
          // Keep fallback data if backend is unreachable
        });
    };

    loadPortfolio();
    const onFocus = () => loadPortfolio();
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

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        restoreFocusRef={restoreFocusRef}
      />

      <Toast message={toastMsg} />
    </>
  );
}
