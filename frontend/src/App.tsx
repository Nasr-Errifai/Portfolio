import { Fragment, useEffect, useMemo, useState } from 'react';
import type { Content } from './types';
import { api, fetchContent, trackVisit } from './api';
import { fallbackContent } from './data';

const NAV = [
  ['About', '#about'], ['Projects', '#projects'], ['HireLink', '#hirelink'],
  ['Skills', '#skills'], ['Stack', '#stack'], ['Education', '#education'],
  ['Certificates', '#certificates'], ['Contact', '#contact'],
] as const;


const TECH_ICONS: Record<string, string> = {
  Python: 'python', TypeScript: 'typescript', JavaScript: 'javascript', PHP: 'php',
  Java: 'openjdk', 'C++': 'cplusplus', React: 'react', 'Tailwind CSS': 'tailwindcss',
  Bootstrap: 'bootstrap', HTML5: 'html5', CSS3: 'css', FastAPI: 'fastapi',
  'Django REST': 'django', Laravel: 'laravel', PostgreSQL: 'postgresql',
  Supabase: 'supabase', MongoDB: 'mongodb', MySQL: 'mysql', SQLite: 'sqlite',
  Git: 'git', GitHub: 'github', GitLab: 'gitlab', 'GitHub Actions': 'githubactions',
  Linux: 'linux', Figma: 'figma', pytest: 'pytest',
};

function TechIcon({ name }: { name: string }) {
  const slug = TECH_ICONS[name];
  if (!slug) return <span className="tech-ic tech-ic-fallback" aria-hidden="true">◆</span>;
  return <img className="tech-ic" src={`https://cdn.simpleicons.org/${slug}`}
    alt="" aria-hidden="true" loading="lazy" width="18" height="18" />;
}

function Section({ id, num, label, title, note, children }: {
  id: string; num: string; label: string; title: React.ReactNode;
  note?: string; children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="ed-section">
      <div className="wrap reveal">
        <div className="sec-head">
          <span className="sec-num">{num} · {label}</span>
          <h2 className="section-title" id={`${id}-title`}>{title}</h2>
          {note && <p className="sec-note">{note}</p>}
        </div>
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
    <div className="card demo-card">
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
            <span className="demo-row"><strong>{c.name}</strong> — {c.score}% match
              <span className="muted"> · matched: {c.matched.join(', ') || 'none'}</span>
              <span className="demo-bar" aria-hidden="true"><i style={{ width: `${c.score}%` }} /></span>
            </span>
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
    <form onSubmit={submit} aria-label="Contact form" className="card contact-form">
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

const FOCUS_WORDS = ['semantic search', 'embeddings', 'machine learning', 'full-stack apps', 'SQL & data'];

export default function App() {
  const [content, setContent] = useState<Content>(fallbackContent);
  const [fromApi, setFromApi] = useState(false);
  const [topic, setTopic] = useState('All');
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    trackVisit();
    fetchContent().then(({ content: c, fromApi: live }) => {
      setContent(c);
      setFromApi(live);
    });
  }, []);

  useEffect(() => {
    const t = setInterval(() => setFocus((f) => (f + 1) % FOCUS_WORDS.length), 2400);
    return () => clearInterval(t);
  }, []);

  // Scroll-reveal, like the static Light Editorial version.
  useEffect(() => {
    const els = document.querySelectorAll('.site .reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [content]);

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
  const stackItems = Array.from(new Set(skills.flatMap((g) => g.items)));
  const bentoSpan = ['span4', 'span2', 'span3', 'span3', 'wide'];

  return (
    <div className="site">
      <header className="nav">
        <div className="wrap nav-inner">
          <a className="logo" href="#top" aria-label={`${profile.name} — back to top`}>
            <span className="mark-n" aria-hidden="true">N</span>{profile.name}
          </a>
          <nav className="nav-links" aria-label="Main">
            {NAV.filter(([, href]) => show(href.slice(1) === 'stack' ? 'skills' : href.slice(1)))
              .map(([label, href]) => <a key={href} href={href}>{label}</a>)}
            <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
            <a className="btn btn-action hire-btn" href="#contact">Open to internships</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <div className="hero">
          <div className="wrap">
            <div className="hero-meta mono" aria-hidden="true">
              <span>/Portfolio — {new Date().getFullYear()}</span>
              <span className="hero-meta-mid">{profile.location}</span>
              <span className="hero-open"><i />Open to internships</span>
            </div>
            <div className="hero-main">
              <div>
                <p className="kicker mono">{profile.name} · {profile.school}</p>
                <h1>
                  <span className="line">AI <em>&amp;</em> DATA</span>
                  <span className="line outline">SCIENCE</span>
                  <span className="line">STUDENT<span className="dot-end" aria-hidden="true">.</span></span>
                </h1>
                <p className="lede">
                  <strong>{profile.headline}.</strong> I&apos;m {profile.name}, an {profile.role} at{' '}
                  <strong>{profile.school}</strong> in {profile.location}. I turn CVs and job offers
                  into embeddings and match them with semantic search — and I build the
                  full-stack apps around the model.
                </p>
                <p className="hero-focus mono" aria-label="Current focus areas">
                  Focus&nbsp;→&nbsp;<span className="focus-word" key={focus}>{FOCUS_WORDS[focus]}</span>
                  <span className="caret" aria-hidden="true" />
                </p>
                <p className="avail"><span className="badge">{profile.availability}</span></p>
                {profile.internship_length && <p className="muted">Internship length: {profile.internship_length}</p>}
                <div className="hero-actions">
                  <a className="btn btn-action" href="#projects">View projects</a>
                  <a className="btn" href={profile.cv} download>Download CV</a>
                </div>
                <div className="hero-links">
                  <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
                  <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
                  <a href="#hirelink">HireLink case study ↓</a>
                </div>
                <p className="mono muted live-note">
                  {fromApi ? '● Live data from FastAPI API' : '○ Offline mode — bundled data (start the backend for live data)'}
                </p>
              </div>
              <figure className="photo-frame">
                <img className="hero-photo" src={profile.photo} alt={profile.name} loading="eager" />
                <figcaption>
                  <span className="who">{profile.name}</span>
                  <span className="where">{profile.school}<br />{profile.location}</span>
                </figcaption>
                <div className="photo-strip">
                  <a href="#certificates">{certificates.length} certificates →</a>
                  <a href="#hirelink">Featured: HireLink →</a>
                </div>
              </figure>
            </div>
            <dl className="hero-stats" aria-label="Profile in numbers">
              <div><dt>{projects.length}</dt><dd>Projects on GitHub</dd></div>
              <div><dt>{certificates.length}</dt><dd>Certificates earned</dd></div>
              <div><dt>{profile.school.replace('EMSI ', '')}</dt><dd>EMSI engineering cycle</dd></div>
              <div><dt>{profile.languages.length}</dt><dd>Languages — {profile.languages.map((l) => l.name.slice(0, 2).toUpperCase()).join(' · ')}</dd></div>
            </dl>
          </div>
        </div>

        <div className="marquee" aria-label="Technologies I work with">
          <ul className="marquee-track">
            {stackItems.map((s) => <li key={s}>{s}</li>)}
            {stackItems.map((s) => <li key={`dup-${s}`} className="dup" aria-hidden="true">{s}</li>)}
          </ul>
        </div>

        {show('about') && (
        <Section id="about" num="/01" label="ABOUT" title="About"
          note="An engineer in training, focused on intelligent systems.">
          <div className="about-grid">
            <div>
              <p className="bio">{profile.about}</p>
              <h3 className="sub-title">What I can do for a team</h3>
              <div className="services">
                {profile.services.map((s) => <span className="service" key={s}>{s}</span>)}
              </div>
            </div>
            <div className="card lang-card">
              <h3>Languages</h3>
              <ul className="lang-list">
                {profile.languages.map((l) => (
                  <li key={l.name}><span>{l.name}</span><span className="mono muted">{l.level}</span></li>
                ))}
              </ul>
              <p className="muted">{profile.location} · {profile.school}</p>
            </div>
          </div>
        </Section>
        )}

        {show('projects') && (
        <Section id="projects" num="/02" label="PROJECTS"
          title={<>{projects.length === 5 ? 'Five' : projects.length} projects, <span>all on my GitHub</span></>}
          note="Real repositories, with the command to run each one.">
          <div className="bento">
            {projects.map((p, i) => (
              <article className={`card proj ${bentoSpan[i] ?? 'span3'}${p.featured ? ' featured' : ''}`} key={p.id}>
                <p className="proj-kicker">/0{i + 1}{p.featured ? ' · Featured' : ''}</p>
                <h3>{p.title}</h3>
                <p className="problem">{p.problem}</p>
                <p className="desc">{p.description}</p>
                <div className="tags">{p.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                {p.execute && <p className="mono muted execute">▶ Execute: {p.execute}</p>}
                <div className="card-links">
                  <a className="plain" href={p.github} target="_blank" rel="noreferrer">GitHub ↗</a>
                  {p.live && <a className="plain" href={p.live} target="_blank" rel="noreferrer">Live site ↗</a>}
                  {p.slug === 'hirelink' && <a className="plain" href="#hirelink">Read case study ↓</a>}
                </div>
              </article>
            ))}
          </div>
        </Section>
        )}

        {show('hirelink') && (
        <Section id="hirelink" num="/03" label="CASE STUDY"
          title={<>HireLink, <span>by meaning</span></>}
          note="Keyword search misses good people. Read CVs by meaning instead.">
          <div className="case-grid">
            <p className="bio">
              <strong>Problem.</strong> Recruiters read many CVs that do not match the job.
              Keyword search misses good candidates who use different words.
            </p>
            <p className="bio"><strong>Solution.</strong> {hirelink?.description}</p>
          </div>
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
          {hirelink && <p><a href={hirelink.github} target="_blank" rel="noreferrer">View the HireLink repository ↗</a></p>}
          <SimulatedDemo />
        </Section>
        )}

        {show('skills') && (
        <>
        <Section id="skills" num="/04" label="SKILLS"
          title={<>Skills, <span>where I used them</span></>}
          note="Grouped the way I actually work with them.">
          <div className="bento skills-bento">
            {skills.map((group, i) => (
              <div className={`card stack-card ${i === 0 ? 'span3' : i === 1 ? 'span3' : 'span2'}`} key={group.category}>
                <h3><span className="stack-ic" aria-hidden="true">{group.category.charAt(0)}</span>{group.category}</h3>
                <div className="tags">{group.items.map((s) => <span className="tag tag-tech" key={s}><TechIcon name={s} />{s}</span>)}</div>
              </div>
            ))}
          </div>
        </Section>
        <Section id="stack" num="/05" label="STACK"
          title={<>Technologies <span>I work with</span></>}>
          <div className="marquee marquee-static" aria-label="Technology stack">
            <ul className="marquee-track reverse">
              {[...stackItems].reverse().map((s) => <li key={s}><TechIcon name={s} />{s}</li>)}
              {[...stackItems].reverse().map((s) => <li key={`dup-${s}`} className="dup" aria-hidden="true"><TechIcon name={s} />{s}</li>)}
            </ul>
          </div>
        </Section>
        </>
        )}

        {show('education') && (
        <Section id="education" num="/06" label="EDUCATION" title="My timeline">
          <ol className="numbered edu-list">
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
        <Section id="certificates" num="/07" label="CERTIFICATES"
          title={<>{certificates.length === 7 ? 'Seven' : certificates.length} <span>certificates</span></>}
          note="Verified on LinkedIn. Filter by topic.">
          <div className="chips" role="group" aria-label="Filter certificates by topic">
            {topics.map((t) => (
              <button key={t} className="chip" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>
            ))}
          </div>
          <div className="cert-grid">
            {shownCerts.map((c) => (
              <article className="card cert" key={c.id}>
                {c.image_url ? (
                  <a className="cert-img" href={c.verify_url || c.image_url} target="_blank" rel="noreferrer"
                    aria-label={`Open certificate: ${c.title}`}>
                    <img src={c.image_url} alt={`Certificate: ${c.title} — ${c.issuer}`} loading="lazy" />
                  </a>
                ) : <span className="seal" aria-hidden="true">✓</span>}
                <div>
                  <p className="mono section-label">{c.topic}</p>
                  <h3>{c.title}</h3>
                  <p className="muted">{c.issuer}</p>
                  {c.credential_id && <p className="mono muted">Credential ID: {c.credential_id}</p>}
                  {c.verify_url && <a className="btn cert-verify" href={c.verify_url} target="_blank" rel="noreferrer">Show credential ↗</a>}
                </div>
              </article>
            ))}
          </div>
        </Section>
        )}

        {show('contact') && (
        <Section id="contact" num="/08" label="CONTACT"
          title={<>Let&apos;s find <span>our match.</span></>}>
          <div className="contact-grid">
            <div>
              <p className="bio">
                {profile.availability}. The form sends your message to my backend API
                (FastAPI + Supabase) — it lands in my admin dashboard. You can also reach me directly:
              </p>
              <div className="contact-cards">
                <a className="contact-card" href={`mailto:${profile.email}`}>
                  <span className="mono muted">EMAIL</span><strong>{profile.email}</strong><span aria-hidden="true">↗</span>
                </a>
                <a className="contact-card" href={profile.linkedin} target="_blank" rel="noreferrer">
                  <span className="mono muted">LINKEDIN</span><strong>{profile.name}</strong><span aria-hidden="true">↗</span>
                </a>
                <a className="contact-card" href={profile.github} target="_blank" rel="noreferrer">
                  <span className="mono muted">GITHUB</span><strong>Nasr-Errifai</strong><span aria-hidden="true">↗</span>
                </a>
                <div className="contact-card">
                  <span className="mono muted">LOCATION</span><strong>{profile.location}</strong><span />
                </div>
              </div>
              <a className="btn" href={profile.cv} download style={{ marginTop: 22 }}>Download CV (PDF)</a>
            </div>
            <ContactForm email={profile.email} />
          </div>
        </Section>
        )}
      </main>

      <footer>
        <div className="wrap footer-inner">
          <p className="mono muted">
            © {new Date().getFullYear()} {profile.name} · React + FastAPI + Supabase ·{' '}
            <a href={profile.website} target="_blank" rel="noreferrer">{profile.website}</a> ·{' '}
            <a href="/admin">Admin</a>
          </p>
          <a className="mono" href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
