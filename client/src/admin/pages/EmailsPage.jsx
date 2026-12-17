import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail, Search, XCircle } from 'lucide-react';
import { apiRequest } from '../api';

export default function EmailsPage() {
  const { notify } = useOutletContext();
  const [emails, setEmails] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    if (search.trim()) qs.set('search', search.trim());

    apiRequest(`/api/admin/emails?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setEmails(res.emails || []);
        setConfig(res.emailConfig || null);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err.message || 'Failed to load email delivery logs.';
        setError(msg);
        notify(msg, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, search, notify]);

  return (
    <div className="adm-stack-lg">
      {config && (
        <div className={`adm-alert ${config.configured ? 'adm-alert-success' : 'adm-alert-warn'}`}>
          {config.configured ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <div>
            {config.configured ? (
              <>
                <strong>SMTP Provider Active:</strong> Sending from <code>{config.fromEmail}</code> via{' '}
                <code>{config.host}:{config.port}</code>.
              </>
            ) : (
              <>
                <strong>SMTP Not Configured:</strong> Missing <code>{(config.missingVars || []).join(', ')}</code> in{' '}
                <code>server/.env</code>. Configure SMTP in <Link to="/admin/settings">Settings</Link> to deliver replies.
              </>
            )}
          </div>
        </div>
      )}

      <div className="adm-toolbar">
        <div className="adm-toolbar-filters">
          <div className="adm-search-box">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search recipient email, name, or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-select">
            <option value="all">All Delivery Logs</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <Link to="/admin/inquiries" className="adm-btn adm-btn-primary">
          <Mail size={16} />
          <span>Compose via Inquiries</span>
        </Link>
      </div>

      {error ? (
        <div className="adm-alert adm-alert-error">{error}</div>
      ) : loading ? (
        <div className="adm-loading-box">
          <div className="adm-spinner" />
          <p>Loading email delivery logs...</p>
        </div>
      ) : emails.length === 0 ? (
        <div className="adm-empty-state">
          <Mail size={36} />
          <h3>No email replies yet</h3>
          <p>Replies sent to client inquiries will appear here with full delivery status.</p>
        </div>
      ) : (
        <div className="adm-table-card">
          <div className="adm-table-scroll">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Provider</th>
                  <th>Sent At</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {emails.map((em) => (
                  <tr key={em._id} onClick={() => setSelected(em)} style={{ cursor: 'pointer' }}>
                    <td>
                      <strong>{em.toName || em.toEmail}</strong>
                      <div className="adm-muted-xs">{em.toEmail}</div>
                    </td>
                    <td>
                      <div>{em.subject}</div>
                      {em.errorMessage && <div className="adm-field-err">{em.errorMessage}</div>}
                    </td>
                    <td>
                      <span className={`adm-pill ${em.status === 'sent' ? 'status-converted' : 'status-failed'}`}>
                        {em.status === 'sent' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        <span>{em.status === 'sent' ? 'Sent' : 'Failed'}</span>
                      </span>
                    </td>
                    <td className="adm-muted-sm">{em.provider}</td>
                    <td className="adm-muted-sm">{new Date(em.sentAt || em.createdAt).toLocaleString()}</td>
                    <td className="text-right">
                      {em.inquiryId?._id && (
                        <Link
                          to={`/admin/inquiries?id=${em.inquiryId._id}`}
                          className="adm-text-link"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Open Inquiry
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="adm-card">
          <div className="adm-card-head">
            <h3>{selected.subject}</h3>
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setSelected(null)}>
              Close Preview
            </button>
          </div>
          <p className="adm-muted-sm">
            To: {selected.toName} &lt;{selected.toEmail}&gt; &bull; Status: {selected.status}
          </p>
          <div className="adm-message-body" style={{ marginTop: 12 }}>
            {selected.bodyText}
          </div>
          {selected.errorMessage && (
            <div className="adm-alert adm-alert-error" style={{ marginTop: 12 }}>
              Delivery Error: {selected.errorMessage}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
