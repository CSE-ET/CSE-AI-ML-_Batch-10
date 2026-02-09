import { useMemo, useState, useEffect } from "react";

function Settings() {
  const role = useMemo(() => (localStorage.getItem("role") || "student").toLowerCase(), []);
  const isAdmin = role === 'admin';
  const [theme, setTheme] = useState("system");
  const [notifications, setNotifications] = useState(true);
  const [name, setName] = useState(localStorage.getItem('userName') || "");
  const [email, setEmail] = useState(localStorage.getItem('userEmail') || "");
  const [fontScale, setFontScale] = useState(Number(localStorage.getItem('fontScale') || 100));
  const [reducedMotion, setReducedMotion] = useState(localStorage.getItem('reducedMotion') === 'true');
  const [shareAnalytics, setShareAnalytics] = useState(localStorage.getItem('shareAnalytics') !== 'false');
  const [publicProfile, setPublicProfile] = useState(localStorage.getItem('publicProfile') === 'true');
  const [goals, setGoals] = useState(localStorage.getItem('studentGoals') || "");
  const [reminderTime, setReminderTime] = useState(localStorage.getItem('reminderTime') || "");
  const [accentColor, setAccentColor] = useState(localStorage.getItem('accentColor') || '#3b82f6');
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'en');
  const [highContrast, setHighContrast] = useState(localStorage.getItem('highContrast') === 'true');
  const [weeklyGoals, setWeeklyGoals] = useState(() => {
    try {
      const wg = JSON.parse(localStorage.getItem('weeklyGoals') || '[]');
      return Array.isArray(wg) ? wg : [];
    } catch { return []; }
  });
  const [newWeeklyGoal, setNewWeeklyGoal] = useState("");

  // Resolve system preference to 'light' or 'dark'
  const resolveTheme = (t) => {
    if (t === "system") {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      return prefersDark ? "dark" : "light";
    }
    return t;
  };


  // Apply theme to <html> and persist
  const applyTheme = (t) => {
    const resolved = resolveTheme(t);
    document.documentElement.setAttribute('data-theme', resolved);
    localStorage.setItem('theme', t);
  };

  const applyFontScale = (v) => {
    const val = Math.max(40, Math.min(150, Number(v) || 100));
    document.documentElement.style.setProperty('--font-scale', `${val}%`);
    localStorage.setItem('fontScale', String(val));
    setFontScale(val);
  };

  const applyAccent = (c) => {
    const color = c || '#3b82f6';
    document.documentElement.style.setProperty('--accent', color);
    localStorage.setItem('accentColor', color);
    setAccentColor(color);
  };

  const accentPresets = [
    '#3b82f6', // blue
    '#22c55e', // green
    '#eab308', // amber
    '#ef4444', // red
    '#a855f7', // purple
    '#06b6d4', // cyan
  ];

  // Initialize from saved theme on mount
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'system';
    setTheme(saved);
    applyTheme(saved);
    const savedNotif = localStorage.getItem('notifications');
    if (savedNotif != null) setNotifications(savedNotif === 'true');
    const fs = localStorage.getItem('fontScale');
    if (fs) applyFontScale(fs);
    const rm = localStorage.getItem('reducedMotion');
    if (rm != null) setReducedMotion(rm === 'true');
    const sa = localStorage.getItem('shareAnalytics');
    if (sa != null) setShareAnalytics(sa === 'true');
    const pp = localStorage.getItem('publicProfile');
    if (pp != null) setPublicProfile(pp === 'true');
    const ac = localStorage.getItem('accentColor');
    if (ac) applyAccent(ac);
    if (highContrast) document.documentElement.setAttribute('data-contrast', 'high');
    // Load weekly goals already handled in initializer
  
    // Listen to system changes if using system theme
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => {
        const current = localStorage.getItem('theme') || 'system';
        if (current === 'system') applyTheme('system');
      };
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    }
  }, []);

  const saveAccount = () => {
    try {
      localStorage.setItem('userName', name || '');
      localStorage.setItem('userEmail', email || '');
      window.toast('Account updated', 'success');
    } catch {}
  };

  const toggleNotifications = (checked) => {
    setNotifications(checked);
    localStorage.setItem('notifications', String(checked));
  };

  const toggleReducedMotion = (checked) => {
    setReducedMotion(checked);
    localStorage.setItem('reducedMotion', String(checked));
    document.documentElement.style.setProperty('--motion-scale', checked ? '0' : '1');
  };

  const toggleShareAnalytics = (checked) => {
    setShareAnalytics(checked);
    localStorage.setItem('shareAnalytics', String(checked));
  };

  const togglePublicProfile = (checked) => {
    setPublicProfile(checked);
    localStorage.setItem('publicProfile', String(checked));
  };

  const saveGoals = () => {
    try { localStorage.setItem('studentGoals', goals); window.toast('Goals saved', 'success'); } catch {}
  };

  const saveReminder = () => {
    try { localStorage.setItem('reminderTime', reminderTime); window.toast('Reminder time saved', 'success'); } catch {}
  };

  const toggleHighContrast = (checked) => {
    setHighContrast(checked);
    localStorage.setItem('highContrast', String(checked));
    if (checked) document.documentElement.setAttribute('data-contrast', 'high');
    else document.documentElement.removeAttribute('data-contrast');
  };

  const changeLanguage = (lng) => {
    setLanguage(lng);
    localStorage.setItem('language', lng);
  };

  const clearStudyBookmarks = () => {
    try { localStorage.removeItem('bookmarkedTips'); window.toast('Study tips bookmarks cleared', 'success'); } catch {}
  };

  const clearInterviewBookmarks = () => {
    try { localStorage.removeItem('bookmarkedInterviewTips'); window.toast('Interview tips bookmarks cleared', 'success'); } catch {}
  };

  // removed: Import Personal Settings (replaced with Weekly Goals Tracker)

  const exportData = () => {
    try {
      const keys = ['userName','userEmail','role','theme','fontScale','reducedMotion','shareAnalytics','publicProfile','avatarDataUrl','userPredictions'];
      const data = {};
      keys.forEach(k => { data[k] = localStorage.getItem(k); });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'student-success-settings.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };

  const clearHistory = () => {
    try {
      localStorage.removeItem('userPredictions');
      window.toast('Prediction history cleared', 'success');
    } catch {}
  };

  const resetAvatar = () => {
    try {
      localStorage.removeItem('avatarDataUrl');
      window.toast('Avatar reset', 'success');
    } catch {}
  };

  const addWeeklyGoal = () => {
    const title = (newWeeklyGoal || '').trim();
    if (!title) return;
    const item = { id: Date.now(), title, done: false };
    const next = [item, ...weeklyGoals];
    setWeeklyGoals(next);
    localStorage.setItem('weeklyGoals', JSON.stringify(next));
    setNewWeeklyGoal("");
  };

  const toggleWeeklyGoal = (id) => {
    const next = weeklyGoals.map(g => g.id === id ? { ...g, done: !g.done } : g);
    setWeeklyGoals(next);
    localStorage.setItem('weeklyGoals', JSON.stringify(next));
  };

  const removeWeeklyGoal = (id) => {
    const next = weeklyGoals.filter(g => g.id !== id);
    setWeeklyGoals(next);
    localStorage.setItem('weeklyGoals', JSON.stringify(next));
  };

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      {/* Header */}
      <div className="card">
        <div className="card-header">
          <h2>Settings</h2>
          <p style={{ color: 'var(--edu-text-muted)' }}>
            Configure preferences and security for your account.
          </p>
        </div>
        <div className="card-body" style={{ display: 'grid', gap: '1rem' }}>
          {/* Account Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <div className="card" style={{ padding: '0.75rem' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--edu-text-muted)' }}>Account</div>
              <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{role}</div>
            </div>
            <div className="card" style={{ padding: '0.75rem' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--edu-text-muted)' }}>Status</div>
              <div style={{ fontWeight: 700 }}>Active</div>
            </div>
          </div>

          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Account</h3>
            <div style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <input className="form-input" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="form-input" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <button className="btn btn-primary" onClick={saveAccount}>Save Account</button>
            </div>
          </div>

          {/* Student: Goals and Reminders */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Study & Interview Goals</h3>
            <textarea className="form-input" rows={4} placeholder="Write your short-term goals, target companies, or topics to master" value={goals} onChange={(e) => setGoals(e.target.value)} />
            <div style={{ marginTop: '0.5rem' }}>
              <button className="btn btn-primary" onClick={saveGoals}>Save Goals</button>
            </div>
            <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label htmlFor="reminder-time">Daily Reminder Time</label>
              <input id="reminder-time" type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} />
              <button className="btn" onClick={saveReminder}>Save Reminder</button>
              <span style={{ color: 'var(--edu-text-muted)' }}>(Local setting; enable notifications in your browser/OS)</span>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <h4 style={{ marginBottom: '0.5rem' }}>Weekly Goals Tracker</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem' }}>
                <input className="form-input" placeholder="Add a weekly goal (e.g., 3 DS problems/day)" value={newWeeklyGoal} onChange={(e) => setNewWeeklyGoal(e.target.value)} />
                <button className="btn" onClick={addWeeklyGoal}>Add</button>
              </div>
              <div style={{ marginTop: '0.5rem', display: 'grid', gap: '0.25rem' }}>
                {weeklyGoals.length === 0 && (
                  <div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>No weekly goals yet.</div>
                )}
                {weeklyGoals.map(g => (
                  <div key={g.id} className="card" style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" checked={g.done} onChange={() => toggleWeeklyGoal(g.id)} />
                      <span style={{ textDecoration: g.done ? 'line-through' : 'none' }}>{g.title}</span>
                    </label>
                    <button className="btn" onClick={() => removeWeeklyGoal(g.id)}>Remove</button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Appearance & Language */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Appearance & Language</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <label htmlFor="accent">Accent Color</label>
                <input id="accent" type="color" value={accentColor} onChange={(e) => applyAccent(e.target.value)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--edu-text-muted)', fontSize: 12 }}>Presets</span>
                {accentPresets.map((c) => (
                  <button key={c} type="button" className="btn" onClick={() => applyAccent(c)}
                    style={{
                      width: 28, height: 28, borderRadius: 9999, padding: 0,
                      background: c, border: accentColor === c ? '2px solid var(--gray-900)' : '2px solid white',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                    aria-label={`Set accent ${c}`}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'space-between' }}>
                <label htmlFor="high-contrast">High Contrast</label>
                <input id="high-contrast" type="checkbox" checked={highContrast} onChange={(e) => toggleHighContrast(e.target.checked)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <label htmlFor="language">Language</label>
                <select id="language" value={language} onChange={(e) => changeLanguage(e.target.value)}>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="ta">Tamil</option>
                  <option value="te">Telugu</option>
                </select>
              </div>
              {/* Live Appearance Preview */}
              <div className="card" style={{ padding: '0.75rem', border: '1px dashed var(--gray-300)' }}>
                <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', marginBottom: 8 }}>Preview</div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="badge badge-info">Accent</span>
                    <div style={{ width: 16, height: 16, borderRadius: 9999, background: 'var(--accent)' }} />
                    <span style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>{accentColor}</span>
                  </div>
                  <button className="btn btn-primary" type="button">Primary Button</button>
                  <div className="card" style={{ padding: '0.5rem' }}>
                    <div style={{ fontWeight: 700 }}>Card Title</div>
                    <div style={{ color: 'var(--edu-text-muted)' }}>Body copy adapts to theme and font size.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bookmarks Management */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Bookmarks</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="btn" onClick={clearStudyBookmarks}>Clear Study Tips Bookmarks</button>
              <button className="btn" onClick={clearInterviewBookmarks}>Clear Interview Tips Bookmarks</button>
            </div>
          </div>

          {/* Preferences */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Preferences</h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'space-between' }}>
                <label htmlFor="theme-select">Theme</label>
                <select id="theme-select" value={theme} onChange={(e) => { const t = e.target.value; setTheme(t); applyTheme(t); }}>
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'space-between' }}>
                <label htmlFor="notif-toggle">Notifications</label>
                <input id="notif-toggle" type="checkbox" checked={notifications} onChange={(e) => toggleNotifications(e.target.checked)} />
              </div>
              <div style={{ display: 'grid', gap: '0.25rem' }}>
                <label htmlFor="font-scale">Font Size: {fontScale}%</label>
                <input id="font-scale" type="range" min="40" max="150" step="1" value={fontScale} onChange={(e) => applyFontScale(e.target.value)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'space-between' }}>
                <label htmlFor="reduced-motion">Reduced Motion</label>
                <input id="reduced-motion" type="checkbox" checked={reducedMotion} onChange={(e) => toggleReducedMotion(e.target.checked)} />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Quick Actions</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="btn" type="button" onClick={() => { applyTheme('system'); applyFontScale(100); applyAccent('#3b82f6'); setHighContrast(false); localStorage.setItem('highContrast','false'); alert('Appearance reset to defaults'); }}>Reset Appearance</button>
              <button className="btn" type="button" onClick={exportData}>Export Settings</button>
              <button className="btn" type="button" onClick={clearHistory}>Clear Prediction History</button>
            </div>
          </div>

          {isAdmin && (
            <div className="card" style={{ padding: '1rem' }}>
              <h3 style={{ marginBottom: '0.5rem' }}>Privacy</h3>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'space-between' }}>
                  <label htmlFor="share-analytics">Share Anonymized Analytics</label>
                  <input id="share-analytics" type="checkbox" checked={shareAnalytics} onChange={(e) => toggleShareAnalytics(e.target.checked)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'space-between' }}>
                  <label htmlFor="public-profile">Public Profile</label>
                  <input id="public-profile" type="checkbox" checked={publicProfile} onChange={(e) => togglePublicProfile(e.target.checked)} />
                </div>
              </div>
            </div>
          )}

          {/* Security */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Security</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <button className="btn">Change Password</button>
              <button className="btn">Two-Factor Authentication</button>
            </div>
          </div>


          {isAdmin && (
            <div className="card" style={{ padding: '1rem' }}>
              <h3 style={{ marginBottom: '0.5rem' }}>Data Management</h3>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button className="btn" onClick={exportData}>Export Settings</button>
                <button className="btn" onClick={clearHistory}>Clear Prediction History</button>
                <button className="btn" onClick={resetAvatar}>Reset Avatar</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Settings;
