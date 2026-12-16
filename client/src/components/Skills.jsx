import { DEFAULT_SITE_SETTINGS, PROFILE, SKILL_CATEGORIES } from '../data/portfolioData';
import { useScrollReveal } from '../hooks/useScrollReveal';

function SkillIcon({ accent }) {
  if (accent === 'sky') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    );
  }
  if (accent === 'indigo') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
        <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

export default function Skills({ profile = PROFILE, settings = DEFAULT_SITE_SETTINGS }) {
  const headerReveal = useScrollReveal();
  const gridReveal = useScrollReveal({ threshold: 0.15 });

  const heading = settings?.skillsHeading || DEFAULT_SITE_SETTINGS.skillsHeading;
  const subtitle = settings?.skillsSubtitle || DEFAULT_SITE_SETTINGS.skillsSubtitle;
  const categories =
    Array.isArray(settings?.skillCategories) && settings.skillCategories.length > 0
      ? settings.skillCategories
      : SKILL_CATEGORIES;
  const extraSkills = Array.isArray(profile?.skills) ? profile.skills : [];

  return (
    <section className="skills section" id="skills">
      <div className="container">
        <div ref={headerReveal.ref} className={`section-header reveal${headerReveal.isVisible ? ' is-visible' : ''}`}>
          <span className="section-eyebrow">Skills &amp; Stack</span>
          <h2 className="section-title">{heading}</h2>
          <p className="section-desc">{subtitle}</p>
        </div>

        <div ref={gridReveal.ref} className="skills-grid">
          {categories.map((category, idx) => (
            <article key={category.id || idx} className={`skill-card reveal${gridReveal.isVisible ? ' is-visible' : ''}`}>
              <div className="skill-card-head">
                <div className={`skill-icon ${category.accent || 'sky'}`} aria-hidden="true">
                  <SkillIcon accent={category.accent || 'sky'} />
                </div>
                <div>
                  <h3>{category.title}</h3>
                  <p>{category.subtitle}</p>
                </div>
              </div>

              <div className="skill-bars">
                {(category.bars || []).map((bar) => (
                  <div key={bar.label} className="skill-bar-item">
                    <div className="skill-bar-label">
                      <span>{bar.label}</span>
                      <span>{bar.level}%</span>
                    </div>
                    <div className="skill-track">
                      <div
                        className="skill-fill"
                        style={{ width: gridReveal.isVisible ? `${bar.level}%` : '0%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="skill-tags">
                {(category.tags || []).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>
          ))}
        </div>

        {extraSkills.length > 0 && (
          <div className="cms-core-skills">
            <span className="cms-core-label">Core Proficiencies:</span>
            <div className="skill-tags">
              {extraSkills.map((sk) => (
                <span key={sk}>{sk}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
