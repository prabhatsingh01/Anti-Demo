import { useEffect, useState } from 'react';
import { FALLBACK_PROJECTS } from '../data/portfolioData';
import { useScrollReveal } from '../hooks/useScrollReveal';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'web-app', label: 'Web Apps' },
  { id: 'ui-ux', label: 'UI / Design' },
  { id: 'api', label: 'APIs & Tools' }
];

function ThumbMockup({ variant }) {
  if (variant === 'pulse') {
    return (
      <div className="thumb-mockup">
        <div className="mock-bar"><span /><span /><span /></div>
        <div className="mock-chart">
          <div className="bar b1" />
          <div className="bar b2" />
          <div className="bar b3" />
          <div className="bar b4" />
          <div className="bar b5" />
        </div>
      </div>
    );
  }
  if (variant === 'nova') {
    return (
      <div className="thumb-mockup">
        <div className="mock-tokens">
          <span className="swatch s1" />
          <span className="swatch s2" />
          <span className="swatch s3" />
        </div>
        <div className="mock-lines">
          <span />
          <span className="short" />
        </div>
      </div>
    );
  }
  if (variant === 'relay') {
    return (
      <div className="thumb-mockup">
        <div className="mock-terminal">
          <code>POST /api/messages 201 OK</code>
          <code>mongodb: saved &bull; 38ms</code>
        </div>
      </div>
    );
  }
  return (
    <div className="thumb-mockup">
      <div className="mock-kanban">
        <div className="k-col"><span /><span /></div>
        <div className="k-col"><span /></div>
        <div className="k-col"><span /><span /></div>
      </div>
    </div>
  );
}

export default function Projects({ onSelectProject }) {
  const [projects, setProjects] = useState(FALLBACK_PROJECTS);
  const [activeFilter, setActiveFilter] = useState('all');
  const [dataSource, setDataSource] = useState('local-preview');
  const headerReveal = useScrollReveal();

  useEffect(() => {
    let active = true;
    fetch('/api/projects')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('API unavailable'))))
      .then((data) => {
        if (!active || !Array.isArray(data.projects) || data.projects.length === 0) return;
        setProjects(data.projects);
        setDataSource(data.source || 'api');
      })
      .catch(() => {
        // Keep FALLBACK_PROJECTS cleanly when Express server isn't running
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleProjects =
    activeFilter === 'all' ? projects : projects.filter((p) => p.category === activeFilter);

  return (
    <section className="projects section" id="projects">
      <div className="container">
        <div ref={headerReveal.ref} className={`section-header-row reveal${headerReveal.isVisible ? ' is-visible' : ''}`}>
          <div className="section-header left">
            <span className="section-eyebrow">Selected Work ({dataSource})</span>
            <h2 className="section-title">Featured Projects</h2>
            <p className="section-desc">
              Full-stack MERN applications, accessible UI systems, and API-driven developer tools.
            </p>
          </div>

          <div className="filter-bar" role="tablist" aria-label="Filter projects by category">
            {FILTERS.map((filter) => {
              const selected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`filter-btn${selected ? ' active' : ''}`}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="projects-grid">
          {visibleProjects.map((project) => (
            <article key={project.slug} className="project-card reveal is-visible">
              <div className={`project-thumb thumb-${project.thumbVariant || 'pulse'}`}>
                <ThumbMockup variant={project.thumbVariant || 'pulse'} />
                <span className="project-badge">{project.categoryLabel}</span>
              </div>

              <div className="project-body">
                <h3>{project.title}</h3>
                <p>{project.shortDescription}</p>
                <div className="project-tags">
                  {(project.techStack || []).map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
                <div className="project-footer">
                  <button
                    type="button"
                    className="text-link"
                    onClick={(e) => onSelectProject(project, e.currentTarget)}
                  >
                    Case Study &rarr;
                  </button>
                  <div className="project-links">
                    <a href={project.actionUrl || '#contact'} className="icon-link">
                      {project.actionLabel || 'Live'}
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
