import { useEffect, useMemo, useState } from "react";

const ALL_TIPS = [
  { id: 'spaced', title: 'Spaced Repetition', category: 'Technique', difficulty: 'Beginner', link: 'https://www.coursera.org/', desc: 'Review smaller chunks over multiple sessions to boost retention.' },
  { id: 'recall', title: 'Active Recall', category: 'Technique', difficulty: 'Intermediate', link: 'https://www.khanacademy.org/', desc: 'Self-test with flashcards or closed-book quizzes instead of re-reading.' },
  { id: 'interleave', title: 'Interleaving', category: 'Technique', difficulty: 'Intermediate', link: 'https://www.youtube.com/results?search_query=interleaving+learning', desc: 'Mix topics and problem types to improve long-term mastery.' },
  { id: 'feynman', title: 'Feynman Technique', category: 'Technique', difficulty: 'Beginner', link: 'https://fs.blog/feynman-learning-technique/', desc: 'Teach concepts in your own words to expose gaps and deepen understanding.' },
  { id: 'pomodoro', title: 'Pomodoro (25/5)', category: 'Planning', difficulty: 'Beginner', link: 'https://pomofocus.io/', desc: '25 minutes focus + 5 minute break; take a longer break after 4 rounds.' },
  { id: 'weekly', title: 'Weekly Plan', category: 'Planning', difficulty: 'Beginner', link: '', desc: 'Set 3–5 concrete goals; schedule 60–90min deep work blocks; review and adjust.' },
  { id: 'summaries', title: 'Class Summaries', category: 'Note-taking', difficulty: 'Beginner', link: '', desc: 'Create one-page summaries with key formulas, definitions, pitfalls.' },
  { id: 'error-log', title: 'Error Log', category: 'Note-taking', difficulty: 'Intermediate', link: '', desc: 'Maintain a log of mistakes and fixes to avoid repeating them.' },
  { id: 'practice', title: 'Deliberate Practice', category: 'Practice', difficulty: 'Advanced', link: 'https://leetcode.com/', desc: 'Practice weak areas with targeted problems; reflect on each attempt.' },
];

function StudyTips() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const role = (localStorage.getItem('role') || 'student').toLowerCase();
  const isAdmin = role === 'admin';

  // Admin-managed tips persisted locally
  const [adminTips, setAdminTips] = useState(() => {
    try { return JSON.parse(localStorage.getItem('adminStudyTips') || '[]'); } catch { return []; }
  });
  const [newTip, setNewTip] = useState({ title: '', category: 'Technique', difficulty: 'Beginner', link: '', desc: '' });
  const [editId, setEditId] = useState(null);
  const [editTip, setEditTip] = useState({ title: '', category: 'Technique', difficulty: 'Beginner', link: '', desc: '' });
  const [actionId, setActionId] = useState(null);
  const [bookmarks, setBookmarks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bookmarkedTips') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    try { localStorage.setItem('bookmarkedTips', JSON.stringify(bookmarks)); } catch {}
  }, [bookmarks]);

  useEffect(() => {
    try { localStorage.setItem('adminStudyTips', JSON.stringify(adminTips)); } catch {}
  }, [adminTips]);

  const allTips = useMemo(() => [...ALL_TIPS, ...adminTips], [adminTips]);
  const categories = useMemo(() => ['All', ...Array.from(new Set(allTips.map(t => t.category)))], [allTips]);
  const difficulties = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTips.filter(t =>
      (category === 'All' || t.category === category) &&
      (difficulty === 'All' || t.difficulty === difficulty) &&
      (q === '' || t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q))
    );
  }, [query, category, difficulty, allTips]);

  const toggleBookmark = (id) => {
    setBookmarks(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Admin actions
  const startNew = () => {
    setEditId('__new__');
    setEditTip({ title: '', category: 'Technique', difficulty: 'Beginner', link: '', desc: '' });
  };

  const startEdit = (t) => {
    setEditId(t.id);
    setEditTip({ title: t.title, category: t.category, difficulty: t.difficulty, link: t.link || '', desc: t.desc || '' });
  };

  const saveEdit = () => {
    if (!editId) return;
    if (editId === '__new__') {
      const id = `study-${Date.now()}`;
      setAdminTips(prev => [{ id, ...editTip }, ...prev]);
    } else {
      setAdminTips(prev => prev.map(t => t.id === editId ? { ...t, ...editTip } : t));
    }
    setEditId(null);
  };

  const cancelEdit = () => {
    setEditId(null);
  };

  const deleteTip = (id) => {
    setAdminTips(prev => prev.filter(t => t.id !== id));
    if (actionId === id) setActionId(null);
  };

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      <div className="card" style={{ marginBottom: '0.5rem' }}>
        <div className="card-header">
          <h2>Study Tips</h2>
          <p style={{ color: 'var(--edu-text-muted)' }}>Search, filter, and save strategies that work for you.</p>
        </div>
        <div className="card-body" style={{ display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px 180px', gap: '0.5rem' }}>
            <input className="form-input" placeholder="Search tips" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="form-input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          {isAdmin && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={startNew}>+ Add Tip</button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.75rem' }}>
            {isAdmin && editId === '__new__' && (
              <div className="card" style={{ padding: '0.9rem', display: 'grid', gap: '0.6rem', gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <input className="form-input" placeholder="Title" value={editTip.title} onChange={e => setEditTip({ ...editTip, title: e.target.value })} style={{ flex: 1 }} />
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                    <button className="btn" onClick={cancelEdit}>Cancel</button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select className="form-input" value={editTip.category} onChange={e => setEditTip({ ...editTip, category: e.target.value })} style={{ width: 160 }}>
                    {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className="form-input" value={editTip.difficulty} onChange={e => setEditTip({ ...editTip, difficulty: e.target.value })} style={{ width: 160 }}>
                    {difficulties.filter(d => d !== 'All').map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <textarea className="form-input" placeholder="Description" value={editTip.desc} onChange={e => setEditTip({ ...editTip, desc: e.target.value })} />
                <input className="form-input" placeholder="Resource Link (optional)" value={editTip.link} onChange={e => setEditTip({ ...editTip, link: e.target.value })} />
              </div>
            )}
            {filtered.map(t => (
              <div
                key={t.id}
                className="card"
                style={{
                  padding: '0.9rem',
                  display: 'grid',
                  gap: '0.6rem',
                  gridTemplateRows: 'auto auto 1fr auto',
                  minHeight: 220
                }}
                onClick={() => {
                  if (isAdmin && adminTips.some(x => x.id === t.id)) {
                    setActionId(prev => prev === t.id ? null : t.id);
                  }
                }}
              >
                {isAdmin && editId === t.id ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <input className="form-input" placeholder="Title" value={editTip.title} onChange={e => setEditTip({ ...editTip, title: e.target.value })} style={{ flex: 1 }} />
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                        <button className="btn" onClick={cancelEdit}>Cancel</button>
                        <button className="btn btn-danger" onClick={() => { deleteTip(t.id); setEditId(null); }}>Delete</button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <select className="form-input" value={editTip.category} onChange={e => setEditTip({ ...editTip, category: e.target.value })} style={{ width: 160 }}>
                        {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <select className="form-input" value={editTip.difficulty} onChange={e => setEditTip({ ...editTip, difficulty: e.target.value })} style={{ width: 160 }}>
                        {difficulties.filter(d => d !== 'All').map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <textarea className="form-input" placeholder="Description" value={editTip.desc} onChange={e => setEditTip({ ...editTip, desc: e.target.value })} />
                    <input className="form-input" placeholder="Resource Link (optional)" value={editTip.link} onChange={e => setEditTip({ ...editTip, link: e.target.value })} />
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0 }}>{t.title}</h4>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        {isAdmin && adminTips.some(x => x.id === t.id) && actionId === t.id && (
                          <>
                            <button className="btn" onClick={(e) => { e.stopPropagation(); startEdit(t); }}>Edit</button>
                            <button className="btn btn-danger" onClick={(e) => { e.stopPropagation(); deleteTip(t.id); }}>Delete</button>
                          </>
                        )}
                        <button className="btn" style={{ padding: '6px 10px' }} onClick={(e) => { e.stopPropagation(); toggleBookmark(t.id); }}>{bookmarks.includes(t.id) ? '★ Saved' : '☆ Save'}</button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="badge">{t.category}</span>
                      <span className="badge badge-info">{t.difficulty}</span>
                    </div>
                    <p style={{ margin: 0, opacity: 0.9 }}>{t.desc}</p>
                    <div>
                      {t.link ? (
                        <a className="btn" href={t.link} target="_blank" rel="noreferrer">Open Resource</a>
                      ) : (
                        <span style={{ display: 'inline-block' }}></span>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
            {filtered.length === 0 && (
              <div style={{ color: 'var(--edu-text-muted)' }}>No tips match your filters.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudyTips;
