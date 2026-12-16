import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Eye, EyeOff, FileText, ImagePlus, KeyRound, Save, Upload } from 'lucide-react';
import { apiRequest, uploadImages, uploadResumePdf } from '../api';
import { useAuth } from '../AuthContext';

export default function ProfilePage() {
  const { notify } = useOutletContext();
  const { setAdmin } = useAuth();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/profile')
      .then((res) => {
        if (!active) return;
        const p = res.profile || {};
        setForm({
          ...p,
          skillsText: (p.skills || []).join(', '),
          socialLinks: p.socialLinks || { github: '', linkedin: '', twitter: '', website: '' }
        });
      })
      .catch((err) => notify(err.message || 'Failed to load profile.', 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await uploadImages([file], 'profile');
      const url = res.files?.[0]?.url;
      if (url) {
        setForm((prev) => ({ ...prev, avatarUrl: url }));
        notify('Profile picture uploaded (click Save Profile to publish)');
      }
    } catch (err) {
      notify(err.message || 'Profile picture upload failed.', 'error');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const res = await uploadResumePdf(file);
      if (res.file?.url) {
        setForm((prev) => ({
          ...prev,
          resumeUrl: res.file.url,
          resumeOriginalName: res.file.originalName
        }));
        notify('Resume PDF uploaded (click Save Profile to publish)');
      }
    } catch (err) {
      notify(err.message || 'Resume upload failed.', 'error');
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        skills: form.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      };
      const res = await apiRequest('/api/admin/profile', {
        method: 'PUT',
        body: payload
      });
      setForm((prev) => ({
        ...prev,
        ...res.profile,
        skillsText: (res.profile.skills || []).join(', ')
      }));
      setAdmin((prev) => (prev ? { ...prev, name: res.profile.name } : prev));
      notify('Profile updated and synced to public portfolio');
    } catch (err) {
      notify(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      notify('New password and confirmation do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      await apiRequest('/api/auth/password', {
        method: 'PUT',
        body: {
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword
        }
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify('Account password updated securely');
    } catch (err) {
      notify(err.message || 'Failed to update password.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="adm-loading-box">
        <div className="adm-spinner" />
        <p>Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="adm-stack-lg">
      <form onSubmit={handleSaveProfile} className="adm-card adm-form">
        <div className="adm-card-head">
          <h2>Public Profile Information</h2>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>

        {/* Avatar & Resume Row */}
        <div className="adm-form-row">
          <div className="adm-upload-box">
            <div className="adm-avatar-row">
              <div className="adm-avatar-lg">
                {form.avatarUrl ? (
                  <img src={form.avatarUrl} alt={form.name} />
                ) : (
                  <span>{form.brandInitials || 'PS'}</span>
                )}
              </div>
              <div className="adm-stack-sm">
                <strong>Profile Picture</strong>
                <div className="adm-upload-actions">
                  <label className="adm-btn adm-btn-secondary adm-btn-sm">
                    <ImagePlus size={14} />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" hidden onChange={handleAvatarUpload} disabled={uploadingAvatar} />
                  </label>
                  {form.avatarUrl && (
                    <button
                      type="button"
                      className="adm-btn adm-btn-ghost adm-btn-sm"
                      onClick={() => setForm({ ...form, avatarUrl: '' })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="adm-upload-box">
            <div className="adm-stack-sm">
              <strong>Resume / CV (PDF)</strong>
              <p className="adm-muted-xs">
                {form.resumeUrl
                  ? `Active file: ${form.resumeOriginalName || form.resumeUrl}`
                  : 'No resume PDF uploaded yet.'}
              </p>
              <div className="adm-upload-actions">
                <label className="adm-btn adm-btn-secondary adm-btn-sm">
                  <Upload size={14} />
                  <span>{uploadingResume ? 'Uploading...' : 'Upload PDF'}</span>
                  <input type="file" accept="application/pdf" hidden onChange={handleResumeUpload} disabled={uploadingResume} />
                </label>
                {form.resumeUrl && (
                  <a href={form.resumeUrl} target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-ghost adm-btn-sm">
                    <FileText size={14} /> Preview PDF
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="adm-form-row-3">
          <div className="adm-field">
            <label htmlFor="prof-name">Full Name *</label>
            <input
              id="prof-name"
              value={form.name || ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="adm-field">
            <label htmlFor="prof-initials">Brand Initials</label>
            <input
              id="prof-initials"
              maxLength={4}
              value={form.brandInitials || ''}
              onChange={(e) => setForm({ ...form, brandInitials: e.target.value })}
            />
          </div>
          <div className="adm-field">
            <label htmlFor="prof-title">Professional Title</label>
            <input
              id="prof-title"
              value={form.professionalTitle || ''}
              onChange={(e) => setForm({ ...form, professionalTitle: e.target.value })}
            />
          </div>
        </div>

        <div className="adm-field">
          <label htmlFor="prof-bio">Profile Description / Bio</label>
          <textarea
            id="prof-bio"
            rows={4}
            value={form.bio || ''}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div className="adm-form-row-3">
          <div className="adm-field">
            <label htmlFor="prof-email">Contact Email</label>
            <input
              id="prof-email"
              type="email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="adm-field">
            <label htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="adm-field">
            <label htmlFor="prof-location">Location</label>
            <input
              id="prof-location"
              value={form.location || ''}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
        </div>

        <div className="adm-form-row">
          <div className="adm-field">
            <label htmlFor="prof-avail">Availability Status</label>
            <input
              id="prof-avail"
              value={form.availabilityText || ''}
              onChange={(e) => setForm({ ...form, availabilityText: e.target.value })}
            />
          </div>
          <div className="adm-field">
            <label htmlFor="prof-skills">Professional Skills (comma-separated)</label>
            <input
              id="prof-skills"
              value={form.skillsText || ''}
              onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
            />
          </div>
        </div>

        <div className="adm-form-row">
          <div className="adm-field">
            <label>GitHub Profile</label>
            <input
              value={form.socialLinks?.github || ''}
              onChange={(e) =>
                setForm({ ...form, socialLinks: { ...form.socialLinks, github: e.target.value } })
              }
            />
          </div>
          <div className="adm-field">
            <label>LinkedIn Profile</label>
            <input
              value={form.socialLinks?.linkedin || ''}
              onChange={(e) =>
                setForm({ ...form, socialLinks: { ...form.socialLinks, linkedin: e.target.value } })
              }
            />
          </div>
          <div className="adm-field">
            <label>X / Twitter Profile</label>
            <input
              value={form.socialLinks?.twitter || ''}
              onChange={(e) =>
                setForm({ ...form, socialLinks: { ...form.socialLinks, twitter: e.target.value } })
              }
            />
          </div>
          <div className="adm-field">
            <label>Website</label>
            <input
              value={form.socialLinks?.website || ''}
              onChange={(e) =>
                setForm({ ...form, socialLinks: { ...form.socialLinks, website: e.target.value } })
              }
            />
          </div>
        </div>
      </form>

      {/* Account Password Update */}
      <form onSubmit={handleChangePassword} className="adm-card adm-form">
        <div className="adm-card-head">
          <h2>
            <KeyRound size={18} style={{ verticalAlign: 'text-bottom', marginRight: 8 }} />
            Change Admin Password
          </h2>
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-btn-sm"
            onClick={() => setShowPw((p) => !p)}
          >
            {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>{showPw ? 'Hide Passwords' : 'Show Passwords'}</span>
          </button>
        </div>

        <div className="adm-form-row-3">
          <div className="adm-field">
            <label htmlFor="pw-curr">Current Password</label>
            <input
              id="pw-curr"
              type={showPw ? 'text' : 'password'}
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              required
            />
          </div>
          <div className="adm-field">
            <label htmlFor="pw-new">New Password (8+ chars)</label>
            <input
              id="pw-new"
              type={showPw ? 'text' : 'password'}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              minLength={8}
              required
            />
          </div>
          <div className="adm-field">
            <label htmlFor="pw-conf">Confirm New Password</label>
            <input
              id="pw-conf"
              type={showPw ? 'text' : 'password'}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              minLength={8}
              required
            />
          </div>
        </div>

        <div>
          <button type="submit" className="adm-btn adm-btn-secondary" disabled={savingPw}>
            {savingPw ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
