import { DEFAULT_SITE_SETTINGS, PROFILE } from '../data/portfolioData';
import { useScrollReveal } from '../hooks/useScrollReveal';

export default function About({ profile = PROFILE, settings = DEFAULT_SITE_SETTINGS }) {
  const headerReveal = useScrollReveal();
  const cardReveal = useScrollReveal();
  const copyReveal = useScrollReveal();

  const displayName = profile?.name || PROFILE.name;
  const location = profile?.location || settings?.contactLocation || PROFILE.location;
  const avatarUrl = profile?.avatarUrl || '';
  const eyebrow = settings?.aboutEyebrow || DEFAULT_SITE_SETTINGS.aboutEyebrow;
  const heading = settings?.aboutHeading || DEFAULT_SITE_SETTINGS.aboutHeading;
  const subtitle = settings?.aboutSubtitle || DEFAULT_SITE_SETTINGS.aboutSubtitle;
  const lead = settings?.aboutLead || profile?.bio || DEFAULT_SITE_SETTINGS.aboutLead;
  const paragraphs =
    Array.isArray(settings?.aboutParagraphs) && settings.aboutParagraphs.length > 0
      ? settings.aboutParagraphs
      : DEFAULT_SITE_SETTINGS.aboutParagraphs;
  const expLabel = settings?.aboutExperienceLabel || DEFAULT_SITE_SETTINGS.aboutExperienceLabel;
  const specLabel = settings?.aboutSpecialtyLabel || profile?.professionalTitle || DEFAULT_SITE_SETTINGS.aboutSpecialtyLabel;
  const pillars =
    Array.isArray(settings?.aboutPillars) && settings.aboutPillars.length > 0
      ? settings.aboutPillars
      : DEFAULT_SITE_SETTINGS.aboutPillars;

  const services = Array.isArray(settings?.services) ? settings.services : [];
  const experience = Array.isArray(settings?.experience) ? settings.experience : [];
  const education = Array.isArray(settings?.education) ? settings.education : [];

  return (
    <section className="about section" id="about">
      <div className="container">
        <div ref={headerReveal.ref} className={`section-header reveal${headerReveal.isVisible ? ' is-visible' : ''}`}>
          <span className="section-eyebrow">{eyebrow}</span>
          <h2 className="section-title">{heading}</h2>
          <p className="section-desc">{subtitle}</p>
        </div>

        <div className="about-grid">
          <div ref={cardReveal.ref} className={`about-portrait-card reveal${cardReveal.isVisible ? ' is-visible' : ''}`}>
            <div className="portrait-frame">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="portrait-photo" decoding="async" />
              ) : (
                <svg className="portrait-svg" viewBox="0 0 320 340" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`Stylized illustration representing ${displayName}`}>
                  <defs>
                    <linearGradient id="portraitBg" x1="0" y1="0" x2="320" y2="340" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#38BDF8" stopOpacity="0.24" />
                      <stop offset="0.55" stopColor="#6366F1" stopOpacity="0.22" />
                      <stop offset="1" stopColor="#F59E0B" stopOpacity="0.18" />
                    </linearGradient>
                    <linearGradient id="shirtGrad" x1="80" y1="220" x2="240" y2="340" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#6366F1" />
                      <stop offset="1" stopColor="#38BDF8" />
                    </linearGradient>
                  </defs>
                  <rect width="320" height="340" rx="24" fill="url(#portraitBg)" />
                  <circle cx="255" cy="72" r="38" fill="#38BDF8" fillOpacity="0.18" />
                  <circle cx="62" cy="240" r="28" fill="#F59E0B" fillOpacity="0.16" />
                  <path d="M56 340C56 266 102 232 160 232C218 232 264 266 264 340H56Z" fill="url(#shirtGrad)" />
                  <rect x="138" y="190" width="44" height="52" rx="18" fill="#F3C6A5" />
                  <rect x="106" y="88" width="108" height="122" rx="52" fill="#F8D2B4" />
                  <path d="M104 134C104 94 128 72 162 72C196 72 218 96 216 134C204 114 186 106 160 106C134 106 116 116 104 134Z" fill="#1E293B" />
                  <rect x="118" y="136" width="36" height="24" rx="8" stroke="#0F172A" strokeWidth="4" fill="#38BDF8" fillOpacity="0.12" />
                  <rect x="166" y="136" width="36" height="24" rx="8" stroke="#0F172A" strokeWidth="4" fill="#38BDF8" fillOpacity="0.12" />
                  <path d="M154 147H166" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="136" cy="148" r="3.5" fill="#0F172A" />
                  <circle cx="184" cy="148" r="3.5" fill="#0F172A" />
                  <path d="M144 176C152 184 168 184 176 176" stroke="#9A5B3C" strokeWidth="4" strokeLinecap="round" />
                </svg>
              )}
            </div>
            <div className="portrait-meta">
              <div className="meta-row">
                <span className="meta-label">Location</span>
                <span className="meta-value">{location}</span>
              </div>
              <div className="meta-row">
                <span className="meta-label">Experience</span>
                <span className="meta-value">{expLabel}</span>
              </div>
              <div className="meta-row">
                <span className="meta-label">Specialty</span>
                <span className="meta-value">{specLabel}</span>
              </div>
            </div>
          </div>

          <div ref={copyReveal.ref} className={`about-copy reveal${copyReveal.isVisible ? ' is-visible' : ''}`}>
            <p className="lead-paragraph">{lead}</p>
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}

            {pillars.length > 0 && (
              <div className="about-pillars">
                {pillars.map((pillar, idx) => (
                  <div className="pillar-card" key={`${pillar.title}-${idx}`}>
                    <div className="pillar-icon" aria-hidden="true">
                      {idx % 2 === 0 ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                          <line x1="9" y1="9" x2="9.01" y2="9" />
                          <line x1="15" y1="9" x2="15.01" y2="9" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <h3>{pillar.title}</h3>
                      <p>{pillar.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {services.length > 0 && (
          <div className="cms-subsection">
            <h3 className="cms-subheading">Services</h3>
            <div className="cms-services-grid">
              {services.map((srv, idx) => (
                <article className="cms-card" key={`${srv.title}-${idx}`}>
                  <h4>{srv.title}</h4>
                  <p>{srv.description}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {(experience.length > 0 || education.length > 0) && (
          <div className="cms-subsection cms-timeline-split">
            {experience.length > 0 && (
              <div>
                <h3 className="cms-subheading">Experience</h3>
                <div className="cms-timeline-list">
                  {experience.map((exp, idx) => (
                    <article className="cms-card" key={`${exp.role}-${idx}`}>
                      <div className="cms-card-top">
                        <h4>{exp.role}</h4>
                        {exp.period && <span className="cms-period">{exp.period}</span>}
                      </div>
                      {exp.company && <div className="cms-org">{exp.company}</div>}
                      {exp.description && <p>{exp.description}</p>}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {education.length > 0 && (
              <div>
                <h3 className="cms-subheading">Education</h3>
                <div className="cms-timeline-list">
                  {education.map((edu, idx) => (
                    <article className="cms-card" key={`${edu.degree}-${idx}`}>
                      <div className="cms-card-top">
                        <h4>{edu.degree}</h4>
                        {edu.period && <span className="cms-period">{edu.period}</span>}
                      </div>
                      {edu.institution && <div className="cms-org">{edu.institution}</div>}
                      {edu.description && <p>{edu.description}</p>}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
