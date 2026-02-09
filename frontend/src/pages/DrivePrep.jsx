import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";

const ALL_ITIPS = [
  { id: 'apt-sets', title: 'Timed Aptitude Sets', category: 'Aptitude', level: 'Beginner', link: 'https://practice.geeksforgeeks.org/', desc: 'Practice 20–25 mins daily: quant, logical, and verbal. Track accuracy and speed.' },
  { id: 'dsa-core', title: 'Daily DSA', category: 'Coding', level: 'Intermediate', link: 'https://leetcode.com/', desc: '60 mins: arrays, strings, hashing, trees, DP. Analyze time/space complexity.' },
  { id: 'cs-triad', title: 'CS Triad Plan', category: 'CS Fundamentals', level: 'Intermediate', link: 'https://roadmap.sh/', desc: 'Cover OS, DBMS, Networks weekly. Summarize trade-offs and key algorithms.' },
  { id: 'resume-master', title: 'Master + Targeted Resumes', category: 'Resume', level: 'Beginner', link: '', desc: 'Maintain a master resume. Create role-specific versions with measurable impact.' },
  { id: 'star-stories', title: 'STAR Stories', category: 'Interview', level: 'Beginner', link: 'https://www.themuse.com/advice/star-interview-method', desc: 'Prepare 6–8 stories (Situation, Task, Action, Result) for common competencies.' },
  { id: 'proj-deep', title: 'Project Deep Dives', category: 'Interview', level: 'Intermediate', link: '', desc: 'Explain architecture, trade-offs, performance bottlenecks, scalability.' },
  { id: 'system-design', title: 'Mini System Design', category: 'Interview', level: 'Advanced', link: 'https://github.com/donnemartin/system-design-primer', desc: 'Practice small design prompts: requirements, APIs, data models, scaling.' },
  { id: 'mock-weekly', title: 'Weekly Mock', category: 'Interview', level: 'Intermediate', link: 'https://interviewing.io/', desc: 'Run a 45–60 min mock interview weekly. Debrief and write takeaways.' },
  { id: 'company-research', title: 'Company Research', category: 'Preparation', level: 'Beginner', link: '', desc: 'Read recent news, products, values. Prepare 3 questions tailored to the role.' },
  { id: 'behavioral-bank', title: 'Behavioral Bank', category: 'Interview', level: 'Beginner', link: '', desc: 'Create a bank of behavioral questions and practice concise answers.' },
  { id: 'whiteboard', title: 'Whiteboard Hygiene', category: 'Coding', level: 'Beginner', link: '', desc: 'Restate problem, clarify constraints, think aloud, test with examples.' },
  { id: 'offer-checklist', title: 'Offer Checklist', category: 'Career', level: 'Beginner', link: '', desc: 'Evaluate role fit, scope, team, compensation, growth, and location flexibility.' },
];

function DrivePrep() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [adminTips, setAdminTips] = useState(() => {
    try { return JSON.parse(localStorage.getItem('adminInterviewTips') || '[]'); } catch { return []; }
  });
  // Admin overrides/hide for default tips
  const [adminOverrides, setAdminOverrides] = useState(() => {
    try { return JSON.parse(localStorage.getItem('adminInterviewTipOverrides') || '{}'); } catch { return {}; }
  });
  const [adminHidden, setAdminHidden] = useState(() => {
    try { return JSON.parse(localStorage.getItem('adminInterviewTipHidden') || '[]'); } catch { return []; }
  });
  const [editId, setEditId] = useState(null);
  const [editTip, setEditTip] = useState({ title: '', category: 'Interview', level: 'Beginner', link: '', desc: '' });
  const [actionId, setActionId] = useState(null);
  const [bookmarks, setBookmarks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bookmarkedInterviewTips') || '[]'); } catch { return []; }
  });
  const [latestPred, setLatestPred] = useState(null);
  const role = (localStorage.getItem('role') || 'student').toLowerCase();
  const isAdmin = role === 'admin';

  useEffect(() => {
    try { localStorage.setItem('bookmarkedInterviewTips', JSON.stringify(bookmarks)); } catch {}
  }, [bookmarks]);

  // Persist admin-added tips
  useEffect(() => {
    try { localStorage.setItem('adminInterviewTips', JSON.stringify(adminTips)); } catch {}
  }, [adminTips]);

  // Persist overrides/hidden
  useEffect(() => {
    try { localStorage.setItem('adminInterviewTipOverrides', JSON.stringify(adminOverrides)); } catch {}
  }, [adminOverrides]);
  useEffect(() => {
    try { localStorage.setItem('adminInterviewTipHidden', JSON.stringify(adminHidden)); } catch {}
  }, [adminHidden]);

  // Load latest prediction result from localStorage to personalize content
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('userPredictions') || '[]');
      if (Array.isArray(raw) && raw.length > 0) {
        const sorted = [...raw].sort((a, b) => new Date(b.at || b.createdAt || 0) - new Date(a.at || a.createdAt || 0));
        setLatestPred(sorted[0]);
      }
    } catch {}
  }, []);

  const allTips = useMemo(() => {
    const base = ALL_ITIPS
      .filter(t => !adminHidden.includes(t.id))
      .map(t => adminOverrides[t.id] ? { ...t, ...adminOverrides[t.id], id: t.id } : t);
    return [...base, ...adminTips];
  }, [adminTips, adminOverrides, adminHidden]);
  const categories = useMemo(() => ['All', ...Array.from(new Set(allTips.map(t => t.category)))], [allTips]);
  const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = allTips.filter(t =>
      (category === 'All' || t.category === category) &&
      (level === 'All' || t.level === level) &&
      (q === '' || t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q))
    );
    return showSavedOnly ? base.filter(t => bookmarks.includes(t.id)) : base;
  }, [query, category, level, showSavedOnly, bookmarks, allTips]);

  // Build personalized weights based on prediction
  const categoryWeights = useMemo(() => {
    const w = {};
    const bump = (cat, v) => { w[cat] = (w[cat] || 0) + v; };
    const p = latestPred || {};
    const placement = String(p.placement || p.placement_success || '').toLowerCase();
    const academic = String(p.academic || p.academic_success || '').toLowerCase();
    const cgpa = Number(p.cgpa ?? p.CGPA ?? NaN);
    const backlogs = Number(p.backlogs ?? p.Backlogs ?? 0);

    // Placement focus
    if (placement === 'low') { bump('Interview', 3); bump('Coding', 2.5); bump('Aptitude', 2); bump('Preparation', 1.5); }
    if (placement === 'medium') { bump('Interview', 2); bump('Coding', 1.5); bump('Aptitude', 1); }
    if (placement === 'high') { bump('Interview', 0.5); bump('Coding', 0.5); }

    // Academic focus
    if (academic === 'low') { bump('CS Fundamentals', 2.5); bump('Coding', 1.5); bump('Preparation', 1); }
    if (academic === 'medium') { bump('CS Fundamentals', 1.5); bump('Coding', 1); }

    // Signals from metrics
    if (!Number.isNaN(cgpa) && cgpa < 7) { bump('CS Fundamentals', 1.5); bump('Coding', 1); }
    if (backlogs > 0) { bump('Preparation', 1); bump('Interview', 0.5); }

    return w;
  }, [latestPred]);

  const personalized = useMemo(() => {
    if (!filtered.length) return [];
    const scoreTip = (t) => (categoryWeights[t.category] || 0) + (bookmarks.includes(t.id) ? 0.25 : 0);
    return [...filtered].sort((a, b) => scoreTip(b) - scoreTip(a));
  }, [filtered, categoryWeights, bookmarks]);

  // Build concrete quick plan actions from prediction
  const quickPlan = useMemo(() => {
    if (!latestPred) return [];
    const items = [];
    const placement = String(latestPred.placement || latestPred.placement_success || '').toLowerCase();
    const academic = String(latestPred.academic || latestPred.academic_success || '').toLowerCase();
    const cgpa = Number(latestPred.cgpa ?? latestPred.CGPA ?? NaN);
    const backlogs = Number(latestPred.backlogs ?? latestPred.Backlogs ?? 0);

    // Base plan
    items.push({
      title: 'Daily Rhythm (90–120 mins)',
      desc: '30m Aptitude (timed), 45m Coding (2 problems), 15m Interview/Behavioral. Add 15–30m CS theory on alternate days.'
    });

    if (placement === 'low') {
      items.push({ title: 'Mock Interview (2x/week)', desc: 'Schedule two 45–60m mocks. Focus on clarifying questions, thinking aloud, and testing.' });
      items.push({ title: 'Coding Drills', desc: 'Target arrays/strings/hashmaps first. Track patterns and mistakes in an error log.' });
      items.push({ title: 'Aptitude Sprints', desc: 'Alternate quant and logical daily. Aim for >80% accuracy under time.' });
    }
    if (placement === 'medium') {
      items.push({ title: 'Raise Bar on Coding', desc: 'Add 1 medium problem per day. Post-solve, write down optimal approach and complexity.' });
    }
    if (placement === 'high') {
      items.push({ title: 'System Design Lite (1x/week)', desc: 'Do a mini-design prompt. Define requirements, APIs, data model, and bottlenecks.' });
    }

    if (academic === 'low') {
      items.push({ title: 'CS Fundamentals Focus', desc: 'Rotate OS → DBMS → Networks each week. Create one-page summaries and revise weekly.' });
    }
    if (!Number.isNaN(cgpa) && cgpa < 7) {
      items.push({ title: 'Concept Remediation', desc: 'Pick two weak topics/week. Watch a concise resource, then practice 5–8 targeted questions.' });
    }
    if (backlogs > 0) {
      items.push({ title: 'Backlog Recovery', desc: 'Prioritize backlog topics 3x/week. Use previous-year questions and track stumbling areas.' });
    }

    // Always include behavioral
    items.push({ title: 'STAR Stories Bank', desc: 'Draft 6–8 stories. Practice concise delivery (2–3 minutes) and measurable results.' });

    return items;
  }, [latestPred]);

  const toggleBookmark = (id) => {
    setBookmarks(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Admin inline actions for tips
  const startNew = () => {
    setEditId('__new__');
    setEditTip({ title: '', category: 'Interview', level: 'Beginner', link: '', desc: '' });
  };

  const startEdit = (t) => {
    setEditId(t.id);
    setEditTip({ title: t.title, category: t.category, level: t.level, link: t.link || '', desc: t.desc || '' });
  };

  const saveEdit = () => {
    if (!editId) return;
    if (editId === '__new__') {
      const id = `custom-${Date.now()}`;
      setAdminTips(prev => [{ id, ...editTip }, ...prev]);
    } else {
      // If editing an admin-created tip, update it; else store override
      if (adminTips.some(t => t.id === editId)) {
        setAdminTips(prev => prev.map(t => t.id === editId ? { ...t, ...editTip } : t));
      } else {
        setAdminOverrides(prev => ({ ...prev, [editId]: { ...editTip } }));
      }
    }
    setEditId(null);
  };

  const cancelEdit = () => { setEditId(null); };

  const deleteAdminTip = (id) => {
    setAdminTips(prev => prev.filter(t => t.id !== id));
    if (actionId === id) setActionId(null);
  };

  // Delete/hide handler for any tip
  const deleteTip = (tip) => {
    if (adminTips.some(x => x.id === tip.id)) {
      deleteAdminTip(tip.id);
    } else {
      // Hide default tip
      setAdminHidden(prev => prev.includes(tip.id) ? prev : [...prev, tip.id]);
      if (actionId === tip.id) setActionId(null);
    }
  };

  // Suggested topics by category (used by roadmap and cards)
  const SUGGESTED = {
    'Coding': ['Arrays', 'Strings', 'Hashing', 'Two Pointers', 'Trees', 'DP'],
    'CS Fundamentals': ['OS Scheduling', 'DB Transactions/Indexes', 'TCP/HTTP', 'OOP SOLID'],
    'Aptitude': ['Quant (Percentages, Ratios)', 'Logical (Sequences, Patterns)', 'Verbal (RC, Grammar)'],
    'Interview': ['Behavioral (STAR)', 'System Design Lite', 'Project Deep Dives'],
    'Preparation': ['Company Research', 'Resume Tailoring', 'Mock Interview', 'Question Bank'],
    'Resume': ['Impact Metrics', 'Role-specific Versions'],
  };

  // Build a 4-week roadmap from weights and suggestions
  const roadmapWeeks = useMemo(() => {
    if (!latestPred) return [];
    const cats = Object.entries(categoryWeights).sort((a,b) => b[1]-a[1]).map(([k]) => k);
    const pickTopics = (cat, n) => (SUGGESTED[cat] || []).slice(0, n);
    const weeks = [];
    for (let w = 1; w <= 4; w++) {
      const focus = cats[(w-1) % Math.max(1, cats.length)] || 'Interview';
      weeks.push({
        week: w,
        focus,
        goals: [
          `Master ${focus}: ${pickTopics(focus, 3).join(', ') || 'core patterns'}`,
          '2 mock interviews (45–60m) with debrief',
          '10–14 coding problems (mix easy/medium) or aptitude sets',
        ],
        tasks: [
          'Daily: 45m coding or theory + 15m review/error log',
          'Alt days: 20–30m aptitude or CS fundamentals',
          'End of week: summarize learnings and adjust plan',
        ],
      });
    }
    return weeks;
  }, [categoryWeights, latestPred]);

  const exportRoadmapPDF = () => {
    const doc = new jsPDF();
    doc.text('Personalized 4-Week Interview Roadmap', 14, 12);
    let y = 20;
    roadmapWeeks.forEach((wk) => {
      doc.setFont(undefined, 'bold');
      doc.text(`Week ${wk.week} — Focus: ${wk.focus}`, 14, y); y += 6;
      doc.setFont(undefined, 'normal');
      doc.text('Goals:', 14, y); y += 6;
      wk.goals.forEach((g, i) => { const lines = doc.splitTextToSize(`${i+1}. ${g}`, 180); doc.text(lines, 18, y); y += lines.length*6; });
      y += 2; doc.text('Core Tasks:', 14, y); y += 6;
      wk.tasks.forEach((t, i) => { const lines = doc.splitTextToSize(`• ${t}`, 180); doc.text(lines, 18, y); y += lines.length*6; });
      y += 6;
      if (y > 270) { doc.addPage(); y = 20; }
    });
    doc.save('Interview_Roadmap.pdf');
  };

  

  // Export Quick Plan to PDF
  const exportPlanPDF = () => {
    const doc = new jsPDF();
    doc.text('Interview Quick Plan', 14, 12);
    let y = 20;
    quickPlan.forEach((it, idx) => {
      doc.setFont(undefined, 'bold');
      doc.text(`${idx + 1}. ${it.title}`, 14, y);
      doc.setFont(undefined, 'normal');
      const split = doc.splitTextToSize(it.desc, 180);
      y += 6;
      doc.text(split, 14, y);
      y += split.length * 6 + 2;
      if (y > 280) { doc.addPage(); y = 20; }
    });
    doc.save('Interview_Quick_Plan.pdf');
  };

  // Export Quick Plan to ICS (calendar) – simple week schedule
  const exportPlanICS = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const toICSDate = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
    let ics = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//preDictAI//InterviewPlan//EN\n';
    quickPlan.slice(0, 6).forEach((it, i) => {
      const start = new Date(now.getTime() + (i+1)*24*60*60*1000); // next days
      start.setHours(18, 0, 0, 0); // 6pm local
      const end = new Date(start.getTime() + 60*60*1000);
      ics += 'BEGIN:VEVENT\n';
      ics += `UID:${Date.now()}-${i}@predictai\n`;
      ics += `DTSTAMP:${toICSDate(new Date())}\n`;
      ics += `DTSTART:${toICSDate(start)}\n`;
      ics += `DTEND:${toICSDate(end)}\n`;
      ics += `SUMMARY:${it.title}\n`;
      ics += `DESCRIPTION:${it.desc.replace(/\n/g, ' ')}\n`;
      ics += 'END:VEVENT\n';
    });
    ics += 'END:VCALENDAR';
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'Interview_Quick_Plan.ics';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  // inline admin tip management handled below

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      <div className="card" style={{ marginBottom: '0.5rem' }}>
        <div className="card-header">
          <h2>Interview Prep</h2>
          <p style={{ color: 'var(--edu-text-muted)' }}>Search, filter, and save preparation items for placement drives.</p>
        </div>
        <div className="card-body" style={{ display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px 180px', gap: '0.5rem' }}>
            <input className="form-input" placeholder="Search items" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="form-input" value={level} onChange={(e) => setLevel(e.target.value)}>
              {levels.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={showSavedOnly} onChange={e => setShowSavedOnly(e.target.checked)} />
              Show only saved
            </label>
            {!isAdmin && quickPlan.length > 0 && (
              <>
                <button className="btn" onClick={exportPlanPDF}>Export Plan (PDF)</button>
                <button className="btn" onClick={exportPlanICS}>Add Plan to Calendar (ICS)</button>
              </>
            )}
          </div>
          {isAdmin && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={startNew}>+ Add Tip</button>
            </div>
          )}
          {!isAdmin && roadmapWeeks.length > 0 && (
            <div className="card" style={{ padding: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>Your 4-Week Roadmap</h3>
                <button className="btn" onClick={exportRoadmapPDF}>Export Roadmap (PDF)</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginTop: '0.75rem' }}>
                {roadmapWeeks.map(wk => (
                  <div key={wk.week} className="card" style={{ padding: '0.75rem', display: 'grid', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>Week {wk.week}</strong>
                      <span className="badge badge-info">{wk.focus}</span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: 4 }}>Goals</div>
                      <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                        {wk.goals.map((g, i) => <li key={i}>{g}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: 4 }}>Core Tasks</div>
                      <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                        {wk.tasks.map((t, i) => <li key={i}>{t}</li>)}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!isAdmin && quickPlan.length > 0 && (
            <div className="card" style={{ padding: '0.75rem', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: '0 0 0.5rem 0' }}>Quick Plan for You</h3>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', lineHeight: 1.7 }}>
                {quickPlan.map((it, idx) => (
                  <li key={idx}>
                    <strong>{it.title}:</strong> {it.desc}
                  </li>
                ))}
              </ul>
            </div>
          )}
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
                  <select className="form-input" value={editTip.level} onChange={e => setEditTip({ ...editTip, level: e.target.value })} style={{ width: 160 }}>
                    {levels.filter(l => l !== 'All').map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <textarea className="form-input" placeholder="Description" value={editTip.desc} onChange={e => setEditTip({ ...editTip, desc: e.target.value })} />
                <input className="form-input" placeholder="Resource Link (optional)" value={editTip.link} onChange={e => setEditTip({ ...editTip, link: e.target.value })} />
              </div>
            )}
            {personalized.map(t => (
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
                        <button className="btn btn-danger" onClick={() => { deleteAdminTip(t.id); setEditId(null); }}>Delete</button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <select className="form-input" value={editTip.category} onChange={e => setEditTip({ ...editTip, category: e.target.value })} style={{ width: 160 }}>
                        {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <select className="form-input" value={editTip.level} onChange={e => setEditTip({ ...editTip, level: e.target.value })} style={{ width: 160 }}>
                        {levels.filter(l => l !== 'All').map(l => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>
                    <textarea className="form-input" placeholder="Description" value={editTip.desc} onChange={e => setEditTip({ ...editTip, desc: e.target.value })} />
                    <input className="form-input" placeholder="Resource Link (optional)" value={editTip.link} onChange={e => setEditTip({ ...editTip, link: e.target.value })} />
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0 }}>{t.title}</h4>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {(categoryWeights[t.category] || 0) > 0.5 && <span className="badge badge-info">Recommended</span>}
                        {isAdmin && actionId === t.id && (
                          <>
                            <button className="btn" onClick={(e) => { e.stopPropagation(); startEdit(t); }}>Edit</button>
                            <button className="btn btn-danger" onClick={(e) => { e.stopPropagation(); deleteTip(t); }}>Delete</button>
                          </>
                        )}
                        <button className="btn" style={{ padding: '6px 10px' }} onClick={(e) => { e.stopPropagation(); toggleBookmark(t.id); }}>{bookmarks.includes(t.id) ? '★ Saved' : '☆ Save'}</button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="badge">{t.category}</span>
                      <span className="badge badge-info">{t.level}</span>
                    </div>
                    <div>
                      <p style={{ margin: 0, opacity: 0.9 }}>{t.desc}</p>
                      {SUGGESTED[t.category] && (
                        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 6 }}>
                          <strong>Suggested topics:</strong> {SUGGESTED[t.category].join(', ')}
                        </div>
                      )}
                    </div>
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
            {personalized.length === 0 && (
              <div style={{ color: 'var(--edu-text-muted)' }}>No items match your filters.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DrivePrep;
