import { useMemo, useState } from 'react';
import { FALLBACK_PROJECTS } from '../data/portfolioData';
import { useScrollReveal } from '../hooks/useScrollReveal';

const BASE_FILTERS = [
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
          <code>postgresql: saved &bull; 12ms</code>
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

export default function Projects({ projects = FALLBACK_PROJECTS, dataSource = 'postgresql', onSelectProject }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const headerReveal = useScrollReveal();

  const filters = useMemo(() => {
    const extra = [];
    if (projects.some((p) => p.category === 'mobile')) {
      extra.push({ id: 'mobile', label: 'Mobile' });
    }
    if (projects.some((p) => p.category === 'other')) {
      extra.push({ id: 'other', label: 'Other' });
    }
    return [...BASE_FILTERS, ...extra];
  }, [projects]);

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
              Full-stack PERN applications, accessible UI systems, and API-driven developer tools.
            </p>
          </div>

          <div className="filter-bar" role="tablist" aria-label="Filter projects by category">
            {filters.map((filter) => {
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

        {visibleProjects.length === 0 ? (
          <div className="cms-empty-projects">
            No projects published in this category yet.
          </div>
        ) : (
          <div className="projects-grid">
            {visibleProjects.map((project) => {
              const liveLink = project.liveUrl || (project.actionUrl && project.actionUrl !== '#contact' ? project.actionUrl : '');
              return (
                <article key={project._id || project.slug} className="project-card reveal is-visible">
                  <div className={`project-thumb thumb-${project.thumbVariant || 'pulse'}`}>
                    {project.thumbnailUrl ? (
                      <img
                        src={project.thumbnailUrl}
                        alt={project.title}
                        className="project-thumb-img"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <ThumbMockup variant={project.thumbVariant || 'pulse'} />
                    )}
                    <span className="project-badge">{project.categoryLabel}</span>
                    {project.featured && <span className="project-featured-badge">Featured</span>}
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
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="icon-link"
                          >
                            GitHub
                          </a>
                        )}
                        <a
                          href={liveLink || '#contact'}
                          target={liveLink ? '_blank' : undefined}
                          rel={liveLink ? 'noopener noreferrer' : undefined}
                          className="icon-link"
                        >
                          {project.actionLabel || 'Live'}
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
