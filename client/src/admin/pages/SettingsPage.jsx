import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, Database, MailCheck, RefreshCw, Save, Server, XCircle } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../AuthContext';

export default function SettingsPage() {
  const { notify, theme, onToggleTheme } = useOutletContext();
  const { admin } = useAuth();

  const [emailStatus, setEmailStatus] = useState(null);
  const [health, setHealth] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState(null);

  const [emailSignature, setEmailSignature] = useState('');
  const [notifyOnInquiry, setNotifyOnInquiry] = useState(true);
  const [fullSettings, setFullSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/admin/email-status'),
      apiRequest('/api/health'),
      apiRequest('/api/admin/content')
    ])
      .then(([em, hl, ct]) => {
        setEmailStatus(em);
        setHealth(hl);
        setFullSettings(ct.settings || {});
        setEmailSignature(ct.settings?.emailSignature || '');
        setNotifyOnInquiry(ct.settings?.notifyOnInquiry !== false);
      })
      .catch((err) => notify(err.message || 'Failed to load settings.', 'error'));
  }, [notify]);

  const handleVerifySmtp = async () => {
    setVerifying(true);
    setVerifyMsg(null);
    try {
      const res = await apiRequest('/api/admin/email-verify', { method: 'POST' });
      setVerifyMsg({ ok: true, text: res.message });
    } catch (err) {
      setVerifyMsg({ ok: false, text: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    if (!fullSettings) return;
    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/content', {
        method: 'PUT',
        body: {
          ...fullSettings,
          emailSignature,
          notifyOnInquiry
        }
      });
      setFullSettings(res.settings);
      notify('Communication preferences saved');
    } catch (err) {
      notify(err.message || 'Failed to save preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-stack-lg">
      {/* System & Database Health */}
      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2>
              <Database size={18} style={{ verticalAlign: 'text-bottom', marginRight: 8 }} />
              Database &amp; Runtime Status
            </h2>
          </div>
          <div className="adm-kv-list">
            <div className="adm-kv-row">
              <span>PostgreSQL Status</span>
              <span className={`adm-pill ${health?.database === 'connected' ? 'status-converted' : 'status-failed'}`}>
                {health?.database === 'connected' ? 'Connected' : 'Fallback'}
              </span>
            </div>
            <div className="adm-kv-row">
              <span>Signed-in Admin</span>
              <strong>{admin?.email}</strong>
            </div>
            <div className="adm-kv-row">
              <span>Dashboard Theme</span>
              <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={onToggleTheme}>
                Current: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>
          </div>
        </div>

        {/* SMTP Email Configuration */}
        <div className="adm-card">
          <div className="adm-card-head">
            <h2>
              <Server size={18} style={{ verticalAlign: 'text-bottom', marginRight: 8 }} />
              Server Email Provider (SMTP)
            </h2>
            <button
              type="button"
              className="adm-btn adm-btn-secondary adm-btn-sm"
              onClick={handleVerifySmtp}
              disabled={verifying}
            >
              <RefreshCw size={14} className={verifying ? 'adm-spin' : ''} />
              <span>{verifying ? 'Testing...' : 'Test Connection'}</span>
            </button>
          </div>

          {emailStatus && (
            <div className="adm-kv-list">
              <div className="adm-kv-row">
                <span>Configuration</span>
                <span className={`adm-pill ${emailStatus.configured ? 'status-converted' : 'status-failed'}`}>
                  {emailStatus.configured ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                  <span>{emailStatus.configured ? 'Configured' : 'Not Configured'}</span>
                </span>
              </div>
              <div className="adm-kv-row">
                <span>SMTP Host</span>
                <code>{emailStatus.host || 'Not set'}</code>
              </div>
              <div className="adm-kv-row">
                <span>Sender Address</span>
                <code>{emailStatus.fromEmail || 'Not set'}</code>
              </div>
              {!emailStatus.configured && (
                <div className="adm-alert adm-alert-warn" style={{ marginTop: 8 }}>
                  Required in <code>server/.env</code>:{' '}
                  <code>SMTP_HOST</code>, <code>SMTP_PORT</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code>,{' '}
                  <code>SMTP_FROM_EMAIL</code>.
                </div>
              )}
              {verifyMsg && (
                <div className={`adm-alert ${verifyMsg.ok ? 'adm-alert-success' : 'adm-alert-error'}`} style={{ marginTop: 8 }}>
                  {verifyMsg.text}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Email Preferences */}
      <form onSubmit={handleSavePrefs} className="adm-card adm-form">
        <div className="adm-card-head">
          <h2>
            <MailCheck size={18} style={{ verticalAlign: 'text-bottom', marginRight: 8 }} />
            Reply Template &amp; Notification Preferences
          </h2>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>

        <div className="adm-field">
          <label htmlFor="email-sig">Default Reply Email Signature</label>
          <textarea
            id="email-sig"
            rows={4}
            value={emailSignature}
            onChange={(e) => setEmailSignature(e.target.value)}
          />
        </div>

        <label className="adm-checkbox-row">
          <input
            type="checkbox"
            checked={notifyOnInquiry}
            onChange={(e) => setNotifyOnInquiry(e.target.checked)}
          />
          <span>Forward new public contact form inquiries to my inbox when email relay is configured</span>
        </label>
      </form>
    </div>
  );
}
