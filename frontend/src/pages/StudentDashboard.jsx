import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchPosts } from "../services/api";

function StudentDashboard() {
  const navigate = useNavigate();
  const name = useMemo(() => localStorage.getItem('userName') || 'Student', []);
  const [predictions, setPredictions] = useState([]);
  const [studySaves, setStudySaves] = useState(0);
  const [prepSaves, setPrepSaves] = useState(0);
  const [posts, setPosts] = useState([]);
  const relativeTime = (iso) => {
    try {
      const d = new Date(iso);
      const diff = Math.floor((Date.now() - d.getTime()) / 1000);
      const units = [
        { s: 60, label: 's' },
        { s: 60, label: 'm' },
        { s: 24, label: 'h' },
        { s: 7, label: 'd' },
        { s: 4.345, label: 'w' },
        { s: 12, label: 'mo' },
      ];
      let v = diff; let i = 0;
      for (; i < units.length && v >= units[i].s; i++) v = Math.floor(v / units[i].s);
      const lbl = i === 0 ? 's' : units[i-1].label;
      return `${v}${lbl} ago`;
    } catch { return '' }
  };

  const extractHighlights = (p) => {
    const hl = [];
    const text = [p.description, ...(Array.isArray(p.requirements) ? p.requirements : [])].join(' \n ').toLowerCase();
    const add = (label) => { if (!hl.includes(label)) hl.push(label); };
    if (p.location) add(p.location);
    if (/remote|hybrid/.test(text)) add('Remote/Hybrid');
    const ctcMatch = text.match(/(ctc|salary)[:\-\s]*([\d.,]+\s*(lpa|₹|rs|lakhs)?)/i);
    if (ctcMatch) add(`CTC ${ctcMatch[2]}`);
    const expMatch = text.match(/(experience|exp)[:\-\s]*(\d+\+?\s*years?)/i);
    if (expMatch) add(expMatch[2]);
    if (/internship/.test(text)) add('Internship');
    if (/freshers|fresher|202[3-9]|202[0-9]/.test(text)) add('Freshers Eligible');
    const dlMatch = text.match(/(deadline|apply by)[:\-\s]*([a-z]{3,9}\s\d{1,2}|\d{4}-\d{2}-\d{2})/i);
    if (dlMatch) add(`Apply by ${dlMatch[2]}`);
    return hl.slice(0, 6);
  };

  useEffect(() => {
    try { const p = JSON.parse(localStorage.getItem('userPredictions') || '[]'); setPredictions(Array.isArray(p) ? p : []); } catch {}
    try { const s = JSON.parse(localStorage.getItem('bookmarkedTips') || '[]'); setStudySaves(Array.isArray(s) ? s.length : 0); } catch {}
    try { const i = JSON.parse(localStorage.getItem('bookmarkedInterviewTips') || '[]'); setPrepSaves(Array.isArray(i) ? i.length : 0); } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPosts();
        if (Array.isArray(list)) setPosts(list);
      } catch {}
    })();
  }, []);

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      {/* Hero */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ background: 'var(--edu-gradient)', color: 'white', padding: '28px 20px' }}>
          <div style={{ width: '100%', maxWidth: 980, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0 }}>Welcome, {name}</h2>
              <p style={{ marginTop: 6, opacity: 0.9 }}>Your hub for study tips, interview prep and predictions.</p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('/predict')}>Run Prediction</button>
              <button className="btn" onClick={() => navigate('/study-tips')}>Explore Study Tips</button>
              <button className="btn" onClick={() => navigate('/drive-prep')}>Open Interview Prep</button>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="card">
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          <div className="card" style={{ padding: '0.9rem' }}>
            <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', letterSpacing: 0.4 }}>PREDICTIONS</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{predictions.length}</div>
          </div>
          <div className="card" style={{ padding: '0.9rem' }}>
            <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', letterSpacing: 0.4 }}>STUDY SAVES</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{studySaves}</div>
          </div>
          <div className="card" style={{ padding: '0.9rem' }}>
            <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', letterSpacing: 0.4 }}>PREP SAVES</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{prepSaves}</div>
          </div>
        </div>
      </div>

      {/* Recent Predictions */}
      <div className="card">
        <div className="card-header"><h3 style={{ margin: 0 }}>Recent Predictions</h3></div>
        <div className="card-body" style={{ display: 'grid', gap: '0.5rem' }}>
          {predictions.length === 0 && (
            <div style={{ color: 'var(--edu-text-muted)' }}>No predictions yet.</div>
          )}
          {predictions.slice(0, 5).map((p, idx) => (
            <div key={idx} className="card" style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 700 }}>{p.studentName || 'Student'}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="badge badge-info">A: {p.academic}</span>
                <span className="badge">P: {p.placement}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Latest Job Posts */}
      <div className="card">
        <div className="card-header"><h3 style={{ margin: 0 }}>Latest Job Posts</h3></div>
        <div className="card-body" style={{ display: 'grid', gap: '0.5rem' }}>
          {Array.isArray(posts) && posts.length === 0 && (
            <div style={{ color: 'var(--edu-text-muted)' }}>No posts published yet.</div>
          )}
          {Array.isArray(posts) && posts.map(p => {
            const highlights = extractHighlights(p);
            const featured = /ctc|salary/i.test(p.description || '') || highlights.some(h => h.startsWith('CTC'));
            return (
              <div key={p._id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'grid', gap: 0 }}> 
                {p.image && (
                  <div style={{ width: '100%', background: 'var(--edu-surface)' }}>
                    <img src={p.image} alt={p.title} style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }} />
                  </div>
                )}
                <div style={{ padding: '1rem', display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ display: 'grid', gap: 2 }}>
                      <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                        {p.title} <span style={{ fontWeight: 500, opacity: 0.8 }}>@ {p.company}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        {p.location && <span className="badge">{p.location}</span>}
                        {featured && <span className="badge badge-info">Featured</span>}
                        {p.createdAt && <span style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>{relativeTime(p.createdAt)}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {p.link && <a className="btn btn-primary" href={p.link} target="_blank" rel="noreferrer">Apply Now</a>}
                      {p.link && <button className="btn" onClick={() => { try { navigator.clipboard.writeText(p.link); window.toast('Link copied', 'success'); } catch {} }}>Copy Link</button>}
                    </div>
                  </div>

                  {highlights.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {highlights.map((h, i) => (
                        <span key={i} className="badge badge-info">{h}</span>
                      ))}
                    </div>
                  )}

                  {p.description && (
                    <div style={{ lineHeight: 1.5 }}>{p.description}</div>
                  )}

                  {Array.isArray(p.requirements) && p.requirements.length > 0 && (
                    <div style={{ display: 'grid', gap: 6 }}>
                      <div style={{ fontWeight: 700 }}>Must‑haves</div>
                      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                        {p.requirements.slice(0, 6).map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
export default StudentDashboard;
