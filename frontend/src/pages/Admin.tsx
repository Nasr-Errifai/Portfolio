import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AnalyticsStats, Certificate, ContactMessage, Content, DayStat, Health,
  NamedStat, Profile, Project, SectionKey,
} from '../types';
import { API_URL, api, fetchContent } from '../api';

type Tab = 'overview' | 'projects' | 'certificates' | 'profile' | 'messages' | 'analytics' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '◧' },
  { id: 'analytics', label: 'Analytics', icon: '↗' },
  { id: 'projects', label: 'Projects', icon: '▦' },
  { id: 'certificates', label: 'Certificates', icon: '✦' },
  { id: 'profile', label: 'Profile & Site', icon: '◎' },
  { id: 'messages', label: 'Messages', icon: '✉' },
  { id: 'settings', label: 'Settings / Help', icon: '⚙' },
];

const SECTION_LABELS: { key: SectionKey; label: string }[] = [
  { key: 'about', label: 'About' },
  { key: 'projects', label: 'Projects' },
  { key: 'hirelink', label: 'HireLink case study' },
  { key: 'skills', label: 'Skills' },
  { key: 'education', label: 'Education' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'contact', label: 'Contact' },
];

const emptyProject: Omit<Project, 'id'> = {
  slug: '', title: '', featured: false, visible: true, sort_order: 0,
  problem: '', description: '', tags: [], github: '', live: '', execute: '',
};
const emptyCertificate: Omit<Certificate, 'id'> = {
  title: '', issuer: '', topic: '', verify_url: '', image_url: '', credential_id: '', visible: true, sort_order: 0,
};

function fmtDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function fmtDay(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
}

function StatCard({ label, value, hint, accent }: {
  label: string; value: number | string; hint?: string; accent?: boolean;
}) {
  return (
    <div className={`dash-stat${accent ? ' dash-stat-accent' : ''}`}>
      <p className="mono dash-stat-label">{label}</p>
      <p className="dash-stat-value">{value}</p>
      {hint && <p className="muted dash-stat-hint">{hint}</p>}
    </div>
  );
}

function VisitsChart({ perDay }: { perDay: DayStat[] }) {
  const max = Math.max(1, ...perDay.map((d) => d.visits));
  const width = 720;
  const height = 230;
  const pad = 34;
  const slot = (width - pad * 2) / Math.max(1, perDay.length);
  const barWidth = Math.min(34, slot * 0.62);
  return (
    <div className="dash-chart-wrap">
      <svg className="dash-chart" viewBox={`0 0 ${width} ${height}`} role="img"
        aria-label={`Visits per day, last ${perDay.length} days. Maximum ${max} visits in one day.`}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad} x2={width - pad}
            y1={height - 42 - (height - 80) * f} y2={height - 42 - (height - 80) * f}
            className="dash-chart-grid" />
        ))}
        {perDay.map((day, i) => {
          const barHeight = (day.visits / max) * (height - 80);
          const x = pad + i * slot + (slot - barWidth) / 2;
          const y = height - 42 - barHeight;
          return (
            <g key={day.date}>
              <title>{`${fmtDay(day.date)}: ${day.visits} visits, ${day.unique_visitors} unique`}</title>
              <rect x={x} y={y} width={barWidth} height={Math.max(barHeight, 2)} rx={5}
                className={i === perDay.length - 1 ? 'dash-bar dash-bar-today' : 'dash-bar'} />
              <text x={x + barWidth / 2} y={y - 7} textAnchor="middle" className="dash-chart-value">
                {day.visits}
              </text>
              {(i % 2 === 0 || i === perDay.length - 1) && (
                <text x={x + barWidth / 2} y={height - 18} textAnchor="middle" className="dash-chart-label">
                  {fmtDay(day.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="mono muted">Last 14 days · orange bar = today (UTC)</p>
    </div>
  );
}

function TopList({ title, items, empty }: { title: string; items: NamedStat[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.visits));
  return (
    <div className="card dash-panel">
      <h3>{title}</h3>
      {items.length === 0
        ? <p className="muted">{empty}</p>
        : items.map((item) => (
          <div className="dash-top-row" key={item.name}>
            <span className="dash-top-name" title={item.name}>{item.name}</span>
            <span className="dash-top-track" aria-hidden="true">
              <span className="dash-top-fill" style={{ width: `${(item.visits / max) * 100}%` }} />
            </span>
            <strong>{item.visits}</strong>
          </div>
        ))}
    </div>
  );
}

function RecentVisits({ stats, limit }: { stats: AnalyticsStats; limit?: number }) {
  const visits = limit ? stats.recent_visits.slice(0, limit) : stats.recent_visits;
  if (stats.total_visits === 0) {
    return (
      <div className="dash-empty">
        <p className="dash-empty-icon" aria-hidden="true">↗</p>
        <h3>No visits yet — share your link</h3>
        <p className="muted">
          Send <a href="https://nasr-errifai.github.io" target="_blank" rel="noreferrer">
            nasr-errifai.github.io</a> to recruiters and on LinkedIn.
          Every real visit will appear here with its date and time.
        </p>
      </div>
    );
  }
  return (
    <div className="dash-table-wrap">
      <table>
        <thead>
          <tr><th>When</th><th>Page</th><th>From</th><th>Device</th><th>Browser</th></tr>
        </thead>
        <tbody>
          {visits.map((visit, i) => (
            <tr key={`${visit.created_at}-${i}`}>
              <td className="mono">{fmtDateTime(visit.created_at)}</td>
              <td>{visit.path}</td>
              <td>{visit.referrer || 'Direct'}</td>
              <td>{visit.device}</td>
              <td>{visit.browser}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Toggle({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <button type="button" className={`dash-toggle${checked ? ' is-on' : ''}`}
      role="switch" aria-checked={checked} aria-label={label}
      onClick={() => onChange(!checked)}>
      <span className="dash-toggle-knob" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

function Skeleton() {
  return (
    <div aria-label="Loading dashboard" aria-busy="true">
      <div className="dash-stats">
        {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="dash-skeleton" />)}
      </div>
      <div className="dash-skeleton dash-skeleton-wide" />
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('adminToken') ?? '');
  const [tokenInput, setTokenInput] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [content, setContent] = useState<Content | null>(null);
  const [fromApi, setFromApi] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [editingProject, setEditingProject] = useState<number | null>(null);
  const [certForm, setCertForm] = useState(emptyCertificate);
  const [editingCert, setEditingCert] = useState<number | null>(null);
  const [projectSearch, setProjectSearch] = useState('');
  const [certSearch, setCertSearch] = useState('');
  const [profileDraft, setProfileDraft] = useState<Profile | null>(null);
  const [profileDirty, setProfileDirty] = useState(false);

  const loadAll = useCallback(async (activeToken: string) => {
    setLoading(true);
    try {
      const [{ content: c, fromApi: live }, msgs, analytics, healthResult] = await Promise.all([
        fetchContent(activeToken),
        api.listMessages(activeToken),
        api.analyticsStats(activeToken),
        api.health().catch(() => null),
      ]);
      setContent(c);
      setFromApi(live);
      setMessages(msgs);
      setStats(analytics);
      setHealth(healthResult);
      setError('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Request failed.';
      if (message.startsWith('401')) {
        sessionStorage.removeItem('adminToken');
        setToken('');
        setError('Token refused by the API. Check ADMIN_TOKEN in backend/.env, then log in again.');
      } else {
        setError(`Could not load the dashboard (${message}). Is the backend running on port 8000?`);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) void loadAll(token);
  }, [token, loadAll]);

  useEffect(() => {
    if (content && !profileDirty) setProfileDraft(content.profile);
  }, [content, profileDirty]);

  const unread = useMemo(() => messages.filter((m) => !m.read).length, [messages]);

  function login(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem('adminToken', tokenInput.trim());
    setError('');
    setToken(tokenInput.trim());
  }

  function logout() {
    sessionStorage.removeItem('adminToken');
    setToken('');
    setContent(null);
    setMessages([]);
    setStats(null);
    setTab('overview');
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
      await loadAll(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed. Is the backend running on port 8000?');
    }
  }

  if (!token) {
    return (
      <main className="dash-login">
        <div className="card dash-login-card">
          <p className="mono section-label">/ Admin dashboard</p>
          <h1>Welcome back, Nasr</h1>
          <p className="muted">
            See who visited your portfolio, read messages, and control the main
            site. Enter the admin token from <code>backend/.env</code> (ADMIN_TOKEN).
            It is kept only in this browser tab.
          </p>
          {error && <p className="notice error" role="alert">{error}</p>}
          <form onSubmit={login}>
            <div className="field">
              <label htmlFor="token">Admin token</label>
              <input id="token" type="password" required value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)} autoComplete="current-password"
                placeholder="Your ADMIN_TOKEN" />
            </div>
            <button className="btn btn-action" type="submit" style={{ width: '100%', justifyContent: 'center' }}>
              Open dashboard
            </button>
          </form>
          <p><a href="/">← Back to the site</a></p>
        </div>
      </main>
    );
  }

  const projects = content?.projects ?? [];
  const certificates = content?.certificates ?? [];
  const shownProjects = projects.filter((p) =>
    `${p.title} ${p.slug} ${p.tags.join(' ')}`.toLowerCase().includes(projectSearch.toLowerCase()));
  const shownCerts = certificates.filter((c) =>
    `${c.title} ${c.issuer} ${c.topic}`.toLowerCase().includes(certSearch.toLowerCase()));

  function moveProject(project: Project, direction: -1 | 1) {
    const ids = projects.map((p) => p.id);
    const index = ids.indexOf(project.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run(() => api.reorderProjects(token, ids), 'Project order saved.');
  }

  function moveCertificate(certificate: Certificate, direction: -1 | 1) {
    const ids = certificates.map((c) => c.id);
    const index = ids.indexOf(certificate.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run(() => api.reorderCertificates(token, ids), 'Certificate order saved.');
  }

  function patchProject(project: Project, patch: Partial<Project>, success: string) {
    const { id, ...rest } = { ...project, ...patch };
    void run(() => api.updateProject(token, id, rest), success);
  }

  function patchCertificate(certificate: Certificate, patch: Partial<Certificate>, success: string) {
    const { id, ...rest } = { ...certificate, ...patch };
    void run(() => api.updateCertificate(token, id, rest), success);
  }

  return (
    <div className="dash">
      <aside className="dash-sidebar">
        <div className="dash-brand">
          <p className="mono section-label">/ Dashboard</p>
          <strong>Nasr Errifai</strong>
          <span className="muted">Portfolio control</span>
        </div>
        <nav className="dash-nav" aria-label="Dashboard">
          {TABS.map((item) => (
            <button key={item.id} type="button"
              className={`dash-nav-item${tab === item.id ? ' is-active' : ''}`}
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => setTab(item.id)}>
              <span aria-hidden="true">{item.icon}</span> {item.label}
              {item.id === 'messages' && unread > 0 && (
                <span className="dash-badge" aria-label={`${unread} unread`}>{unread}</span>
              )}
              {item.id === 'projects' && <span className="dash-nav-count">{projects.length}</span>}
              {item.id === 'certificates' && <span className="dash-nav-count">{certificates.length}</span>}
            </button>
          ))}
        </nav>
        <div className="dash-sidebar-foot">
          <p className="mono muted">
            {health ? `● API ${health.storage}` : fromApi ? '● API connected' : '○ API offline'}
          </p>
          <a className="btn" href="/" target="_blank" rel="noreferrer">View site ↗</a>
          <button className="btn" type="button" onClick={logout}>Log out</button>
        </div>
      </aside>

      <main className="dash-main">
        <header className="dash-header">
          <div>
            <p className="mono section-label">/ {TABS.find((t) => t.id === tab)?.label}</p>
            <h1>
              {tab === 'overview' && 'Your portfolio at a glance'}
              {tab === 'analytics' && 'Who visited, and when'}
              {tab === 'projects' && 'Control your projects'}
              {tab === 'certificates' && 'Control your certificates'}
              {tab === 'profile' && 'Profile & main site'}
              {tab === 'messages' && 'Contact messages'}
              {tab === 'settings' && 'Settings & help'}
            </h1>
          </div>
          <button className="btn" type="button" onClick={() => void loadAll(token)} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </header>

        {error && <p className="notice error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        {loading && !content ? <Skeleton /> : null}

        {content && stats && tab === 'overview' && (
          <>
            <div className="dash-stats">
              <StatCard label="Total visits" value={stats.total_visits} accent
                hint="Real tracked visits only" />
              <StatCard label="Unique visitors" value={stats.unique_visitors}
                hint="Different browsers" />
              <StatCard label="Visits today" value={stats.visits_today}
                hint={`${stats.visits_last_7_days} in the last 7 days`} />
              <StatCard label="Messages" value={messages.length}
                hint={unread ? `${unread} unread` : 'All read'} />
              <StatCard label="Projects" value={projects.length}
                hint={`${projects.filter((p) => p.visible !== false).length} visible on site`} />
              <StatCard label="Certificates" value={certificates.length}
                hint={`${certificates.filter((c) => c.visible !== false).length} visible on site`} />
            </div>

            <div className="card dash-panel">
              <div className="dash-panel-head">
                <h2>Visits — last 14 days</h2>
                <button className="chip" type="button" onClick={() => setTab('analytics')}>
                  Full analytics →
                </button>
              </div>
              <VisitsChart perDay={stats.per_day} />
            </div>

            <div className="dash-two">
              <div className="card dash-panel">
                <div className="dash-panel-head">
                  <h2>Recent visits</h2>
                  <button className="chip" type="button" onClick={() => setTab('analytics')}>See all</button>
                </div>
                <RecentVisits stats={stats} limit={8} />
              </div>
              <div className="card dash-panel">
                <h2>Quick actions</h2>
                <div className="dash-actions">
                  <button className="btn btn-action" type="button" onClick={() => setTab('projects')}>
                    + Add / edit a project
                  </button>
                  <button className="btn" type="button" onClick={() => setTab('certificates')}>
                    + Add a certificate
                  </button>
                  <button className="btn" type="button" onClick={() => setTab('profile')}>
                    Edit headline & availability
                  </button>
                  <button className="btn" type="button" onClick={() => setTab('messages')}>
                    Read messages{unread ? ` (${unread} new)` : ''}
                  </button>
                  <a className="btn" href="https://nasr-errifai.github.io" target="_blank" rel="noreferrer">
                    Open live site ↗
                  </a>
                </div>
                <p className="muted">
                  Storage: <strong>{health?.storage ?? (fromApi ? 'api' : 'offline fallback')}</strong>.
                  Changes you save here appear on the main site when it loads data from this API.
                </p>
              </div>
            </div>
          </>
        )}

        {stats && tab === 'analytics' && (
          <>
            <div className="dash-stats">
              <StatCard label="Total visits" value={stats.total_visits} accent />
              <StatCard label="Unique visitors" value={stats.unique_visitors} />
              <StatCard label="Today" value={stats.visits_today} />
              <StatCard label="Last 7 days" value={stats.visits_last_7_days} />
              <StatCard label="Last 30 days" value={stats.visits_last_30_days} />
              <StatCard label="Mobile share"
                value={stats.total_visits
                  ? `${Math.round(((stats.devices.find((d) => d.name === 'mobile')?.visits ?? 0) / stats.total_visits) * 100)}%`
                  : '—'} />
            </div>
            <div className="card dash-panel">
              <h2>Visits per day</h2>
              <VisitsChart perDay={stats.per_day} />
            </div>
            <div className="dash-three">
              <TopList title="Top pages" items={stats.top_pages} empty="No page visits yet." />
              <TopList title="Where visitors come from" items={stats.top_referrers}
                empty="No referrers yet. “Direct” means the link was typed or shared in an app." />
              <TopList title="Devices" items={stats.devices} empty="No device data yet." />
            </div>
            <div className="card dash-panel">
              <h2>Recent visits (newest first)</h2>
              <RecentVisits stats={stats} />
              <p className="muted">
                Privacy: only a hashed visitor id, page, referrer origin, device and
                browser are stored. Raw IP addresses are never stored, and visits to
                this admin page are not counted.
              </p>
            </div>
          </>
        )}

        {content && tab === 'projects' && (
          <>
            <div className="dash-toolbar">
              <input type="search" aria-label="Search projects" placeholder="Search projects…"
                value={projectSearch} onChange={(e) => setProjectSearch(e.target.value)} />
              <span className="muted">{shownProjects.length} of {projects.length} projects</span>
            </div>
            <div className="dash-list">
              {shownProjects.map((project) => {
                const index = projects.findIndex((p) => p.id === project.id);
                return (
                  <article className={`card dash-item${project.visible === false ? ' is-hidden' : ''}`} key={project.id}>
                    <div className="dash-item-main">
                      <h3>{project.title} {project.featured && <span className="badge">★ Featured</span>}
                        {project.visible === false && <span className="badge dash-badge-hidden">Hidden</span>}</h3>
                      <p className="muted">{project.problem}</p>
                      <div className="tags">{project.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                      <p className="mono muted">{project.slug} · order {index + 1}</p>
                    </div>
                    <div className="dash-item-actions">
                      <Toggle label="Visible" checked={project.visible !== false}
                        onChange={(v) => patchProject(project, { visible: v }, v ? 'Project shown on site.' : 'Project hidden from site.')} />
                      <Toggle label="Featured" checked={project.featured}
                        onChange={(v) => patchProject(project, { featured: v }, 'Featured flag saved.')} />
                      <div className="dash-row">
                        <button className="chip" type="button" aria-label={`Move ${project.title} up`}
                          disabled={index === 0} onClick={() => moveProject(project, -1)}>↑</button>
                        <button className="chip" type="button" aria-label={`Move ${project.title} down`}
                          disabled={index === projects.length - 1} onClick={() => moveProject(project, 1)}>↓</button>
                        <button className="chip" type="button"
                          onClick={() => { setProjectForm(project); setEditingProject(project.id); }}>Edit</button>
                        <button className="chip dash-danger" type="button" onClick={() => {
                          if (confirm(`Delete project "${project.title}"?`)) {
                            void run(() => api.deleteProject(token, project.id), 'Project deleted.');
                          }
                        }}>Delete</button>
                      </div>
                    </div>
                  </article>
                );
              })}
              {shownProjects.length === 0 && (
                <div className="dash-empty"><h3>No projects found</h3>
                  <p className="muted">Try another search, or add a project below.</p></div>
              )}
            </div>

            <form className="card dash-panel dash-form" onSubmit={(e) => {
              e.preventDefault();
              void run(() => editingProject
                ? api.updateProject(token, editingProject, projectForm)
                : api.createProject(token, projectForm),
                editingProject ? 'Project updated.' : 'Project added.');
              setProjectForm(emptyProject); setEditingProject(null);
            }}>
              <h2>{editingProject ? 'Edit project' : 'Add a project'}</h2>
              <div className="dash-form-grid">
                {(['title', 'slug', 'problem', 'github', 'live', 'execute'] as const).map((key) => (
                  <div className="field" key={key}>
                    <label htmlFor={`pr-${key}`}>{key}</label>
                    <input id={`pr-${key}`} required={key === 'title' || key === 'slug'}
                      value={projectForm[key]}
                      onChange={(e) => setProjectForm({ ...projectForm, [key]: e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="field">
                <label htmlFor="pr-description">description</label>
                <textarea id="pr-description" value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="pr-tags">tags (comma separated)</label>
                <input id="pr-tags" value={projectForm.tags.join(', ')}
                  onChange={(e) => setProjectForm({
                    ...projectForm,
                    tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                  })} />
              </div>
              <div className="dash-row">
                <Toggle label="Visible on site" checked={projectForm.visible !== false}
                  onChange={(v) => setProjectForm({ ...projectForm, visible: v })} />
                <Toggle label="Featured" checked={projectForm.featured}
                  onChange={(v) => setProjectForm({ ...projectForm, featured: v })} />
              </div>
              <div className="admin-bar">
                <button className="btn btn-action" type="submit">
                  {editingProject ? 'Save project' : 'Add project'}
                </button>
                {editingProject && (
                  <button className="btn" type="button"
                    onClick={() => { setProjectForm(emptyProject); setEditingProject(null); }}>Cancel</button>
                )}
              </div>
            </form>
          </>
        )}

        {content && tab === 'certificates' && (
          <>
            <div className="dash-toolbar">
              <input type="search" aria-label="Search certificates" placeholder="Search certificates…"
                value={certSearch} onChange={(e) => setCertSearch(e.target.value)} />
              <span className="muted">{shownCerts.length} of {certificates.length} certificates · no dates shown</span>
            </div>
            <div className="dash-list">
              {shownCerts.map((certificate) => {
                const index = certificates.findIndex((c) => c.id === certificate.id);
                return (
                  <article className={`card dash-item${certificate.visible === false ? ' is-hidden' : ''}`} key={certificate.id}>
                    <div className="dash-item-main">
                      <p className="mono section-label">{certificate.topic}</p>
                      <h3>{certificate.title}
                        {certificate.visible === false && <span className="badge dash-badge-hidden"> Hidden</span>}</h3>
                      <p className="muted">{certificate.issuer}</p>
                      {certificate.verify_url
                        ? <a href={certificate.verify_url} target="_blank" rel="noreferrer">Verify link ↗</a>
                        : <p className="mono muted">No verification link yet</p>}
                      {certificate.image_url && (
                        <a href={certificate.image_url} target="_blank" rel="noreferrer">
                          <img className="dash-cert-thumb" src={certificate.image_url}
                            alt={`Certificate image: ${certificate.title}`} loading="lazy" />
                        </a>
                      )}
                      <div className="field">
                        <label htmlFor={`cert-img-${certificate.id}`}>
                          {certificate.image_url ? 'Replace certificate image' : 'Upload certificate image'} (PNG/JPG/WebP)
                        </label>
                        <input id={`cert-img-${certificate.id}`} type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            void run(() => api.uploadCertificateImage(token, certificate.id, file),
                              'Certificate image uploaded — it now shows on the main site.');
                            e.target.value = '';
                          }} />
                      </div>
                    </div>
                    <div className="dash-item-actions">
                      <Toggle label="Visible" checked={certificate.visible !== false}
                        onChange={(v) => patchCertificate(certificate, { visible: v }, v ? 'Certificate shown on site.' : 'Certificate hidden from site.')} />
                      <div className="dash-row">
                        <button className="chip" type="button" aria-label={`Move ${certificate.title} up`}
                          disabled={index === 0} onClick={() => moveCertificate(certificate, -1)}>↑</button>
                        <button className="chip" type="button" aria-label={`Move ${certificate.title} down`}
                          disabled={index === certificates.length - 1} onClick={() => moveCertificate(certificate, 1)}>↓</button>
                        <button className="chip" type="button"
                          onClick={() => { setCertForm(certificate); setEditingCert(certificate.id); }}>Edit</button>
                        <button className="chip dash-danger" type="button" onClick={() => {
                          if (confirm(`Delete certificate "${certificate.title}"?`)) {
                            void run(() => api.deleteCertificate(token, certificate.id), 'Certificate deleted.');
                          }
                        }}>Delete</button>
                      </div>
                    </div>
                  </article>
                );
              })}
              {shownCerts.length === 0 && (
                <div className="dash-empty"><h3>No certificates found</h3>
                  <p className="muted">Try another search, or add a certificate below.</p></div>
              )}
            </div>

            <form className="card dash-panel dash-form" onSubmit={(e) => {
              e.preventDefault();
              void run(() => editingCert
                ? api.updateCertificate(token, editingCert, certForm)
                : api.createCertificate(token, certForm),
                editingCert ? 'Certificate updated.' : 'Certificate added.');
              setCertForm(emptyCertificate); setEditingCert(null);
            }}>
              <h2>{editingCert ? 'Edit certificate' : 'Add a certificate'}</h2>
              <div className="dash-form-grid">
                {(['title', 'issuer', 'topic', 'verify_url', 'credential_id'] as const).map((key) => (
                  <div className="field" key={key}>
                    <label htmlFor={`ce-${key}`}>{key.replace('_', ' ')}</label>
                    <input id={`ce-${key}`} required={key !== 'verify_url' && key !== 'credential_id'} value={certForm[key]}
                      onChange={(e) => setCertForm({ ...certForm, [key]: e.target.value })} />
                  </div>
                ))}
              </div>
              <Toggle label="Visible on site" checked={certForm.visible !== false}
                onChange={(v) => setCertForm({ ...certForm, visible: v })} />
              <div className="admin-bar">
                <button className="btn btn-action" type="submit">
                  {editingCert ? 'Save certificate' : 'Add certificate'}
                </button>
                {editingCert && (
                  <button className="btn" type="button"
                    onClick={() => { setCertForm(emptyCertificate); setEditingCert(null); }}>Cancel</button>
                )}
              </div>
            </form>
          </>
        )}

        {content && profileDraft && tab === 'profile' && (
          <div className="dash-two dash-profile-grid">
            <form className="card dash-panel dash-form" onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await api.updateProfile(token, profileDraft);
                setProfileDirty(false);
              }, 'Profile & site settings saved.');
            }}>
              <h2>Profile</h2>
              <div className="dash-form-grid">
                {(['name', 'role', 'school', 'location', 'headline', 'availability',
                  'internship_length', 'email', 'linkedin', 'github', 'website'] as const).map((key) => (
                  <div className="field" key={key}>
                    <label htmlFor={`p-${key}`}>{key.replace('_', ' ')}</label>
                    <input id={`p-${key}`} value={profileDraft[key]}
                      onChange={(e) => {
                        setProfileDirty(true);
                        setProfileDraft({ ...profileDraft, [key]: e.target.value });
                      }} />
                  </div>
                ))}
              </div>
              <div className="dash-form-grid">
                <div className="field">
                  <label htmlFor="p-photo-upload">Photo (PNG/JPG/WebP, max 5 MB)</label>
                  <input id="p-photo-upload" type="file" accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void run(async () => {
                        const r = await api.uploadAsset(token, 'photo', file);
                        setProfileDraft({ ...profileDraft, photo: r.url });
                      }, 'Photo uploaded — the main site now shows the new photo.');
                      e.target.value = '';
                    }} />
                </div>
                <div className="field">
                  <label htmlFor="p-cv-upload">CV (PDF, max 10 MB)</label>
                  <input id="p-cv-upload" type="file" accept="application/pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void run(async () => {
                        const r = await api.uploadAsset(token, 'cv', file);
                        setProfileDraft({ ...profileDraft, cv: r.url });
                      }, 'CV uploaded — Download CV now serves the new file.');
                      e.target.value = '';
                    }} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="p-about">About</label>
                <textarea id="p-about" value={profileDraft.about}
                  onChange={(e) => {
                    setProfileDirty(true);
                    setProfileDraft({ ...profileDraft, about: e.target.value });
                  }} />
              </div>
              <div className="field">
                <label htmlFor="p-services">What I can do (one per line)</label>
                <textarea id="p-services" value={profileDraft.services.join('\n')}
                  onChange={(e) => {
                    setProfileDirty(true);
                    setProfileDraft({
                      ...profileDraft,
                      services: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                    });
                  }} />
              </div>
              <div className="field">
                <label htmlFor="p-languages">Languages (one per line: Name | Level)</label>
                <textarea id="p-languages"
                  value={profileDraft.languages.map((l) => `${l.name} | ${l.level}`).join('\n')}
                  onChange={(e) => {
                    setProfileDirty(true);
                    setProfileDraft({
                      ...profileDraft,
                      languages: e.target.value.split('\n').filter(Boolean).map((line) => {
                        const [name, level] = line.split('|').map((part) => part.trim());
                        return { name: name ?? '', level: level ?? '' };
                      }),
                    });
                  }} />
              </div>

              <h2 style={{ marginTop: 32 }}>Main site sections</h2>
              <p className="muted">Turn a section off to hide it from the public site and its menu.</p>
              <div className="dash-section-toggles">
                {SECTION_LABELS.map(({ key, label }) => (
                  <Toggle key={key} label={label}
                    checked={profileDraft.sections?.[key] !== false}
                    onChange={(v) => {
                      setProfileDirty(true);
                      setProfileDraft({
                        ...profileDraft,
                        sections: { ...(profileDraft.sections ?? {}), [key]: v },
                      });
                    }} />
                ))}
              </div>
              <div className="admin-bar">
                <button className="btn btn-action" type="submit">Save profile & site</button>
                {profileDirty && <span className="mono muted">Unsaved changes</span>}
              </div>
            </form>

            <div className="card dash-panel dash-preview" aria-label="Hero preview">
              <p className="mono section-label">Live hero preview</p>
              <p className="mono muted">
                AI &amp; Data Science · {profileDraft.school} · {profileDraft.location}
              </p>
              <h2 className="dash-preview-title">{profileDraft.headline}</h2>
              <p className="muted">
                Hi, I&apos;m {profileDraft.name}, an {profileDraft.role} at {profileDraft.school}.
              </p>
              <p><span className="badge">{profileDraft.availability}</span></p>
              {profileDraft.internship_length && (
                <p className="muted">Internship length: {profileDraft.internship_length}</p>
              )}
              <div className="hero-actions">
                <span className="btn btn-action">View projects</span>
                <span className="btn">Download CV</span>
              </div>
              <img className="dash-preview-photo" src={profileDraft.photo} alt={profileDraft.name} />
              <p className="muted">
                This preview updates while you type. Press “Save profile &amp; site”
                to publish the change to the API.
              </p>
            </div>
          </div>
        )}

        {tab === 'messages' && (
          <>
            <div className="dash-stats dash-stats-small">
              <StatCard label="All messages" value={messages.length} accent />
              <StatCard label="Unread" value={unread} />
              <StatCard label="Read" value={messages.length - unread} />
            </div>
            {messages.length === 0
              ? (
                <div className="dash-empty">
                  <p className="dash-empty-icon" aria-hidden="true">✉</p>
                  <h3>No messages yet</h3>
                  <p className="muted">Messages sent from the contact form appear here.</p>
                </div>
              )
              : (
                <div className="dash-list">
                  {messages.map((message) => (
                    <article className={`card dash-item${message.read ? '' : ' dash-unread'}`} key={message.id}>
                      <div className="dash-item-main">
                        <h3>{message.subject || '(no subject)'}
                          {!message.read && <span className="badge"> New</span>}</h3>
                        <p><strong>{message.name}</strong>{' '}
                          <a href={`mailto:${message.email}`}>{message.email}</a></p>
                        <p>{message.message}</p>
                        <p className="mono muted">
                          {message.created_at ? fmtDateTime(message.created_at) : ''}
                        </p>
                      </div>
                      <div className="dash-item-actions">
                        <a className="chip" href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject || 'Your message'}`)}`}>
                          Reply by email
                        </a>
                        {message.read
                          ? (
                            <button className="chip" type="button" onClick={() => void run(
                              () => api.markMessageUnread(token, message.id), 'Marked as unread.')}>
                              Mark unread
                            </button>
                          )
                          : (
                            <button className="chip" type="button" onClick={() => void run(
                              () => api.markMessageRead(token, message.id), 'Marked as read.')}>
                              Mark read
                            </button>
                          )}
                        <button className="chip dash-danger" type="button" onClick={() => {
                          if (confirm(`Delete message from ${message.name}?`)) {
                            void run(() => api.deleteMessage(token, message.id), 'Message deleted.');
                          }
                        }}>Delete</button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
          </>
        )}

        {tab === 'settings' && (
          <div className="dash-two">
            <div className="card dash-panel">
              <h2>Connection status</h2>
              <ul className="dash-status-list">
                <li><span>Backend API</span>
                  <strong>{health ? '● Connected' : '○ Not reachable'}</strong></li>
                <li><span>API address</span><code>{API_URL}</code></li>
                <li><span>Storage mode</span>
                  <strong>{health?.storage === 'supabase' ? 'Supabase (PostgreSQL)' : 'Local JSON file'}</strong></li>
                <li><span>Content source</span>
                  <strong>{fromApi ? 'Live API data' : 'Bundled fallback data'}</strong></li>
                <li><span>Analytics</span>
                  <strong>{stats ? `${stats.total_visits} visits recorded` : '—'}</strong></li>
              </ul>
              <button className="btn" type="button" onClick={() => void loadAll(token)}>
                ↻ Check again
              </button>
            </div>
            <div className="card dash-panel">
              <h2>Useful links</h2>
              <div className="dash-actions">
                <a className="btn btn-action" href="https://nasr-errifai.github.io" target="_blank" rel="noreferrer">
                  Live site ↗
                </a>
                <a className="btn" href="/" target="_blank" rel="noreferrer">Local site ↗</a>
                <a className="btn" href="https://github.com/Nasr-Errifai" target="_blank" rel="noreferrer">
                  GitHub profile ↗
                </a>
                <a className="btn" href="https://supabase.com/dashboard/project/qnbitdbshziiepnnahpb"
                  target="_blank" rel="noreferrer">Supabase dashboard ↗</a>
                <a className="btn" href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
                  API documentation ↗
                </a>
              </div>
            </div>
            <div className="card dash-panel">
              <h2>How analytics works</h2>
              <ol className="dash-help">
                <li>A visitor opens your main site (not this admin page).</li>
                <li>The site sends one small signal to <code>POST /api/analytics/visit</code>.</li>
                <li>The backend stores the date/time, page, where they came from,
                  device and browser — with a hashed visitor id, never an IP address.</li>
                <li>You see totals, unique visitors, charts and recent visits here.</li>
              </ol>
              <p className="muted">
                In Supabase mode, run <code>supabase/analytics.sql</code> and{' '}
                <code>supabase/dashboard.sql</code> once in the SQL Editor.
              </p>
            </div>
            <div className="card dash-panel">
              <h2>Control the main site</h2>
              <ul className="dash-help">
                <li><strong>Projects / Certificates:</strong> add, edit, hide, feature and reorder.</li>
                <li><strong>Profile &amp; Site:</strong> headline, availability, links and section on/off.</li>
                <li><strong>Messages:</strong> read, reply by email, mark read, delete.</li>
                <li>Saved changes come from the API, so the main site shows them on next load.</li>
              </ul>
              <p className="muted">
                Keep your admin token and Supabase service-role key secret.
                They belong only in <code>backend/.env</code>.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
