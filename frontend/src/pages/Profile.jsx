import { useMemo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// lightweight icon set
function Icon({ name, size = 18, strokeWidth = 2 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", style: { display: 'block' } };
  switch (name) {
    case 'target': return (<svg {...common}><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>);
    case 'bookmark': return (<svg {...common}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>);
    case 'book': return (<svg {...common}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5"/><path d="M20 6H8"/></svg>);
    case 'calendar': return (<svg {...common}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>);
    case 'mail': return (<svg {...common}><path d="M4 4h16v16H4z"/><path d="M22 6l-10 7L2 6"/></svg>);
    case 'user': return (<svg {...common}><circle cx="12" cy="8" r="4"/><path d="M6 20a6 6 0 1 1 12 0"/></svg>);
    default: return null;
  }
}

function Profile() {
  const navigate = useNavigate();
  const role = useMemo(() => (localStorage.getItem("role") || "student").toLowerCase(), []);
  const [avatar, setAvatar] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [userName, setUserName] = useState(localStorage.getItem('userName') || 'Your Name');
  const [userEmail, setUserEmail] = useState(localStorage.getItem('userEmail') || 'you@example.com');
  const [studySaves, setStudySaves] = useState(0);
  const [prepSaves, setPrepSaves] = useState(0);
  const [weeklyGoals, setWeeklyGoals] = useState([]);
  const [newGoal, setNewGoal] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('avatarDataUrl');
      if (saved) setAvatar(saved);
    } catch {}
    try {
      const list = JSON.parse(localStorage.getItem('userPredictions') || '[]');
      setPredictions(Array.isArray(list) ? list : []);
    } catch {
      setPredictions([]);
    }
    try {
      const s = JSON.parse(localStorage.getItem('bookmarkedTips') || '[]');
      setStudySaves(Array.isArray(s) ? s.length : 0);
    } catch { setStudySaves(0); }
    try {
      const i = JSON.parse(localStorage.getItem('bookmarkedInterviewTips') || '[]');
      setPrepSaves(Array.isArray(i) ? i.length : 0);
    } catch { setPrepSaves(0); }
    // sync name/email from localStorage and react to changes from Login/Signup
    setUserName(localStorage.getItem('userName') || 'Your Name');
    setUserEmail(localStorage.getItem('userEmail') || 'you@example.com');
    const onStorage = (e) => {
      if (e.key === 'userName') setUserName(e.newValue || 'Your Name');
      if (e.key === 'userEmail') setUserEmail(e.newValue || 'you@example.com');
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const onAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setAvatar(dataUrl);
      try { localStorage.setItem('avatarDataUrl', dataUrl); } catch {}
    };
    reader.readAsDataURL(file);
  };

  // Weekly Goals Tracker state and handlers
  const persistWeeklyGoals = (next) => {
    setWeeklyGoals(next);
    try { localStorage.setItem('weeklyGoals', JSON.stringify(next)); } catch {}
  };
  const addWeeklyGoal = () => {
    const text = (newGoal || '').trim();
    if (!text) return;
    const next = [{ id: Date.now(), text, done: false }, ...weeklyGoals].slice(0, 20);
    persistWeeklyGoals(next);
    setNewGoal('');
  };
  const toggleWeeklyGoal = (id) => {
    const next = weeklyGoals.map(g => g.id === id ? { ...g, done: !g.done } : g);
    persistWeeklyGoals(next);
  };
  const removeWeeklyGoal = (id) => {
    persistWeeklyGoals(weeklyGoals.filter(g => g.id !== id));
  };
  const clearWeeklyGoals = () => {
    persistWeeklyGoals([]);
  };
  useEffect(() => {
    try {
      const wg = JSON.parse(localStorage.getItem('weeklyGoals') || '[]');
      if (Array.isArray(wg)) setWeeklyGoals(wg);
    } catch {}
  }, []);

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      {/* Hero */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ background: 'var(--edu-gradient)', color: 'white', padding: '28px 20px' }}>
          <div style={{ width: '100%', maxWidth: 980, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(6px)' }}>
                {avatar ? (
                  <img src={avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>👤</div>
                )}
              </div>
              <div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{userName}</div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', opacity: 0.95 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="mail" size={16} />{userEmail}</span>
                  <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>{role}</span>
                </div>
              </div>
            </div>
            <label className="btn btn-primary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
              Upload Photo
              <input type="file" accept="image/*" onChange={onAvatarChange} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="card">
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          <div className="card" style={{ padding: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'grid' }}>
              <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', letterSpacing: 0.4 }}>PREDICTIONS</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{predictions.length}</div>
            </div>
            <Icon name="target" />
          </div>
          <div className="card" style={{ padding: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'grid' }}>
              <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', letterSpacing: 0.4 }}>STUDY SAVES</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{studySaves}</div>
            </div>
            <Icon name="book" />
          </div>
          <div className="card" style={{ padding: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'grid' }}>
              <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', letterSpacing: 0.4 }}>PREP SAVES</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{prepSaves}</div>
            </div>
            <Icon name="bookmark" />
          </div>
        </div>
      </div>

      {/* Actions & About */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ margin: 0, marginBottom: 8 }}>Quick Actions</h3>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={() => navigate('/settings')}>Edit Preferences</button>
            <button className="btn" onClick={() => navigate('/study-tips')}>Open Study Tips</button>
            <button className="btn" onClick={() => navigate('/drive-prep')}>Open Interview Prep</button>
          </div>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ margin: 0, marginBottom: 8 }}>About</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="user" /> <div>{userName}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="mail" /> <div>{userEmail}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="calendar" /> <div>Member since — local</div>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Goals Tracker */}
      <div className="card" style={{ padding: '1rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>Weekly Goals Tracker</h3>
        <p style={{ color: 'var(--edu-text-muted)', marginTop: 0 }}>Set 3–5 focused goals for this week and check them off as you progress.</p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <input className="form-input" placeholder="Add a new goal (e.g., Revise DSA arrays)" value={newGoal} onChange={(e)=>setNewGoal(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
          <button className="btn btn-primary" type="button" onClick={addWeeklyGoal}>Add</button>
          <button className="btn" type="button" onClick={clearWeeklyGoals}>Clear All</button>
        </div>
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {weeklyGoals.length === 0 && (
            <div style={{ color: 'var(--edu-text-muted)' }}>No goals yet. Add your first goal above.</div>
          )}
          {weeklyGoals.map(g => (
            <div key={g.id} className="card" style={{ padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                <input type="checkbox" checked={!!g.done} onChange={() => toggleWeeklyGoal(g.id)} />
                <span style={{ textDecoration: g.done ? 'line-through' : 'none', opacity: g.done ? 0.7 : 1 }}>{g.text}</span>
              </label>
              <button className="btn" type="button" onClick={() => removeWeeklyGoal(g.id)}>Delete</button>
            </div>
          ))}
        </div>
      </div>

      {role === 'admin' && (
        <div className="card">
          <div className="card-header"><h3 style={{ margin: 0 }}>Recent Predictions</h3></div>
          <div className="card-body" style={{ display: 'grid', gap: '0.75rem' }}>
            {predictions.length === 0 && (
              <div style={{ color: 'var(--edu-text-muted)' }}>No predictions yet.</div>
            )}
            {predictions.length > 0 && (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
                {predictions.slice(0, 10).map((p, idx) => (
                  <li key={idx} className="card" style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Icon name="target" />
                      <div>
                        <div style={{ fontWeight: 700 }}>{p.studentName || 'Student'}</div>
                        <div style={{ fontSize: 12, opacity: 0.7 }}>{new Date(p.at).toLocaleString()}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span className="badge badge-info">A: {p.academic}</span>
                      <span className="badge">P: {p.placement}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
