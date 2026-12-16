import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FolderKanban,
  Mail,
  MailCheck,
  MessageSquare,
  Plus,
  User
} from 'lucide-react';
import { apiRequest } from '../api';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function OverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/api/admin/overview')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="adm-loading-box">
        <div className="adm-spinner" />
        <p>Loading analytics...</p>
      </div>
    );
  }

  if (error) {
    return <div className="adm-alert adm-alert-error">{error}</div>;
  }

  const stats = data?.stats || {};
  const recentInquiries = data?.recentInquiries || [];
  const recentProjects = data?.recentProjects || [];
  const byCat = data?.projectsByCategory || [];
  const byMonth = data?.inquiriesByMonth || [];

  const maxMonthVal = Math.max(1, ...byMonth.map((m) => m.inquiries || 0));
  const totalCatCount = Math.max(1, byCat.reduce((sum, c) => sum + c.count, 0));

  const replyRate =
    stats.totalInquiries > 0 ? Math.round((stats.repliedInquiries / stats.totalInquiries) * 100) : 0;

  return (
    <div className="adm-stack-lg">
      {!data?.emailConfigured && (
        <div className="adm-alert adm-alert-warn">
          <AlertCircle size={18} />
          <div>
            <strong>SMTP email delivery is not configured yet.</strong> You can read and manage inquiries, and configure SMTP credentials in{' '}
            <code>server/.env</code> (see <Link to="/admin/settings">Settings</Link>) to enable direct email replies.
          </div>
        </div>
      )}

      {/* KPI Stat Cards */}
      <section className="adm-kpi-grid" aria-label="Key Metrics">
        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Total Projects</span>
            <span className="adm-kpi-icon sky">
              <FolderKanban size={18} />
            </span>
          </div>
          <div className="adm-kpi-value">{stats.totalProjects || 0}</div>
          <div className="adm-kpi-sub">
            {stats.publishedProjects || 0} published &bull; {stats.featuredProjects || 0} featured
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Total Inquiries</span>
            <span className="adm-kpi-icon indigo">
              <MessageSquare size={18} />
            </span>
          </div>
          <div className="adm-kpi-value">{stats.totalInquiries || 0}</div>
          <div className="adm-kpi-sub">
            {stats.pendingInquiries || 0} pending &bull; {stats.convertedInquiries || 0} converted
          </div>
        </div>

        <div className={`adm-kpi-card${stats.unreadInquiries > 0 ? ' highlight' : ''}`}>
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Unread Messages</span>
            <span className="adm-kpi-icon amber">
              <Mail size={18} />
            </span>
          </div>
          <div className="adm-kpi-value">{stats.unreadInquiries || 0}</div>
          <div className="adm-kpi-sub">
            {stats.unreadInquiries > 0 ? 'Awaiting your review' : 'All caught up'}
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Replied Messages</span>
            <span className="adm-kpi-icon green">
              <MailCheck size={18} />
            </span>
          </div>
          <div className="adm-kpi-value">{stats.repliedInquiries || 0}</div>
          <div className="adm-kpi-sub">
            {replyRate}% response rate &bull; {stats.sentEmails || 0} emails sent
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="adm-card">
        <div className="adm-card-head">
          <h2>Quick Actions</h2>
        </div>
        <div className="adm-quick-actions">
          <Link to="/admin/projects?new=1" className="adm-btn adm-btn-primary">
            <Plus size={16} />
            <span>Add New Project</span>
          </Link>
          <Link to="/admin/inquiries" className="adm-btn adm-btn-secondary">
            <MessageSquare size={16} />
            <span>Manage Inquiries ({stats.unreadInquiries || 0} unread)</span>
          </Link>
          <Link to="/admin/content" className="adm-btn adm-btn-secondary">
            <FileText size={16} />
            <span>Edit Website Content</span>
          </Link>
          <Link to="/admin/profile" className="adm-btn adm-btn-secondary">
            <User size={16} />
            <span>Update Profile</span>
          </Link>
        </div>
      </section>

      {/* Charts */}
      <section className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Inquiries vs. Replies (Recent Months)</h2>
          </div>
          {byMonth.length === 0 ? (
            <div className="adm-empty-inline">No inquiry history recorded yet.</div>
          ) : (
            <div className="adm-bar-chart">
              {byMonth.map((m) => (
                <div key={`${m.year}-${m.month}`} className="adm-bar-group">
                  <div className="adm-bars-pair">
                    <div
                      className="adm-bar primary"
                      style={{ height: `${Math.max(8, (m.inquiries / maxMonthVal) * 120)}px` }}
                      title={`${m.inquiries} inquiries`}
                    />
                    <div
                      className="adm-bar success"
                      style={{ height: `${Math.max(m.replied ? 8 : 2, (m.replied / maxMonthVal) * 120)}px` }}
                      title={`${m.replied} replied`}
                    />
                  </div>
                  <span className="adm-bar-label">{MONTH_NAMES[(m.month - 1) % 12]}</span>
                  <span className="adm-bar-num">{m.inquiries}</span>
                </div>
              ))}
            </div>
          )}
          <div className="adm-chart-legend">
            <span><i className="dot primary" /> Inquiries</span>
            <span><i className="dot success" /> Replied</span>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Projects &amp; Inquiry Pipeline</h2>
          </div>
          <div className="adm-stack-md">
            <div>
              <div className="adm-subhead">Projects by Category</div>
              {byCat.length === 0 ? (
                <div className="adm-empty-inline">No projects created yet.</div>
              ) : (
                <div className="adm-progress-list">
                  {byCat.map((item) => (
                    <div key={item.category} className="adm-progress-row">
                      <div className="adm-progress-meta">
                        <span>{item.category}</span>
                        <strong>{item.count}</strong>
                      </div>
                      <div className="adm-progress-track">
                        <div
                          className="adm-progress-fill"
                          style={{ width: `${Math.round((item.count / totalCatCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="adm-pipeline-pills">
              <div className="adm-pipe-pill">
                <span>Pending</span>
                <strong>{stats.pendingInquiries || 0}</strong>
              </div>
              <div className="adm-pipe-pill">
                <span>Contacted</span>
                <strong>{stats.contactedInquiries || 0}</strong>
              </div>
              <div className="adm-pipe-pill">
                <span>Converted</span>
                <strong>{stats.convertedInquiries || 0}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Inquiries & Recent Project Updates */}
      <section className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Recent Client Inquiries</h2>
            <Link to="/admin/inquiries" className="adm-text-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {recentInquiries.length === 0 ? (
            <div className="adm-empty-inline">No client inquiries received yet.</div>
          ) : (
            <div className="adm-list">
              {recentInquiries.map((inq) => (
                <button
                  key={inq._id}
                  type="button"
                  className="adm-list-row"
                  onClick={() => navigate(`/admin/inquiries?id=${inq._id}`)}
                >
                  <div className="adm-list-main">
                    <div className="adm-list-title">
                      {!inq.isRead && <span className="adm-unread-dot" title="Unread" />}
                      <strong>{inq.name}</strong>
                      <span className="adm-muted-sm">{inq.email}</span>
                    </div>
                    <div className="adm-list-sub">{inq.subject}</div>
                  </div>
                  <div className="adm-list-right">
                    <span className={`adm-pill status-${inq.status}`}>{inq.status}</span>
                    <span className="adm-muted-xs">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Recent Project Updates</h2>
            <Link to="/admin/projects" className="adm-text-link">
              Manage <ArrowRight size={14} />
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="adm-empty-inline">No projects found.</div>
          ) : (
            <div className="adm-list">
              {recentProjects.map((proj) => (
                <Link key={proj._id} to="/admin/projects" className="adm-list-row">
                  <div className="adm-list-main">
                    <div className="adm-list-title">
                      <strong>{proj.title}</strong>
                      <span className="adm-pill neutral">{proj.categoryLabel}</span>
                    </div>
                    <div className="adm-list-sub">
                      Updated {new Date(proj.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="adm-list-right">
                    <span className={`adm-pill ${proj.published ? 'status-converted' : 'neutral'}`}>
                      {proj.published ? (
                        <>
                          <CheckCircle2 size={12} /> Published
                        </>
                      ) : (
                        'Draft'
                      )}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
