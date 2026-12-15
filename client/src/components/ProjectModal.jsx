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
            <span className="modal-category">{project.categoryLabel}</span>
            <h3 className="modal-title" id="modal-title">
              {project.title}
            </h3>
            <p className="modal-summary">{project.summary}</p>
            <div className="modal-highlights">
              <h4>Key Highlights</h4>
              <ul>
                {(project.highlights || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="modal-stack">
              {(project.techStack || []).map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </div>
            <div className="modal-actions">
              <a
                href="#contact"
                className="btn btn-primary"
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
