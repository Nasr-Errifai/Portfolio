import { useEffect, useState } from 'react';
import type { Certificate, ContactMessage, Content, Project } from '../types';
import { api, fetchContent } from '../api';

const emptyProject: Omit<Project, 'id'> = {
  slug: '', title: '', featured: false, problem: '', description: '',
  tags: [], github: '', live: '', execute: '',
};
const emptyCertificate: Omit<Certificate, 'id'> = {
  title: '', issuer: '', topic: '', verify_url: '',
};

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('adminToken') ?? '');
  const [tokenInput, setTokenInput] = useState('');
  const [content, setContent] = useState<Content | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [editingProject, setEditingProject] = useState<number | null>(null);
  const [certForm, setCertForm] = useState(emptyCertificate);
  const [editingCert, setEditingCert] = useState<number | null>(null);

  async function reload() {
    const { content: c } = await fetchContent();
    setContent(c);
  }

  useEffect(() => { reload(); }, []);

  useEffect(() => {
    if (!token) return;
    api.listMessages(token).then(setMessages).catch(() => setError('Token refused by the API. Check ADMIN_TOKEN in backend/.env.'));
  }, [token]);

  function login(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem('adminToken', tokenInput);
    setToken(tokenInput);
    setError('');
  }

  function logout() {
    sessionStorage.removeItem('adminToken');
    setToken('');
    setMessages([]);
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setError('');
    try {
      await action();
      setNotice(success);
      await reload();
      if (token) setMessages(await api.listMessages(token).catch(() => messages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed. Is the backend running on port 8000?');
    }
  }

  if (!token) {
    return (
      <main className="wrap" style={{ padding: '72px 20px', maxWidth: 560 }}>
        <p className="mono section-label">Admin</p>
        <h1>Portfolio admin</h1>
        <p className="muted">Enter the admin token from <code>backend/.env</code> (ADMIN_TOKEN).
          It is kept only in this browser tab (sessionStorage).</p>
        <form onSubmit={login}>
          <div className="field">
            <label htmlFor="token">Admin token</label>
            <input id="token" type="password" required value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)} autoComplete="current-password" />
          </div>
          <button className="btn btn-action" type="submit">Log in</button>
        </form>
        <p><a href="/">← Back to the site</a></p>
      </main>
    );
  }

  if (!content) return <main className="wrap" style={{ padding: 72 }}>Loading…</main>;
  const { profile, projects, certificates } = content;

  return (
    <main className="wrap" style={{ padding: '48px 20px 80px' }}>
      <p className="mono section-label">Admin</p>
      <h1>Control your portfolio</h1>
      <div className="admin-bar">
        <a className="btn" href="/">View site</a>
        <button className="btn" onClick={logout}>Log out</button>
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      <h2 style={{ marginTop: 48 }}>Profile &amp; availability</h2>
      <form onSubmit={(e) => { e.preventDefault(); run(() => api.updateProfile(token, profile), 'Profile saved.'); }}>
        {(['headline', 'availability', 'internship_length', 'location', 'email'] as const).map((key) => (
          <div className="field" key={key}>
            <label htmlFor={`p-${key}`}>{key.replace('_', ' ')}</label>
            <input id={`p-${key}`} value={profile[key]}
              onChange={(e) => setContent({ ...content, profile: { ...profile, [key]: e.target.value } })} />
          </div>
        ))}
        <div className="field">
          <label htmlFor="p-about">About</label>
          <textarea id="p-about" value={profile.about}
            onChange={(e) => setContent({ ...content, profile: { ...profile, about: e.target.value } })} />
        </div>
        <button className="btn btn-action" type="submit">Save profile</button>
      </form>

      <h2 style={{ marginTop: 56 }}>Projects ({projects.length})</h2>
      <table>
        <thead><tr><th>Title</th><th>GitHub</th><th>Actions</th></tr></thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id}>
              <td>{p.title}{p.featured ? ' ★' : ''}</td>
              <td><a href={p.github} target="_blank" rel="noreferrer">{p.slug}</a></td>
              <td>
                <button className="chip" onClick={() => { setProjectForm(p); setEditingProject(p.id); }}>Edit</button>{' '}
                <button className="chip" onClick={() => {
                  if (confirm(`Delete project "${p.title}"?`)) run(() => api.deleteProject(token, p.id), 'Project deleted.');
                }}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form style={{ marginTop: 24 }} onSubmit={(e) => {
        e.preventDefault();
        run(() => editingProject
          ? api.updateProject(token, editingProject, projectForm)
          : api.createProject(token, projectForm),
          editingProject ? 'Project updated.' : 'Project added.');
        setProjectForm(emptyProject); setEditingProject(null);
      }}>
        <h3>{editingProject ? 'Edit project' : 'Add a project'}</h3>
        {(['title', 'slug', 'problem', 'github', 'live', 'execute'] as const).map((key) => (
          <div className="field" key={key}>
            <label htmlFor={`pr-${key}`}>{key}</label>
            <input id={`pr-${key}`} required={key === 'title' || key === 'slug'} value={projectForm[key]}
              onChange={(e) => setProjectForm({ ...projectForm, [key]: e.target.value })} />
          </div>
        ))}
        <div className="field">
          <label htmlFor="pr-description">description</label>
          <textarea id="pr-description" value={projectForm.description}
            onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="pr-tags">tags (comma separated)</label>
          <input id="pr-tags" value={projectForm.tags.join(', ')}
            onChange={(e) => setProjectForm({ ...projectForm, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} />
        </div>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={projectForm.featured}
            onChange={(e) => setProjectForm({ ...projectForm, featured: e.target.checked })} /> Featured
        </label>
        <div className="admin-bar">
          <button className="btn btn-action" type="submit">{editingProject ? 'Save project' : 'Add project'}</button>
          {editingProject && (
            <button className="btn" type="button"
              onClick={() => { setProjectForm(emptyProject); setEditingProject(null); }}>Cancel</button>
          )}
        </div>
      </form>

      <h2 style={{ marginTop: 56 }}>Certificates ({certificates.length})</h2>
      <table>
        <thead><tr><th>Title</th><th>Issuer</th><th>Topic</th><th>Actions</th></tr></thead>
        <tbody>
          {certificates.map((c) => (
            <tr key={c.id}>
              <td>{c.title}</td><td>{c.issuer}</td><td>{c.topic}</td>
              <td>
                <button className="chip" onClick={() => { setCertForm(c); setEditingCert(c.id); }}>Edit</button>{' '}
                <button className="chip" onClick={() => {
                  if (confirm(`Delete certificate "${c.title}"?`)) run(() => api.deleteCertificate(token, c.id), 'Certificate deleted.');
                }}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form style={{ marginTop: 24 }} onSubmit={(e) => {
        e.preventDefault();
        run(() => editingCert
          ? api.updateCertificate(token, editingCert, certForm)
          : api.createCertificate(token, certForm),
          editingCert ? 'Certificate updated.' : 'Certificate added.');
        setCertForm(emptyCertificate); setEditingCert(null);
      }}>
        <h3>{editingCert ? 'Edit certificate' : 'Add a certificate'}</h3>
        {(['title', 'issuer', 'topic', 'verify_url'] as const).map((key) => (
          <div className="field" key={key}>
            <label htmlFor={`ce-${key}`}>{key.replace('_', ' ')}</label>
            <input id={`ce-${key}`} required={key !== 'verify_url'} value={certForm[key]}
              onChange={(e) => setCertForm({ ...certForm, [key]: e.target.value })} />
          </div>
        ))}
        <div className="admin-bar">
          <button className="btn btn-action" type="submit">{editingCert ? 'Save certificate' : 'Add certificate'}</button>
          {editingCert && (
            <button className="btn" type="button"
              onClick={() => { setCertForm(emptyCertificate); setEditingCert(null); }}>Cancel</button>
          )}
        </div>
      </form>

      <h2 style={{ marginTop: 56 }}>Contact messages ({messages.length})</h2>
      {messages.length === 0
        ? <p className="muted">No messages yet. Messages sent from the contact form appear here.</p>
        : (
          <table>
            <thead><tr><th>From</th><th>Subject</th><th>Message</th><th>Date</th></tr></thead>
            <tbody>
              {messages.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}<br /><span className="muted">{m.email}</span></td>
                  <td>{m.subject}</td><td>{m.message}</td>
                  <td className="mono">{m.created_at?.slice(0, 10) ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </main>
  );
}
