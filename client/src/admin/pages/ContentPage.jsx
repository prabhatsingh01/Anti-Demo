import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../api';

const TABS = [
  { id: 'hero', label: 'Hero & General' },
  { id: 'about', label: 'About, Services & Timeline' },
  { id: 'skills', label: 'Skills & Technologies' },
  { id: 'contact', label: 'Contact, Social & Footer' },
  { id: 'seo', label: 'SEO & Meta' }
];

export default function ContentPage() {
  const { notify } = useOutletContext();
  const [activeTab, setActiveTab] = useState('hero');
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/content')
      .then((res) => {
        if (!active) return;
        const s = res.settings || {};
        setForm({
          ...s,
          heroRolesText: (s.heroRoles || []).join(', '),
          aboutParagraphsText: (s.aboutParagraphs || []).join('\n\n'),
          heroMetrics: s.heroMetrics || [],
          aboutPillars: s.aboutPillars || [],
          skillCategories: s.skillCategories || [],
          services: s.services || [],
          experience: s.experience || [],
          education: s.education || [],
          socialLinks: s.socialLinks || { github: '', linkedin: '', twitter: '', website: '' },
          footerLinks: s.footerLinks || []
        });
      })
      .catch((err) => notify(err.message || 'Failed to load website content.', 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        heroRoles: form.heroRolesText
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean),
        aboutParagraphs: form.aboutParagraphsText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
      };

      const res = await apiRequest('/api/admin/content', {
        method: 'PUT',
        body: payload
      });
      const updated = res.settings;
      setForm((prev) => ({
        ...prev,
        ...updated,
        heroRolesText: (updated.heroRoles || []).join(', '),
        aboutParagraphsText: (updated.aboutParagraphs || []).join('\n\n')
      }));
      notify('Website content saved and published to live portfolio');
    } catch (err) {
      notify(err.message || 'Failed to save website content.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="adm-loading-box">
        <div className="adm-spinner" />
        <p>Loading website content...</p>
      </div>
    );
  }

  const updateListItem = (key, idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    }));
  };

  const addListItem = (key, template) => {
    setForm((prev) => ({ ...prev, [key]: [...prev[key], template] }));
  };

  const removeListItem = (key, idx) => {
    setForm((prev) => ({ ...prev, [key]: prev[key].filter((_, i) => i !== idx) }));
  };

  return (
    <form onSubmit={handleSave} className="adm-stack-lg">
      <div className="adm-toolbar">
        <div className="adm-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`adm-tab${activeTab === t.id ? ' active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
          <Save size={16} />
          <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
        </button>
      </div>

      {/* TAB 1: HERO & GENERAL */}
      {activeTab === 'hero' && (
        <div className="adm-card adm-form">
          <h2>General &amp; Hero Section</h2>
          <div className="adm-form-row">
            <div className="adm-field">
              <label htmlFor="site-title">Website Title</label>
              <input
                id="site-title"
                value={form.siteTitle || ''}
                onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="hero-badge">Availability Badge</label>
              <input
                id="hero-badge"
                value={form.heroBadge || ''}
                onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
              />
            </div>
          </div>

          <div className="adm-field">
            <label htmlFor="site-desc">Website Description</label>
            <textarea
              id="site-desc"
              rows={2}
              value={form.siteDescription || ''}
              onChange={(e) => setForm({ ...form, siteDescription: e.target.value })}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="hero-heading">Hero Heading</label>
            <input
              id="hero-heading"
              value={form.heroHeading || ''}
              onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="hero-sub">Hero Subtitle</label>
            <textarea
              id="hero-sub"
              rows={2}
              value={form.heroSubtitle || ''}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="hero-roles">Typing Roles (comma-separated)</label>
            <input
              id="hero-roles"
              value={form.heroRolesText}
              onChange={(e) => setForm({ ...form, heroRolesText: e.target.value })}
            />
          </div>

          <div className="adm-subblock">
            <div className="adm-subblock-head">
              <h3>Hero Highlight Metrics</h3>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => addListItem('heroMetrics', { value: '10+', label: 'New Metric' })}
              >
                <Plus size={14} /> Add Metric
              </button>
            </div>
            {form.heroMetrics.map((m, idx) => (
              <div key={idx} className="adm-inline-row">
                <input
                  value={m.value}
                  placeholder="4+"
                  onChange={(e) => updateListItem('heroMetrics', idx, 'value', e.target.value)}
                />
                <input
                  value={m.label}
                  placeholder="Years Building"
                  onChange={(e) => updateListItem('heroMetrics', idx, 'label', e.target.value)}
                />
                <button
                  type="button"
                  className="adm-icon-btn danger"
                  onClick={() => removeListItem('heroMetrics', idx)}
                  aria-label="Remove metric"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ABOUT, SERVICES, EXPERIENCE & EDUCATION */}
      {activeTab === 'about' && (
        <div className="adm-stack-lg">
          <div className="adm-card adm-form">
            <h2>About Section</h2>
            <div className="adm-form-row">
              <div className="adm-field">
                <label>Eyebrow Label</label>
                <input
                  value={form.aboutEyebrow || ''}
                  onChange={(e) => setForm({ ...form, aboutEyebrow: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>About Heading</label>
                <input
                  value={form.aboutHeading || ''}
                  onChange={(e) => setForm({ ...form, aboutHeading: e.target.value })}
                />
              </div>
            </div>

            <div className="adm-field">
              <label>About Subtitle</label>
              <input
                value={form.aboutSubtitle || ''}
                onChange={(e) => setForm({ ...form, aboutSubtitle: e.target.value })}
              />
            </div>

            <div className="adm-field">
              <label>Lead Paragraph</label>
              <textarea
                rows={2}
                value={form.aboutLead || ''}
                onChange={(e) => setForm({ ...form, aboutLead: e.target.value })}
              />
            </div>

            <div className="adm-field">
              <label>About Body Paragraphs (separate paragraphs with a blank line)</label>
              <textarea
                rows={5}
                value={form.aboutParagraphsText}
                onChange={(e) => setForm({ ...form, aboutParagraphsText: e.target.value })}
              />
            </div>

            <div className="adm-form-row">
              <div className="adm-field">
                <label>Experience Badge</label>
                <input
                  value={form.aboutExperienceLabel || ''}
                  onChange={(e) => setForm({ ...form, aboutExperienceLabel: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Specialty Badge</label>
                <input
                  value={form.aboutSpecialtyLabel || ''}
                  onChange={(e) => setForm({ ...form, aboutSpecialtyLabel: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Services */}
          <div className="adm-card adm-form">
            <div className="adm-subblock-head">
              <h2>Services</h2>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => addListItem('services', { title: '', description: '', icon: 'code' })}
              >
                <Plus size={14} /> Add Service
              </button>
            </div>
            {form.services.length === 0 && <p className="adm-muted-sm">No services added yet.</p>}
            {form.services.map((srv, idx) => (
              <div key={idx} className="adm-repeat-card">
                <div className="adm-inline-row">
                  <input
                    value={srv.title}
                    placeholder="Service title (e.g. Full-Stack PERN Development)"
                    onChange={(e) => updateListItem('services', idx, 'title', e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-icon-btn danger"
                    onClick={() => removeListItem('services', idx)}
                    aria-label="Remove service"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={srv.description}
                  placeholder="Service description..."
                  onChange={(e) => updateListItem('services', idx, 'description', e.target.value)}
                />
              </div>
            ))}
          </div>

          {/* Experience */}
          <div className="adm-card adm-form">
            <div className="adm-subblock-head">
              <h2>Experience</h2>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => addListItem('experience', { role: '', company: '', period: '', description: '' })}
              >
                <Plus size={14} /> Add Experience
              </button>
            </div>
            {form.experience.map((exp, idx) => (
              <div key={idx} className="adm-repeat-card">
                <div className="adm-form-row-3">
                  <input
                    value={exp.role}
                    placeholder="Role / Title"
                    onChange={(e) => updateListItem('experience', idx, 'role', e.target.value)}
                  />
                  <input
                    value={exp.company}
                    placeholder="Company"
                    onChange={(e) => updateListItem('experience', idx, 'company', e.target.value)}
                  />
                  <div className="adm-inline-row">
                    <input
                      value={exp.period}
                      placeholder="2023 — Present"
                      onChange={(e) => updateListItem('experience', idx, 'period', e.target.value)}
                    />
                    <button
                      type="button"
                      className="adm-icon-btn danger"
                      onClick={() => removeListItem('experience', idx)}
                      aria-label="Remove experience"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={exp.description}
                  placeholder="Summary of responsibilities and achievements..."
                  onChange={(e) => updateListItem('experience', idx, 'description', e.target.value)}
                />
              </div>
            ))}
          </div>

          {/* Education */}
          <div className="adm-card adm-form">
            <div className="adm-subblock-head">
              <h2>Education</h2>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => addListItem('education', { degree: '', institution: '', period: '', description: '' })}
              >
                <Plus size={14} /> Add Education
              </button>
            </div>
            {form.education.map((edu, idx) => (
              <div key={idx} className="adm-repeat-card">
                <div className="adm-form-row-3">
                  <input
                    value={edu.degree}
                    placeholder="Degree / Certificate"
                    onChange={(e) => updateListItem('education', idx, 'degree', e.target.value)}
                  />
                  <input
                    value={edu.institution}
                    placeholder="Institution"
                    onChange={(e) => updateListItem('education', idx, 'institution', e.target.value)}
                  />
                  <div className="adm-inline-row">
                    <input
                      value={edu.period}
                      placeholder="2018 — 2022"
                      onChange={(e) => updateListItem('education', idx, 'period', e.target.value)}
                    />
                    <button
                      type="button"
                      className="adm-icon-btn danger"
                      onClick={() => removeListItem('education', idx)}
                      aria-label="Remove education"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={edu.description}
                  placeholder="Details..."
                  onChange={(e) => updateListItem('education', idx, 'description', e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SKILLS & TECHNOLOGIES */}
      {activeTab === 'skills' && (
        <div className="adm-card adm-form">
          <div className="adm-subblock-head">
            <h2>Skills &amp; Technology Categories</h2>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              onClick={() =>
                addListItem('skillCategories', {
                  id: `cat-${Date.now()}`,
                  title: 'New Category',
                  subtitle: 'Short description',
                  accent: 'sky',
                  bars: [{ label: 'Skill Name', level: 85 }],
                  tags: ['Tag 1']
                })
              }
            >
              <Plus size={14} /> Add Category
            </button>
          </div>

          <div className="adm-form-row">
            <div className="adm-field">
              <label>Section Heading</label>
              <input
                value={form.skillsHeading || ''}
                onChange={(e) => setForm({ ...form, skillsHeading: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Section Subtitle</label>
              <input
                value={form.skillsSubtitle || ''}
                onChange={(e) => setForm({ ...form, skillsSubtitle: e.target.value })}
              />
            </div>
          </div>

          {form.skillCategories.map((cat, cIdx) => (
            <div key={cat.id || cIdx} className="adm-repeat-card">
              <div className="adm-form-row-3">
                <input
                  value={cat.title}
                  placeholder="Category Title"
                  onChange={(e) => updateListItem('skillCategories', cIdx, 'title', e.target.value)}
                />
                <input
                  value={cat.subtitle}
                  placeholder="Subtitle"
                  onChange={(e) => updateListItem('skillCategories', cIdx, 'subtitle', e.target.value)}
                />
                <div className="adm-inline-row">
                  <select
                    value={cat.accent || 'sky'}
                    onChange={(e) => updateListItem('skillCategories', cIdx, 'accent', e.target.value)}
                  >
                    <option value="sky">Sky Blue</option>
                    <option value="indigo">Indigo</option>
                    <option value="amber">Amber</option>
                  </select>
                  <button
                    type="button"
                    className="adm-icon-btn danger"
                    onClick={() => removeListItem('skillCategories', cIdx)}
                    aria-label="Remove category"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="adm-field">
                <label>Tags (comma-separated)</label>
                <input
                  value={(cat.tags || []).join(', ')}
                  onChange={(e) =>
                    updateListItem(
                      'skillCategories',
                      cIdx,
                      'tags',
                      e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                    )
                  }
                />
              </div>

              <div className="adm-subblock">
                <div className="adm-subblock-head">
                  <span className="adm-muted-sm">Skill Bars</span>
                  <button
                    type="button"
                    className="adm-btn adm-btn-ghost adm-btn-sm"
                    onClick={() =>
                      updateListItem('skillCategories', cIdx, 'bars', [
                        ...(cat.bars || []),
                        { label: 'New Skill', level: 80 }
                      ])
                    }
                  >
                    <Plus size={13} /> Add Skill Bar
                  </button>
                </div>
                {(cat.bars || []).map((bar, bIdx) => (
                  <div key={bIdx} className="adm-inline-row">
                    <input
                      value={bar.label}
                      placeholder="Skill name"
                      onChange={(e) => {
                        const nextBars = cat.bars.map((b, i) =>
                          i === bIdx ? { ...b, label: e.target.value } : b
                        );
                        updateListItem('skillCategories', cIdx, 'bars', nextBars);
                      }}
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      style={{ maxWidth: 90 }}
                      value={bar.level}
                      onChange={(e) => {
                        const nextBars = cat.bars.map((b, i) =>
                          i === bIdx ? { ...b, level: Number(e.target.value) } : b
                        );
                        updateListItem('skillCategories', cIdx, 'bars', nextBars);
                      }}
                    />
                    <button
                      type="button"
                      className="adm-icon-btn danger"
                      onClick={() => {
                        const nextBars = cat.bars.filter((_, i) => i !== bIdx);
                        updateListItem('skillCategories', cIdx, 'bars', nextBars);
                      }}
                      aria-label="Remove bar"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: CONTACT, SOCIAL, RESUME & FOOTER */}
      {activeTab === 'contact' && (
        <div className="adm-stack-lg">
          <div className="adm-card adm-form">
            <h2>Contact Information</h2>
            <div className="adm-form-row">
              <div className="adm-field">
                <label>Contact Section Heading</label>
                <input
                  value={form.contactHeading || ''}
                  onChange={(e) => setForm({ ...form, contactHeading: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Contact Subtitle</label>
                <input
                  value={form.contactSubtitle || ''}
                  onChange={(e) => setForm({ ...form, contactSubtitle: e.target.value })}
                />
              </div>
            </div>

            <div className="adm-field">
              <label>Contact Lead Text</label>
              <textarea
                rows={2}
                value={form.contactLead || ''}
                onChange={(e) => setForm({ ...form, contactLead: e.target.value })}
              />
            </div>

            <div className="adm-form-row-3">
              <div className="adm-field">
                <label>Public Email</label>
                <input
                  type="email"
                  value={form.contactEmail || ''}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Public Phone</label>
                <input
                  value={form.contactPhone || ''}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Location</label>
                <input
                  value={form.contactLocation || ''}
                  onChange={(e) => setForm({ ...form, contactLocation: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="adm-card adm-form">
            <h2>Social Media Links &amp; Resume URL</h2>
            <div className="adm-form-row">
              <div className="adm-field">
                <label>GitHub URL</label>
                <input
                  value={form.socialLinks?.github || ''}
                  onChange={(e) =>
                    setForm({ ...form, socialLinks: { ...form.socialLinks, github: e.target.value } })
                  }
                />
              </div>
              <div className="adm-field">
                <label>LinkedIn URL</label>
                <input
                  value={form.socialLinks?.linkedin || ''}
                  onChange={(e) =>
                    setForm({ ...form, socialLinks: { ...form.socialLinks, linkedin: e.target.value } })
                  }
                />
              </div>
              <div className="adm-field">
                <label>X / Twitter URL</label>
                <input
                  value={form.socialLinks?.twitter || ''}
                  onChange={(e) =>
                    setForm({ ...form, socialLinks: { ...form.socialLinks, twitter: e.target.value } })
                  }
                />
              </div>
              <div className="adm-field">
                <label>Personal Website URL</label>
                <input
                  value={form.socialLinks?.website || ''}
                  onChange={(e) =>
                    setForm({ ...form, socialLinks: { ...form.socialLinks, website: e.target.value } })
                  }
                />
              </div>
            </div>

            <div className="adm-field">
              <label>Resume / CV Link (or upload PDF from Profile page)</label>
              <input
                value={form.resumeUrl || ''}
                onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
                placeholder="/uploads/... or https://..."
              />
            </div>
          </div>

          <div className="adm-card adm-form">
            <div className="adm-subblock-head">
              <h2>Footer Content</h2>
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => addListItem('footerLinks', { label: 'Link', url: '#home' })}
              >
                <Plus size={14} /> Add Footer Link
              </button>
            </div>
            <div className="adm-field">
              <label>Footer Copy</label>
              <input
                value={form.footerText || ''}
                onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              />
            </div>
            {form.footerLinks.map((lnk, idx) => (
              <div key={idx} className="adm-inline-row">
                <input
                  value={lnk.label}
                  placeholder="Label"
                  onChange={(e) => updateListItem('footerLinks', idx, 'label', e.target.value)}
                />
                <input
                  value={lnk.url}
                  placeholder="#projects or https://..."
                  onChange={(e) => updateListItem('footerLinks', idx, 'url', e.target.value)}
                />
                <button
                  type="button"
                  className="adm-icon-btn danger"
                  onClick={() => removeListItem('footerLinks', idx)}
                  aria-label="Remove link"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SEO & META */}
      {activeTab === 'seo' && (
        <div className="adm-card adm-form">
          <h2>SEO Title &amp; Meta Description</h2>
          <div className="adm-field">
            <label htmlFor="seo-title">SEO Page Title</label>
            <input
              id="seo-title"
              value={form.seoTitle || ''}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
            />
          </div>
          <div className="adm-field">
            <label htmlFor="seo-desc">Meta Description</label>
            <textarea
              id="seo-desc"
              rows={3}
              maxLength={320}
              value={form.seoDescription || ''}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
            />
            <span className="adm-muted-xs">{(form.seoDescription || '').length} / 160 recommended characters</span>
          </div>

          <div className="adm-seo-preview">
            <span className="adm-muted-xs">Search Engine Preview</span>
            <div className="adm-seo-title">{form.seoTitle || form.siteTitle}</div>
            <div className="adm-seo-url">https://yourdomain.com/</div>
            <div className="adm-seo-desc">{form.seoDescription || form.siteDescription}</div>
          </div>
        </div>
      )}
    </form>
  );
}
