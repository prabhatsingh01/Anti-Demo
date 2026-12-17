import { useEffect, useRef } from 'react';

export default function ProjectModal({ project, onClose, restoreFocusRef }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!project) return;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [project]);

  const handleClose = (restoreFocus = true) => {
    onClose();
    if (restoreFocus && restoreFocusRef?.current) {
      restoreFocusRef.current.focus();
    }
  };

  const isOpen = Boolean(project);
  const gallery = project
    ? [project.thumbnailUrl, ...(project.images || [])].filter(Boolean)
    : [];

  return (
    <div
      className={`modal-backdrop${isOpen ? ' open' : ''}`}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose(true);
      }}
    >
      <div className="modal-panel">
        <button
          ref={closeBtnRef}
          type="button"
          className="icon-btn modal-close"
          aria-label="Close project details"
          onClick={() => handleClose(true)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {project && (
          <>
            <div className="modal-meta-row">
              <span className="modal-category">{project.categoryLabel}</span>
              {project.completionDate && (
                <span className="modal-date">
                  Completed {new Date(project.completionDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}
                </span>
              )}
            </div>

            <h3 className="modal-title" id="modal-title">
              {project.title}
            </h3>

            {gallery.length > 0 && (
              <div className="modal-gallery">
                {gallery.map((src, idx) => (
                  <img
                    key={`${src}-${idx}`}
                    src={src}
                    alt={`${project.title} preview ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                  />
                ))}
              </div>
            )}

            <p className="modal-summary">{project.summary}</p>

            {(project.highlights || []).length > 0 && (
              <div className="modal-highlights">
                <h4>Key Highlights</h4>
                <ul>
                  {project.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="modal-stack">
              {(project.techStack || []).map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </div>

            <div className="modal-actions">
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  Visit Live Site
                </a>
              )}
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                  View Source on GitHub
                </a>
              )}
              <a
                href="#contact"
                className={project.liveUrl ? 'btn btn-secondary' : 'btn btn-primary'}
                onClick={() => handleClose(false)}
              >
                Inquire About Similar Work
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
