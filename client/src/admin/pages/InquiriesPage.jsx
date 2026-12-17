import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Mail,
  MailOpen,
  MessageSquare,
  Phone,
  Search,
  Send,
  Trash2,
  XCircle
} from 'lucide-react';
import { apiRequest } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `reply_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function InquiriesPage() {
  const { notify, refreshUnreadCount } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [inquiries, setInquiries] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [readFilter, setReadFilter] = useState(searchParams.get('isRead') || 'all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedId, setSelectedId] = useState(searchParams.get('id') || null);
  const [detail, setDetail] = useState(null);
  const [replies, setReplies] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
  const [sendingReply, setSendingReply] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState(null);
  const [emailConfigured, setEmailConfigured] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (readFilter === 'true' || readFilter === 'false') qs.set('isRead', readFilter);
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);

      const data = await apiRequest(`/api/admin/inquiries?${qs.toString()}`);
      setInquiries(data.inquiries || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      notify(err.message || 'Failed to load inquiries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, readFilter, dateFrom, dateTo, notify]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  useEffect(() => {
    apiRequest('/api/admin/email-status')
      .then((res) => setEmailConfigured(Boolean(res.configured)))
      .catch(() => {});
  }, []);

  const openInquiryDetail = useCallback(
    async (id) => {
      setSelectedId(id);
      setReplyFeedback(null);
      setDetailLoading(true);
      try {
        const res = await apiRequest(`/api/admin/inquiries/${id}`);
        let inq = res.inquiry;
        setReplies(res.replies || []);
        setReplySubject(`Re: ${inq.subject}`);
        setReplyBody('');
        setIdempotencyKey(makeIdempotencyKey());

        // Automatically mark as read when opened
        if (!inq.isRead) {
          const patched = await apiRequest(`/api/admin/inquiries/${id}`, {
            method: 'PATCH',
            body: { isRead: true }
          });
          inq = patched.inquiry;
          setInquiries((prev) => prev.map((item) => (item._id === id ? inq : item)));
          setUnreadCount((c) => Math.max(0, c - 1));
          refreshUnreadCount();
        }
        setDetail(inq);
      } catch (err) {
        setSelectedId(null);
        setDetail(null);
        notify(err.message || 'Could not load inquiry details.', 'error');
      } finally {
        setDetailLoading(false);
      }
    },
    [notify, refreshUnreadCount]
  );

  useEffect(() => {
    const paramId = searchParams.get('id');
    const paramIsRead = searchParams.get('isRead');

    if (paramIsRead === 'true' || paramIsRead === 'false') {
      setReadFilter(paramIsRead);
    }
    if (paramId) {
      openInquiryDetail(paramId);
    }
    if (paramId || paramIsRead === 'true' || paramIsRead === 'false') {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, openInquiryDetail, setSearchParams]);

  const handleUpdateInquiry = async (id, patch) => {
    try {
      const res = await apiRequest(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        body: patch
      });
      setInquiries((prev) => prev.map((item) => (item._id === id ? res.inquiry : item)));
      if (detail?._id === id) setDetail(res.inquiry);
      if (typeof patch.isRead === 'boolean') {
        await fetchInquiries();
        refreshUnreadCount();
      }
      notify('Inquiry updated');
    } catch (err) {
      notify(err.message || 'Update failed.', 'error');
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!detail || sendingReply) return;
    if (!replyBody.trim()) {
      setReplyFeedback({ type: 'error', text: 'Please write a response before sending.' });
      return;
    }

    setSendingReply(true);
    setReplyFeedback(null);
    try {
      const res = await apiRequest(`/api/admin/inquiries/${detail._id}/reply`, {
        method: 'POST',
        body: {
          subject: replySubject.trim() || `Re: ${detail.subject}`,
          message: replyBody.trim(),
          idempotencyKey
        }
      });

      setReplies((prev) => [res.reply, ...prev]);
      if (res.inquiry) {
        setDetail(res.inquiry);
        setInquiries((prev) => prev.map((item) => (item._id === detail._id ? res.inquiry : item)));
      }
      setReplyBody('');
      setIdempotencyKey(makeIdempotencyKey());
      setReplyFeedback({ type: 'success', text: res.message || 'Email reply sent!' });
      notify('Reply email delivered');
    } catch (err) {
      if (err.data?.reply) {
        setReplies((prev) => [err.data.reply, ...prev]);
      }
      if (err.data?.inquiry) {
        setDetail(err.data.inquiry);
        setInquiries((prev) => prev.map((item) => (item._id === detail._id ? err.data.inquiry : item)));
      }
      setIdempotencyKey(makeIdempotencyKey());
      setReplyFeedback({
        type: 'error',
        text: err.message || 'Email delivery failed.'
      });
      notify('Email reply was not delivered', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/inquiries/${deleteTarget._id}`, { method: 'DELETE' });
      setInquiries((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      if (detail?._id === deleteTarget._id) {
        setDetail(null);
        setSelectedId(null);
        setReplies([]);
      }
      setDeleteTarget(null);
      refreshUnreadCount();
      fetchInquiries();
      notify('Inquiry deleted');
    } catch (err) {
      notify(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="adm-stack-lg">
      {/* Filter Toolbar */}
      <div className="adm-toolbar adm-toolbar-wrap">
        <div className="adm-toolbar-filters">
          <div className="adm-search-box">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search name, email, company, subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-select">
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="contacted">Contacted</option>
            <option value="converted">Converted</option>
            <option value="archived">Archived</option>
          </select>

          <select value={readFilter} onChange={(e) => setReadFilter(e.target.value)} className="adm-select">
            <option value="all">All Messages</option>
            <option value="false">Unread ({unreadCount})</option>
            <option value="true">Read</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="adm-select"
            aria-label="Filter from date"
            title="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="adm-select"
            aria-label="Filter to date"
            title="To date"
          />
        </div>
      </div>

      {/* Split Master-Detail */}
      <div className={`adm-inbox-grid${selectedId ? ' has-selection' : ''}`}>
        {/* Left List */}
        <div className="adm-card adm-inbox-list-card">
          {loading ? (
            <div className="adm-loading-box">
              <div className="adm-spinner" />
              <p>Loading inquiries...</p>
            </div>
          ) : inquiries.length === 0 ? (
            <div className="adm-empty-state">
              <MessageSquare size={32} />
              <h3>No inquiries found</h3>
              <p>Client messages submitted from your portfolio contact form will appear here.</p>
            </div>
          ) : (
            <div className="adm-inbox-list">
              {inquiries.map((inq) => (
                <button
                  key={inq._id}
                  type="button"
                  className={`adm-inbox-item${selectedId === inq._id ? ' active' : ''}${!inq.isRead ? ' unread' : ''}`}
                  onClick={() => openInquiryDetail(inq._id)}
                >
                  <div className="adm-inbox-item-top">
                    <div className="adm-inbox-sender">
                      {!inq.isRead && <span className="adm-unread-dot" />}
                      <strong>{inq.name}</strong>
                    </div>
                    <span className="adm-muted-xs">{new Date(inq.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="adm-inbox-subject">{inq.subject}</div>
                  <div className="adm-inbox-meta">
                    <span className="adm-muted-xs">{inq.email}</span>
                    <div className="adm-inbox-badges">
                      <span className={`adm-pill status-${inq.status}`}>{inq.status}</span>
                      {inq.replyStatus === 'replied' && (
                        <span className="adm-pill status-converted">Replied</span>
                      )}
                      {inq.replyStatus === 'failed' && (
                        <span className="adm-pill status-failed">Reply Failed</span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Detail & Reply Pane */}
        <div className="adm-card adm-inbox-detail-card">
          {!selectedId ? (
            <div className="adm-empty-state">
              <MailOpen size={36} />
              <h3>Select an inquiry</h3>
              <p>Choose a client message from the list to read details, update status, or send an email reply.</p>
            </div>
          ) : detailLoading || !detail ? (
            <div className="adm-loading-box">
              <div className="adm-spinner" />
              <p>Loading message details...</p>
            </div>
          ) : (
            <div className="adm-stack-md">
              <div className="adm-detail-topbar">
                <button
                  type="button"
                  className="adm-btn adm-btn-ghost adm-btn-sm adm-mobile-only"
                  onClick={() => {
                    setSelectedId(null);
                    setDetail(null);
                  }}
                >
                  <ArrowLeft size={15} /> Back to Inbox
                </button>

                <div className="adm-detail-actions">
                  <select
                    value={detail.status}
                    onChange={(e) => handleUpdateInquiry(detail._id, { status: e.target.value })}
                    className="adm-select adm-select-sm"
                    aria-label="Inquiry status"
                  >
                    <option value="pending">Pending</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                    <option value="archived">Archived</option>
                  </select>

                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                    onClick={() => handleUpdateInquiry(detail._id, { isRead: !detail.isRead })}
                  >
                    {detail.isRead ? <Mail size={14} /> : <MailOpen size={14} />}
                    <span>{detail.isRead ? 'Mark Unread' : 'Mark Read'}</span>
                  </button>

                  <button
                    type="button"
                    className="adm-btn adm-btn-danger-ghost adm-btn-sm"
                    onClick={() => setDeleteTarget(detail)}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="adm-detail-header">
                <h2>{detail.subject}</h2>
                <div className="adm-detail-facts">
                  <span>
                    <Mail size={14} /> <a href={`mailto:${detail.email}`}>{detail.email}</a>
                  </span>
                  {detail.phone && (
                    <span>
                      <Phone size={14} /> {detail.phone}
                    </span>
                  )}
                  {detail.company && (
                    <span>
                      <Building2 size={14} /> {detail.company}
                    </span>
                  )}
                  <span>
                    <Calendar size={14} /> {new Date(detail.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="adm-message-body">{detail.message}</div>

              {/* Reply Composer */}
              <form onSubmit={handleSendReply} className="adm-reply-box adm-form">
                <div className="adm-subblock-head">
                  <h3>Reply to {detail.name}</h3>
                  {!emailConfigured && (
                    <Link to="/admin/settings" className="adm-pill status-failed">
                      SMTP Not Configured
                    </Link>
                  )}
                </div>

                {!emailConfigured && (
                  <div className="adm-alert adm-alert-warn">
                    <AlertCircle size={16} />
                    <span>
                      Configure <code>SMTP_HOST</code>, <code>SMTP_USER</code>, and <code>SMTP_PASS</code> in{' '}
                      <code>server/.env</code> to send real emails. Unconfigured attempts are recorded as failed and never faked.
                    </span>
                  </div>
                )}

                <div className="adm-field">
                  <label htmlFor="reply-subj">Subject</label>
                  <input
                    id="reply-subj"
                    value={replySubject}
                    onChange={(e) => setReplySubject(e.target.value)}
                    required
                  />
                </div>

                <div className="adm-field">
                  <label htmlFor="reply-msg">Response Message</label>
                  <textarea
                    id="reply-msg"
                    rows={5}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={`Write your customized response to ${detail.name}...`}
                    required
                  />
                </div>

                {replyFeedback && (
                  <div className={`adm-alert ${replyFeedback.type === 'success' ? 'adm-alert-success' : 'adm-alert-error'}`}>
                    {replyFeedback.text}
                  </div>
                )}

                <div>
                  <button type="submit" className="adm-btn adm-btn-primary" disabled={sendingReply}>
                    <Send size={15} />
                    <span>{sendingReply ? 'Sending Email...' : 'Send Email Reply'}</span>
                  </button>
                </div>
              </form>

              {/* Communication History */}
              <div className="adm-history-box">
                <h3>Communication History ({replies.length})</h3>
                {replies.length === 0 ? (
                  <p className="adm-muted-sm">No replies sent to this client yet.</p>
                ) : (
                  <div className="adm-history-list">
                    {replies.map((r) => (
                      <div key={r._id} className={`adm-history-item ${r.status}`}>
                        <div className="adm-history-head">
                          <strong>{r.subject}</strong>
                          <span className={`adm-pill ${r.status === 'sent' ? 'status-converted' : 'status-failed'}`}>
                            {r.status === 'sent' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                            <span>{r.status === 'sent' ? 'Delivered' : 'Failed'}</span>
                          </span>
                        </div>
                        <div className="adm-muted-xs">
                          To {r.toEmail} &bull; {new Date(r.sentAt || r.createdAt).toLocaleString()}
                        </div>
                        <p className="adm-history-body">{r.bodyText}</p>
                        {r.errorMessage && (
                          <div className="adm-history-error">Error: {r.errorMessage}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client Inquiry"
        message={`Delete the inquiry from "${deleteTarget?.name}" (${deleteTarget?.email}) and its reply history?`}
        confirmLabel="Delete Inquiry"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
