import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Code2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  ImagePlus,
  Plus,
  Search,
  Star,
  Trash2,
  X
} from 'lucide-react';
import { apiRequest, uploadImages } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';

const CATEGORIES = [
  { value: 'web-app', label: 'Web App' },
  { value: 'ui-ux', label: 'UI / Design' },
  { value: 'api', label: 'API & Tools' },
  { value: 'mobile', label: 'Mobile App' },
  { value: 'other', label: 'Other' }
];

const THUMB_VARIANTS = ['pulse', 'nova', 'relay', 'atlas', 'custom'];

function emptyProjectForm() {
  return {
    title: '',
    slug: '',
    category: 'web-app',
    categoryLabel: 'Web App',
    thumbVariant: 'pulse',
    thumbnailUrl: '',
    images: [],
    shortDescription: '',
    summary: '',
    highlightsText: '',
    techStackText: '',
    liveUrl: '',
    githubUrl: '',
    actionLabel: 'Live',
    completionDate: '',
    order: 0,
    featured: false,
    published: true
  };
}

export default function ProjectsPage() {
  const { notify } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [publishFilter, setPublishFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyProjectForm());
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/admin/projects');
      setProjects(data.projects || []);
    } catch (err) {
      notify(err.message || 'Failed to load projects.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyProjectForm());
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingId(project._id);
    setForm({
      title: project.title || '',
      slug: project.slug || '',
      category: project.category || 'web-app',
      categoryLabel: project.categoryLabel || 'Web App',
      thumbVariant: project.thumbVariant || 'pulse',
      thumbnailUrl: project.thumbnailUrl || '',
      images: Array.isArray(project.images) ? project.images : [],
      shortDescription: project.shortDescription || '',
      summary: project.summary || '',
      highlightsText: (project.highlights || []).join('\n'),
      techStackText: (project.techStack || []).join(', '),
      liveUrl: project.liveUrl || '',
      githubUrl: project.githubUrl || '',
      actionLabel: project.actionLabel || 'Live',
      completionDate: project.completionDate ? String(project.completionDate).slice(0, 10) : '',
      order: Number(project.order) || 0,
      featured: Boolean(project.featured),
      published: project.published !== false
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleCategoryChange = (value) => {
    const found = CATEGORIES.find((c) => c.value === value);
    setForm((prev) => ({
      ...prev,
      category: value,
      categoryLabel: found ? found.label : prev.categoryLabel
    }));
  };

  const handleThumbnailUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingThumb(true);
    try {
      const res = await uploadImages([files[0]], 'project');
      const uploadedUrl = res.files?.[0]?.url;
      if (uploadedUrl) {
        setForm((prev) => ({ ...prev, thumbnailUrl: uploadedUrl, thumbVariant: 'custom' }));
        notify('Thumbnail uploaded');
      }
    } catch (err) {
      notify(err.message || 'Thumbnail upload failed.', 'error');
    } finally {
      setUploadingThumb(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingGallery(true);
    try {
      const res = await uploadImages(files.slice(0, 6), 'project');
      const urls = (res.files || []).map((f) => f.url).filter(Boolean);
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls].slice(0, 12) }));
      notify(`Uploaded ${urls.length} gallery image(s)`);
    } catch (err) {
      notify(err.message || 'Gallery upload failed.', 'error');
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const validateForm = () => {
    const errs = {};
    if (form.title.trim().length < 2) errs.title = 'Title must be at least 2 characters.';
    if (form.shortDescription.trim().length < 10) {
      errs.shortDescription = 'Short description must be at least 10 characters.';
    }
    if (form.liveUrl && !/^https?:\/\//i.test(form.liveUrl.trim())) {
      errs.liveUrl = 'Live URL must start with http:// or https://';
    }
    if (form.githubUrl && !/^https?:\/\//i.test(form.githubUrl.trim())) {
      errs.githubUrl = 'GitHub URL must start with http:// or https://';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || undefined,
        category: form.category,
        categoryLabel: form.categoryLabel.trim(),
        thumbVariant: form.thumbnailUrl ? 'custom' : form.thumbVariant,
        thumbnailUrl: form.thumbnailUrl.trim(),
        images: form.images,
        shortDescription: form.shortDescription.trim(),
        summary: form.summary.trim() || form.shortDescription.trim(),
        highlights: form.highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        techStack: form.techStackText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        liveUrl: form.liveUrl.trim(),
        githubUrl: form.githubUrl.trim(),
        actionLabel: form.actionLabel.trim() || 'Live',
        completionDate: form.completionDate || null,
        order: Number(form.order) || 0,
        featured: form.featured,
        published: form.published
      };

      if (editingId) {
        const res = await apiRequest(`/api/admin/projects/${editingId}`, {
          method: 'PUT',
          body: payload
        });
        setProjects((prev) => prev.map((p) => (p._id === editingId ? res.project : p)));
        notify('Project updated and synced to public portfolio');
      } else {
        const res = await apiRequest('/api/admin/projects', {
          method: 'POST',
          body: payload
        });
        setProjects((prev) => [res.project, ...prev]);
        notify('Project created and published');
      }
      setModalOpen(false);
    } catch (err) {
      if (err.data?.errors) setFormErrors(err.data.errors);
      notify(err.message || 'Could not save project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (project, field) => {
    try {
      const res = await apiRequest(`/api/admin/projects/${project._id}/toggle`, {
        method: 'PATCH',
        body: { field }
      });
      setProjects((prev) => prev.map((p) => (p._id === project._id ? res.project : p)));
      notify(
        field === 'published'
          ? `Project ${res.project.published ? 'published' : 'unpublished'}`
          : `Project ${res.project.featured ? 'marked as featured' : 'removed from featured'}`
      );
    } catch (err) {
      notify(err.message || 'Update failed.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/projects/${deleteTarget._id}`, { method: 'DELETE' });
      setProjects((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      notify('Project deleted from portfolio');
      setDeleteTarget(null);
    } catch (err) {
      notify(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = projects.filter((p) => {
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (publishFilter === 'published' && !p.published) return false;
    if (publishFilter === 'draft' && p.published) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${p.title} ${p.shortDescription} ${(p.techStack || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="adm-stack-lg">
      <div className="adm-toolbar">
        <div className="adm-toolbar-filters">
          <div className="adm-search-box">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search projects or technologies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="adm-select">
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select value={publishFilter} onChange={(e) => setPublishFilter(e.target.value)} className="adm-select">
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Unpublished Drafts</option>
          </select>
        </div>

        <button type="button" className="adm-btn adm-btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>Add Project</span>
        </button>
      </div>

      {loading ? (
        <div className="adm-loading-box">
          <div className="adm-spinner" />
          <p>Loading projects...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="adm-empty-state">
          <FolderKanban size={36} />
          <h3>No matching projects</h3>
          <p>Create a new project or adjust your search filters.</p>
          <button type="button" className="adm-btn adm-btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> Create Project
          </button>
        </div>
      ) : (
        <div className="adm-table-card">
          <div className="adm-table-scroll">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Category</th>
                  <th>Technologies</th>
                  <th>Status</th>
                  <th>Featured</th>
                  <th>Completed</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((proj) => (
                  <tr key={proj._id}>
                    <td>
                      <div className="adm-proj-cell">
                        <div className="adm-proj-thumb">
                          {proj.thumbnailUrl ? (
                            <img src={proj.thumbnailUrl} alt={proj.title} />
                          ) : (
                            <span>{proj.title.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div>
                          <strong>{proj.title}</strong>
                          <div className="adm-muted-xs adm-clamp-1">{proj.shortDescription}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="adm-pill neutral">{proj.categoryLabel}</span>
                    </td>
                    <td>
                      <div className="adm-tag-list">
                        {(proj.techStack || []).slice(0, 3).map((t) => (
                          <span key={t} className="adm-chip">
                            {t}
                          </span>
                        ))}
                        {(proj.techStack || []).length > 3 && (
                          <span className="adm-chip">+{proj.techStack.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`adm-pill clickable ${proj.published ? 'status-converted' : 'neutral'}`}
                        onClick={() => handleToggle(proj, 'published')}
                        title="Toggle publish state"
                      >
                        {proj.published ? <Eye size={12} /> : <EyeOff size={12} />}
                        <span>{proj.published ? 'Published' : 'Draft'}</span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`adm-icon-btn ${proj.featured ? 'active-star' : ''}`}
                        onClick={() => handleToggle(proj, 'featured')}
                        aria-label="Toggle featured"
                        title={proj.featured ? 'Featured project' : 'Mark as featured'}
                      >
                        <Star size={16} fill={proj.featured ? 'currentColor' : 'none'} />
                      </button>
                    </td>
                    <td className="adm-muted-sm">
                      {proj.completionDate ? new Date(proj.completionDate).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div className="adm-row-actions">
                        {proj.liveUrl && (
                          <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="adm-icon-btn" title="Open Live URL">
                            <ExternalLink size={15} />
                          </a>
                        )}
                        {proj.githubUrl && (
                          <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="adm-icon-btn" title="Open GitHub">
                            <Code2 size={15} />
                          </a>
                        )}
                        <button type="button" className="adm-icon-btn" onClick={() => openEditModal(proj)} title="Edit project">
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn danger"
                          onClick={() => setDeleteTarget(proj)}
                          title="Delete project"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {modalOpen && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="proj-modal-title">
          <div className="adm-modal adm-modal-lg">
            <div className="adm-modal-header">
              <h3 id="proj-modal-title">{editingId ? 'Edit Project' : 'Add New Project'}</h3>
              <button type="button" className="adm-icon-btn" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="adm-modal-body adm-form">
              <div className="adm-form-row">
                <div className="adm-field">
                  <label htmlFor="proj-title">Project Title *</label>
                  <input
                    id="proj-title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. PulseMetrics Analytics"
                    required
                  />
                  {formErrors.title && <span className="adm-field-err">{formErrors.title}</span>}
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-slug">URL Slug (auto if blank)</label>
                  <input
                    id="proj-slug"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="pulsemetrics-analytics"
                  />
                </div>
              </div>

              <div className="adm-form-row-3">
                <div className="adm-field">
                  <label htmlFor="proj-cat">Category</label>
                  <select id="proj-cat" value={form.category} onChange={(e) => handleCategoryChange(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-cat-label">Badge Label</label>
                  <input
                    id="proj-cat-label"
                    value={form.categoryLabel}
                    onChange={(e) => setForm({ ...form, categoryLabel: e.target.value })}
                    placeholder="Web App"
                  />
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-date">Completion Date</label>
                  <input
                    id="proj-date"
                    type="date"
                    value={form.completionDate}
                    onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="proj-short">Short Description *</label>
                <textarea
                  id="proj-short"
                  rows={2}
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  placeholder="Concise summary displayed on the project card..."
                  required
                />
                {formErrors.shortDescription && <span className="adm-field-err">{formErrors.shortDescription}</span>}
              </div>

              <div className="adm-field">
                <label htmlFor="proj-summary">Full Description / Case Study</label>
                <textarea
                  id="proj-summary"
                  rows={4}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="Detailed architecture, challenges solved, and outcomes..."
                />
              </div>

              <div className="adm-form-row">
                <div className="adm-field">
                  <label htmlFor="proj-tech">Technologies Used (comma-separated)</label>
                  <input
                    id="proj-tech"
                    value={form.techStackText}
                    onChange={(e) => setForm({ ...form, techStackText: e.target.value })}
                    placeholder="React, Node.js, PostgreSQL, Express"
                  />
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-order">Display Order</label>
                  <input
                    id="proj-order"
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm({ ...form, order: e.target.value })}
                  />
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="proj-highlights">Key Highlights (one per line)</label>
                <textarea
                  id="proj-highlights"
                  rows={3}
                  value={form.highlightsText}
                  onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                  placeholder="Achieved 99 Lighthouse Performance score&#10;Built real-time WebSocket stream"
                />
              </div>

              <div className="adm-form-row-3">
                <div className="adm-field">
                  <label htmlFor="proj-live">Live Project URL</label>
                  <input
                    id="proj-live"
                    type="url"
                    value={form.liveUrl}
                    onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                    placeholder="https://example.com"
                  />
                  {formErrors.liveUrl && <span className="adm-field-err">{formErrors.liveUrl}</span>}
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-github">GitHub Repository URL</label>
                  <input
                    id="proj-github"
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                    placeholder="https://github.com/user/repo"
                  />
                  {formErrors.githubUrl && <span className="adm-field-err">{formErrors.githubUrl}</span>}
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-action">Card Button Label</label>
                  <input
                    id="proj-action"
                    value={form.actionLabel}
                    onChange={(e) => setForm({ ...form, actionLabel: e.target.value })}
                    placeholder="Live / Demo / Docs"
                  />
                </div>
              </div>

              {/* Thumbnail Image Upload */}
              <div className="adm-upload-box">
                <div className="adm-upload-head">
                  <div>
                    <strong>Thumbnail Image</strong>
                    <p className="adm-muted-xs">Upload a PNG, JPG, WebP, or GIF (max 5MB), or pick a fallback artwork style.</p>
                  </div>
                  <div className="adm-upload-actions">
                    <label className="adm-btn adm-btn-secondary adm-btn-sm">
                      <ImagePlus size={14} />
                      <span>{uploadingThumb ? 'Uploading...' : 'Upload Thumbnail'}</span>
                      <input type="file" accept="image/*" hidden onChange={handleThumbnailUpload} disabled={uploadingThumb} />
                    </label>
                    {form.thumbnailUrl && (
                      <button
                        type="button"
                        className="adm-btn adm-btn-ghost adm-btn-sm"
                        onClick={() => setForm((prev) => ({ ...prev, thumbnailUrl: '', thumbVariant: 'pulse' }))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {form.thumbnailUrl ? (
                  <div className="adm-thumb-preview">
                    <img src={form.thumbnailUrl} alt="Thumbnail preview" />
                  </div>
                ) : (
                  <div className="adm-field" style={{ marginTop: 10 }}>
                    <label htmlFor="proj-variant">Fallback Artwork Style</label>
                    <select
                      id="proj-variant"
                      value={form.thumbVariant}
                      onChange={(e) => setForm({ ...form, thumbVariant: e.target.value })}
                    >
                      {THUMB_VARIANTS.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Multiple Gallery Images */}
              <div className="adm-upload-box">
                <div className="adm-upload-head">
                  <div>
                    <strong>Project Gallery Images ({form.images.length}/12)</strong>
                    <p className="adm-muted-xs">Additional screenshots displayed inside the project Case Study modal.</p>
                  </div>
                  <label className="adm-btn adm-btn-secondary adm-btn-sm">
                    <ImagePlus size={14} />
                    <span>{uploadingGallery ? 'Uploading...' : 'Add Images'}</span>
                    <input type="file" accept="image/*" multiple hidden onChange={handleGalleryUpload} disabled={uploadingGallery} />
                  </label>
                </div>
                {form.images.length > 0 && (
                  <div className="adm-gallery-grid">
                    {form.images.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="adm-gallery-item">
                        <img src={url} alt={`Gallery ${idx + 1}`} />
                        <button
                          type="button"
                          className="adm-gallery-del"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx)
                            }))
                          }
                          aria-label="Remove image"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="adm-toggles-row">
                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  <span>Mark as Featured Project</span>
                </label>

                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  />
                  <span>Published on Public Portfolio</span>
                </label>
              </div>

              <div className="adm-modal-footer">
                <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? It will immediately disappear from your public portfolio.`}
        confirmLabel="Delete Project"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
