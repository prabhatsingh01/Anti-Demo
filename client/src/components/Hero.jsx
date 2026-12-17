import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SITE_SETTINGS, PROFILE } from '../data/portfolioData';

export default function Hero({ profile = PROFILE, settings = DEFAULT_SITE_SETTINGS }) {
  const roles =
    Array.isArray(settings?.heroRoles) && settings.heroRoles.length > 0
      ? settings.heroRoles
      : PROFILE.roles;
  const metrics =
    Array.isArray(settings?.heroMetrics) && settings.heroMetrics.length > 0
      ? settings.heroMetrics
      : PROFILE.metrics;
  const badge = settings?.heroBadge || profile?.availabilityText || DEFAULT_SITE_SETTINGS.heroBadge;
  const heading = settings?.heroHeading || DEFAULT_SITE_SETTINGS.heroHeading;
  const subtitle = settings?.heroSubtitle || DEFAULT_SITE_SETTINGS.heroSubtitle;
  const displayName = profile?.name || PROFILE.name;
  const resumeUrl = profile?.resumeUrl || settings?.resumeUrl || '';

  const [roleText, setRoleText] = useState(roles[0] || '');
  const sectionRef = useRef(null);

  useEffect(() => {
    setRoleText(roles[0] || '');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || roles.length === 0) return;

    let isMounted = true;
    let isSectionInView = true;
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let isDeleting = true;
    let timerId = null;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isSectionInView = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);

    const tick = () => {
      if (!isMounted) return;
      if (!isSectionInView || document.hidden) {
        timerId = setTimeout(tick, 500);
        return;
      }

      const current = roles[roleIdx] || '';
      if (isDeleting) {
        charIdx -= 1;
        setRoleText(current.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          isDeleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          timerId = setTimeout(tick, 320);
          return;
        }
        timerId = setTimeout(tick, 42);
      } else {
        charIdx += 1;
        setRoleText(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          isDeleting = true;
          timerId = setTimeout(tick, 1900);
          return;
        }
        timerId = setTimeout(tick, 75);
      }
    };

    timerId = setTimeout(tick, 2200);

    return () => {
      isMounted = false;
      clearTimeout(timerId);
      observer.disconnect();
    };
  }, [roles.join('|')]);

  return (
    <section className="hero section" id="home" ref={sectionRef}>
      <div className="container hero-grid">
        <div className="hero-content">
          <div className="availability-badge reveal is-visible">
            <span className="pulse-dot" aria-hidden="true" />
            <span>{badge}</span>
          </div>

          <h1 className="hero-title reveal is-visible">{heading}</h1>

          <p className="hero-subtitle reveal is-visible">
            Hi, I&apos;m <strong>{displayName}</strong> — a{' '}
            <span className="typed-role" aria-live="polite">
              {roleText}
            </span>{' '}
            {subtitle}
          </p>

          <div className="hero-actions reveal is-visible">
            <a href="#projects" className="btn btn-primary">
              <span>Explore Projects</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </a>
            <a href="#contact" className="btn btn-secondary">
              <span>Send a Message</span>
            </a>
            {resumeUrl && (
              <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                <span>Download CV</span>
              </a>
            )}
          </div>

          <div className="hero-metrics reveal is-visible">
            {metrics.map((metric, idx) => (
              <div className="metric-group" key={`${metric.label}-${idx}`}>
                <div className="metric-item">
                  <span className="metric-value">{metric.value}</span>
                  <span className="metric-label">{metric.label}</span>
                </div>
                {idx < metrics.length - 1 && <div className="metric-divider" aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>

        <div className="hero-visual reveal is-visible">
          <div className="code-card">
            <div className="code-card-header">
              <div className="window-dots" aria-hidden="true">
                <span className="dot red" />
                <span className="dot yellow" />
                <span className="dot green" />
              </div>
              <span className="code-filename">pern.stack.js</span>
            </div>
            <pre className="code-body">
              <code>
                <span className="tok-kw">const</span> <span className="tok-var">stack</span> <span className="tok-op">=</span> {'{\n'}
                {'  '}<span className="tok-prop">database</span>: <span className="tok-str">&quot;PostgreSQL + pg Pool&quot;</span>,{'\n'}
                {'  '}<span className="tok-prop">backend</span>: <span className="tok-str">&quot;Node.js + Express&quot;</span>,{'\n'}
                {'  '}<span className="tok-prop">frontend</span>: <span className="tok-str">&quot;React 18 + Vite&quot;</span>,{'\n'}
                {'  '}<span className="tok-fn">ship</span>: (<span className="tok-var">idea</span>) <span className="tok-op">=&gt;</span> <span className="tok-str">{'`Full-stack ${idea}`'}</span>{'\n'}
                {'}'};
              </code>
            </pre>
            <div className="code-card-footer">
              <span className="status-pill">
                <span className="status-dot" aria-hidden="true" />
                PERN API Connected
              </span>
              <div className="mini-stack" aria-label="Core technologies">
                <span>Postgres</span>
                <span>Express</span>
                <span>React</span>
                <span>Node</span>
              </div>
            </div>
          </div>

          <div className="floating-chip chip-top" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
            <span>REST &amp; Schemas</span>
          </div>

          <div className="floating-chip chip-bottom" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
            </svg>
            <span>React UI Craft</span>
          </div>
        </div>
      </div>
    </section>
  );
}
