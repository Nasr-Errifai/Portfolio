import { Fragment, useEffect, useMemo, useState } from 'react';
import type { Content } from './types';
import { api, fetchContent, trackVisit } from './api';
import { fallbackContent } from './data';

const NAV = [
  ['About', '#about'], ['Projects', '#projects'], ['HireLink', '#hirelink'],
  ['Skills', '#skills'], ['Education', '#education'],
  ['Certificates', '#certificates'], ['Contact', '#contact'],
] as const;

function Section({ id, label, title, children }: {
  id: string; label: string; title: string; children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <div className="wrap">
        <p className="mono section-label">{label}</p>
        <h2 className="section-title" id={`${id}-title`}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

// Clearly-labelled simulated demo with sample data (not real candidates).
const DEMO_SKILLS = ['React', 'FastAPI', 'SQL', 'Machine Learning', 'TypeScript'];
const DEMO_CANDIDATES = [
  { name: 'Candidate A (sample)', skills: ['React', 'TypeScript', 'SQL'] },
  { name: 'Candidate B (sample)', skills: ['FastAPI', 'Machine Learning', 'SQL'] },
  { name: 'Candidate C (sample)', skills: ['React', 'FastAPI', 'TypeScript'] },
];

function SimulatedDemo() {
  const [selected, setSelected] = useState<string[]>(['React', 'FastAPI']);
  const ranked = useMemo(() => DEMO_CANDIDATES
    .map((c) => {
      const matched = c.skills.filter((s) => selected.includes(s));
      const score = selected.length ? Math.round((matched.length / selected.length) * 100) : 0;
      return { ...c, matched, score };
    })
    .sort((a, b) => b.score - a.score), [selected]);

  const toggle = (skill: string) =>
    setSelected((prev) => prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]);

  return (
    <div className="card" style={{ marginTop: 28 }}>
      <p className="badge">Simulated demo — sample data, not real candidates</p>
      <h3 style={{ marginTop: 14 }}>Try the matching idea</h3>
      <p className="muted">Pick the skills a job needs. Sample candidates are ranked by skill overlap,
        like HireLink ranks real CVs by semantic similarity.</p>
      <div className="chips" role="group" aria-label="Required skills">
        {DEMO_SKILLS.map((skill) => (
          <button key={skill} className="chip" aria-pressed={selected.includes(skill)}
            onClick={() => toggle(skill)}>{skill}</button>
        ))}
      </div>
      <ol className="numbered">
        {ranked.map((c, i) => (
          <li key={c.name}>
            <span className="num">0{i + 1}</span>
            <span><strong>{c.name}</strong> — {c.score}% match
              <span className="muted"> · matched: {c.matched.join(', ') || 'none'}</span></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ContactForm({ email }: { email: string }) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    try {
      await api.sendContact(form);
      setStatus('sent');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      setStatus('error');
    }
  }

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [key]: e.target.value });

  return (
    <form onSubmit={submit} aria-label="Contact form">
      <div className="field">
        <label htmlFor="c-name">Your name</label>
        <input id="c-name" required value={form.name} onChange={set('name')} autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="c-email">Your email</label>
        <input id="c-email" type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="c-subject">Subject</label>
        <input id="c-subject" value={form.subject} onChange={set('subject')} />
      </div>
      <div className="field">
        <label htmlFor="c-message">Message</label>
        <textarea id="c-message" required value={form.message} onChange={set('message')} />
      </div>
      <button className="btn btn-action" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      {status === 'sent' && <p className="notice" role="status">Message received. Thank you!</p>}
      {status === 'error' && (
        <p className="notice error" role="alert">
          The API is not reachable. Please email me directly: <a href={`mailto:${email}`}>{email}</a>
        </p>
      )}
    </form>
  );
}

export default function App() {
  const [content, setContent] = useState<Content>(fallbackContent);
  const [fromApi, setFromApi] = useState(false);
  const [topic, setTopic] = useState('All');

  useEffect(() => {
    trackVisit();
    fetchContent().then(({ content: c, fromApi: live }) => {
      setContent(c);
      setFromApi(live);
    });
  }, []);

  const { profile, skills, education } = content;
  const byOrder = <T extends { sort_order?: number; id: number }>(items: T[]) =>
    [...items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id);
  const projects = byOrder(content.projects.filter((p) => p.visible !== false));
  const certificates = byOrder(content.certificates.filter((c) => c.visible !== false));
  const show = (key: string) =>
    (profile.sections as Record<string, boolean> | undefined)?.[key] !== false;
  const topics = ['All', ...Array.from(new Set(certificates.map((c) => c.topic)))];
  const shownCerts = topic === 'All' ? certificates : certificates.filter((c) => c.topic === topic);
  const hirelink = projects.find((p) => p.slug === 'hirelink');

  return (
    <>
      <header className="nav">
        <div className="wrap nav-inner">
          <a className="logo" href="#top">{profile.name}</a>
          <nav className="nav-links" aria-label="Main">
            {NAV.filter(([, href]) => show(href.slice(1))).map(([label, href]) => <a key={href} href={href}>{label}</a>)}
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn btn-action" href="#contact" style={{ minHeight: 44 }}>Open to internships</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <div className="hero">
          <div className="wrap hero-grid">
            <div>
              <p className="mono section-label">AI &amp; Data Science · {profile.school} · {profile.location}</p>
              <h1>{profile.headline}</h1>
              <p className="muted">
                Hi, I&apos;m {profile.name}, an {profile.role} at {profile.school}.
                I turn CVs and job offers into embeddings and match them with
                semantic search — and I build the full-stack apps around the model.
              </p>
              <p><span className="badge">{profile.availability}</span></p>
              {profile.internship_length && <p className="muted">Internship length: {profile.internship_length}</p>}
              <div className="hero-actions">
                <a className="btn btn-action" href="#projects">View projects</a>
                <a className="btn" href={profile.cv} download>Download CV</a>
              </div>
              <p className="mono muted" style={{ marginTop: 18 }}>
                {fromApi ? '● Live data from FastAPI API' : '○ Offline mode — bundled data (start the backend for live data)'}
              </p>
            </div>
            <img className="hero-photo" src={profile.photo} alt={profile.name} loading="eager" />
          </div>
        </div>

        {show('about') && (
        <Section id="about" label="/01 About" title="About me">
          <p style={{ maxWidth: '65ch' }}>{profile.about}</p>
          <h3 style={{ marginTop: 36 }}>What I can do for a team</h3>
          <div className="services">
            {profile.services.map((s) => <span className="service" key={s}>{s}</span>)}
          </div>
          <h3 style={{ marginTop: 36 }}>Languages</h3>
          <p>{profile.languages.map((l) => `${l.name} (${l.level})`).join(' · ')}</p>
        </Section>
        )}

        {show('projects') && (
        <Section id="projects" label="/02 Projects" title="Five projects, all on my GitHub">
          <div className="grid">
            {projects.map((p) => (
              <article className="card" key={p.id}>
                {p.featured && <p className="badge">Featured</p>}
                <h3 style={{ marginTop: 10 }}>{p.title}</h3>
                <p><strong>Problem:</strong> {p.problem}</p>
                <p className="muted">{p.description}</p>
                <div className="tags">{p.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                {p.execute && <p className="mono muted">▶ Execute: {p.execute}</p>}
                <div className="card-links">
                  <a href={p.github} target="_blank" rel="noreferrer">GitHub</a>
                  {p.live && <a href={p.live} target="_blank" rel="noreferrer">Live site</a>}
                  {p.slug === 'hirelink' && <a href="#hirelink">Read case study</a>}
                </div>
              </article>
            ))}
          </div>
        </Section>
        )}

        {show('hirelink') && (
        <Section id="hirelink" label="/03 Case study" title="HireLink — AI recruitment">
          <p style={{ maxWidth: '65ch' }}>
            <strong>Problem.</strong> Recruiters read many CVs that do not match the job.
            Keyword search misses good candidates who use different words.
          </p>
          <p style={{ maxWidth: '65ch' }}>
            <strong>Solution.</strong> {hirelink?.description}
          </p>
          <div className="pipeline" aria-label="HireLink matching pipeline">
            {[
              ['01 · Read the CV', 'PDF/DOCX parsing extracts text, skills and experience.'],
              ['02 · Create embeddings', 'CV and job offer become vectors (Hugging Face, OpenAI or local ONNX).'],
              ['03 · Search by similarity', 'PostgreSQL + pgvector finds the closest matches.'],
              ['04 · Rank & explain', 'Scores with acquired/missing skills and improvement advice.'],
            ].map(([title, text], i, arr) => (
              <Fragment key={title}>
                <div className="step"><h3>{title}</h3><p className="muted">{text}</p></div>
                {i < arr.length - 1 && <span className="arrow" aria-hidden="true">→</span>}
              </Fragment>
            ))}
          </div>
          <p><strong>My role:</strong> built alone over about one month as an end-of-third-year project —
            frontend, FastAPI API, database and matching pipeline.</p>
          <p><strong>Stack:</strong> React · TypeScript · Tailwind CSS · FastAPI · PostgreSQL (Supabase) · pgvector</p>
          {hirelink && <p><a href={hirelink.github} target="_blank" rel="noreferrer">View the HireLink repository</a></p>}
          <SimulatedDemo />
        </Section>
        )}

        {show('skills') && (
        <Section id="skills" label="/04 Skills" title="Skills">
          <div className="grid">
            {skills.map((group) => (
              <div className="card" key={group.category}>
                <h3>{group.category}</h3>
                <div className="tags">{group.items.map((s) => <span className="tag" key={s}>{s}</span>)}</div>
              </div>
            ))}
          </div>
        </Section>
        )}

        {show('education') && (
        <Section id="education" label="/05 Education" title="Education">
          <ol className="numbered">
            {education.map((e) => (
              <li key={e.id}>
                <span className="num">{e.period}</span>
                <span><strong>{e.title}</strong><br />
                  <span className="muted">{e.school}{e.description ? ` — ${e.description}` : ''}</span></span>
              </li>
            ))}
          </ol>
        </Section>
        )}

        {show('certificates') && (
        <Section id="certificates" label="/06 Certificates" title={`${certificates.length} certificates`}>
          <div className="chips" role="group" aria-label="Filter certificates by topic">
            {topics.map((t) => (
              <button key={t} className="chip" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>
            ))}
          </div>
          <div className="grid">
            {shownCerts.map((c) => (
              <article className="card" key={c.id}>
                <p className="mono section-label">{c.topic}</p>
                <h3>{c.title}</h3>
                <p className="muted">{c.issuer}</p>
                {c.verify_url && <a href={c.verify_url} target="_blank" rel="noreferrer">Verify certificate</a>}
              </article>
            ))}
          </div>
        </Section>
        )}

        {show('contact') && (
        <Section id="contact" label="/07 Contact" title="Let's find our match.">
          <div className="hero-grid">
            <div>
              <p className="muted">
                {profile.availability}. The form sends your message to my backend API
                (FastAPI + Supabase). You can also reach me directly:
              </p>
              <ul>
                <li>Email: <a href={`mailto:${profile.email}`}>{profile.email}</a></li>
                <li>LinkedIn: <a href={profile.linkedin} target="_blank" rel="noreferrer">Nasr Errifai</a></li>
                <li>GitHub: <a href={profile.github} target="_blank" rel="noreferrer">Nasr-Errifai</a></li>
                <li>Location: {profile.location}</li>
              </ul>
              <a className="btn" href={profile.cv} download>Download CV (PDF)</a>
            </div>
            <ContactForm email={profile.email} />
          </div>
        </Section>
        )}
      </main>

      <footer>
        <div className="wrap">
          <p className="mono muted">
            © {new Date().getFullYear()} {profile.name} · React + FastAPI + Supabase ·{' '}
            <a href={profile.website} target="_blank" rel="noreferrer">{profile.website}</a> ·{' '}
            <a href="/admin">Admin</a>
          </p>
        </div>
      </footer>
    </>
  );
}
