import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { predictStudent, fetchStudents, addStudent, updateStudent, deleteStudent } from "../services/api";
import PredictionCard from "./PredictionCard";

function Predict() {
  const navigate = useNavigate();
  const role = (localStorage.getItem("role") || "student").toLowerCase();
  const isAdmin = role === "admin";
  const userName = (localStorage.getItem("userName") || "").trim().toLowerCase();
  const [students, setStudents] = useState([]);
  const [selfCache, setSelfCache] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [interviewForm, setInterviewForm] = useState({
    role: "",
    round: "",
    company: "",
    notes: ""
  });
  const [interviewResult, setInterviewResult] = useState(null);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const openInterviewModal = () => { setError(""); setShowInterviewModal(true); };
  const closeInterviewModal = () => { setShowInterviewModal(false); };
  
  // Prevent background scroll when modal is open for stable centering
  useEffect(() => {
    if (showInterviewModal) document.body.classList.add('modal-open');
    else document.body.classList.remove('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, [showInterviewModal]);
  // Backwards-compat alias to avoid undefined errors from older handlers
  const scrollToInterviewSection = openInterviewModal;

  useEffect(() => {
    if (!showInterviewModal) return;
    const onKey = (e) => { if (e.key === 'Escape') closeInterviewModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showInterviewModal]);
  const [form, setForm] = useState({
    name: localStorage.getItem('userName') || "",
    rollNumber: "",
    cgpa: "",
    attendance: "",
    backlogs: "",
    branch: "",
    gender: "",
    "1st Year": "",
    "2nd Year": "",
    "3rd Year": "",
    "4th Year": "",
    primaryLanguage: ""
  });

  const selfRecord = useMemo(() => {
    if (!Array.isArray(students) || !userName) return null;
    return students.find(s => (s.name || "").trim().toLowerCase() === userName) || null;
  }, [students, userName]);

  // For admins: find the student the form refers to (prefer rollNumber)
  const selectedStudent = useMemo(() => {
    if (!Array.isArray(students)) return null;
    const roll = String(form.rollNumber || '').trim().toLowerCase();
    if (roll) {
      const byRoll = students.find(s => String(s.rollNumber || '').trim().toLowerCase() === roll);
      if (byRoll) return byRoll;
    }
    const nm = String(form.name || '').trim().toLowerCase();
    if (nm) return students.find(s => String(s.name || '').trim().toLowerCase() === nm) || null;
    return null;
  }, [students, form.rollNumber, form.name]);

  useEffect(() => {
    // Load cached students immediately for instant UI after refresh
    try {
      const cached = JSON.parse(localStorage.getItem('studentsCache') || '[]');
      if (Array.isArray(cached)) setStudents(cached);
    } catch {}
    // Load self record cache as fallback for Saved Details panel
    try {
      const sc = JSON.parse(localStorage.getItem('selfRecordCache') || 'null');
      if (sc && typeof sc === 'object') setSelfCache(sc);
    } catch {}
    // Then refresh from API
    (async () => {
      try {
        const list = await fetchStudents();
        if (Array.isArray(list)) {
          setStudents(list);
          try { localStorage.setItem('studentsCache', JSON.stringify(list)); } catch {}
          // Refresh selfRecord cache from server list for accuracy
          try {
            const mine = list.find(s => (s.name || '').trim().toLowerCase() === userName);
            if (mine) {
              localStorage.setItem('selfRecordCache', JSON.stringify(mine));
              setSelfCache(mine);
            }
          } catch {}
        }
      } catch {}
    })();
  }, [userName]);

  // When students list loads, prefill form from selfRecord
  useEffect(() => {
    if (!isAdmin && selfRecord) {
      setForm({
        name: selfRecord.name || (localStorage.getItem('userName') || ''),
        rollNumber: selfRecord.rollNumber || "",
        cgpa: String(selfRecord.cgpa ?? ""),
        attendance: String(selfRecord.attendance ?? ""),
        backlogs: String(selfRecord.backlogs ?? ""),
        branch: selfRecord.branch || "",
        gender: selfRecord.gender || "",
        "1st Year": selfRecord.semGpas?.[0] != null ? String(selfRecord.semGpas[0]) : "",
        "2nd Year": selfRecord.semGpas?.[1] != null ? String(selfRecord.semGpas[1]) : "",
        "3rd Year": selfRecord.semGpas?.[2] != null ? String(selfRecord.semGpas[2]) : "",
        "4th Year": selfRecord.semGpas?.[3] != null ? String(selfRecord.semGpas[3]) : "",
        primaryLanguage: selfRecord.primaryLanguage || ""
      });
    }
  }, [selfRecord, isAdmin]);

  const saveMyDetails = async (e) => {
    e?.preventDefault?.();
    setError("");
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Not authenticated. Please sign in again.');
      const toNum = (v) => {
        if (v === "" || v === null || v === undefined) return null;
        const n = Number(v);
        if (Number.isNaN(n)) throw new Error('Please enter valid numeric values for CGPA, Attendance and Backlogs.');
        return n;
      };
      const semGpas = [form["1st Year"], form["2nd Year"], form["3rd Year"], form["4th Year"]]
        .map(toNum)
        .filter(v => v !== null);
      const payload = {
        name: (form.name || localStorage.getItem('userName') || '').trim(),
        rollNumber: String(form.rollNumber || '').trim(),
        cgpa: toNum(form.cgpa),
        attendance: toNum(form.attendance),
        backlogs: toNum(form.backlogs),
        branch: String(form.branch || '').trim(),
        gender: String(form.gender || '').trim(),
        semGpas,
        primaryLanguage: String(form.primaryLanguage || '').trim()
      };

      if (!payload.name || !payload.rollNumber) throw new Error('Name and Roll Number are required.');

      // Decide whether to update or create
      let targetId = null;
      if (isAdmin) {
        const byRoll = (students || []).find(s => String(s.rollNumber || '').trim().toLowerCase() === payload.rollNumber.toLowerCase());
        if (byRoll?._id) targetId = byRoll._id;
      } else if (selfRecord?._id) {
        targetId = selfRecord._id;
      }

      if (targetId) {
        await updateStudent(targetId, payload, token);
      } else {
        await addStudent(payload, token);
      }
      // Optimistic update so the panel under the form appears immediately
      try {
        setStudents(prev => {
          const rollKey = String(payload.rollNumber || '').trim().toLowerCase();
          const nameKey = String(payload.name || '').trim().toLowerCase();
          const idx = Array.isArray(prev) ? prev.findIndex(s => String(s.rollNumber || '').trim().toLowerCase() === rollKey || String(s.name || '').trim().toLowerCase() === nameKey) : -1;
          const merged = { ...(idx >= 0 ? prev[idx] : {}), ...payload };
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = merged;
            return copy;
          }
          return Array.isArray(prev) ? [...prev, merged] : [merged];
        });
        // For students, update self cache immediately so it shows even before refetch
        if (!isAdmin) {
          localStorage.setItem('selfRecordCache', JSON.stringify(payload));
          setSelfCache(payload);
        }
      } catch {}
      // Then refresh from API for authoritative data and persist caches
      const list = await fetchStudents();
      if (Array.isArray(list)) {
        setStudents(list);
        try { localStorage.setItem('studentsCache', JSON.stringify(list)); } catch {}
        try {
          const updated = list.find(s => (s.rollNumber || '').trim().toLowerCase() === String(payload.rollNumber).trim().toLowerCase())
            || list.find(s => (s.name || '').trim().toLowerCase() === (payload.name || '').trim().toLowerCase());
          if (updated) {
            localStorage.setItem('selfRecordCache', JSON.stringify(updated));
            setSelfCache(updated);
          }
        } catch {}
      }
      window.toast('Student details saved successfully', 'success');
    } catch (e) {
      setError(e?.message || "Failed to save details. Please try again.");
    }
  };

  const deleteMyDetails = async () => {
    if (!selfRecord?._id) return;
    if (!confirm('Delete your saved details? This cannot be undone.')) return;
    try {
      const token = localStorage.getItem('token');
      await deleteStudent(selfRecord._id, token);
      const list = await fetchStudents();
      if (Array.isArray(list)) {
        setStudents(list);
        try { localStorage.setItem('studentsCache', JSON.stringify(list)); } catch {}
      }
      try { localStorage.removeItem('selfRecordCache'); setSelfCache(null); } catch {}
      // Reset form to minimal defaults
      setForm(prev => ({
        ...prev,
        rollNumber: "",
        cgpa: "",
        attendance: "",
        backlogs: "",
        branch: "",
        gender: "",
        "1st Year": "",
        "2nd Year": "",
        "3rd Year": "",
        "4th Year": "",
        primaryLanguage: ""
      }));
    } catch (e) {
      setError('Failed to delete details.');
    }
  };

  // Admin/Student: delete a student by id (with confirmation) and refresh caches
  const deleteStudentRecord = async (studentId) => {
    if (!studentId) return;
    if (!confirm('Delete this saved student? This cannot be undone.')) return;

    // Optimistic remove from UI and cache
    const prevList = Array.isArray(students) ? [...students] : [];
    const nextList = prevList.filter(s => s._id !== studentId);
    setStudents(nextList);
    try { localStorage.setItem('studentsCache', JSON.stringify(nextList)); } catch {}
    try { if (selfRecord?._id === studentId) { localStorage.removeItem('selfRecordCache'); setSelfCache(null); } } catch {}

    try {
      const token = localStorage.getItem('token');
      await deleteStudent(studentId, token);
      // Soft refresh, but ignore server errors; UI already reflects deletion
      try {
        const list = await fetchStudents();
        if (Array.isArray(list)) {
          setStudents(list);
          try { localStorage.setItem('studentsCache', JSON.stringify(list)); } catch {}
        }
      } catch {}
      window.toast('Student deleted successfully', 'success');
    } catch (e) {
      // Rollback on failure
      setStudents(prevList);
      try { localStorage.setItem('studentsCache', JSON.stringify(prevList)); } catch {}
      setError(e?.message || 'Failed to delete the student.');
    }
  };

  const editScrollToForm = () => {
    try {
      const el = document.querySelector('form.card');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {}
  };

  const runPredict = async (studentId) => {
    setError("");
    // Students can only predict their own saved record
    if (!isAdmin) {
      if (!selfRecord || studentId !== selfRecord._id) {
        setError("You can only predict your own details.");
        return;
      }
    }
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const data = await predictStudent(studentId, token);
      setPrediction(data);
      try {
        const target = students.find(s => s._id === studentId);
        const entry = {
          id: studentId,
          studentName: target ? target.name : undefined,
          academic: data.academic_success,
          placement: data.placement_success,
          at: new Date().toISOString()
        };
        const prev = JSON.parse(localStorage.getItem('userPredictions') || '[]');
        prev.unshift(entry);
        if (prev.length > 50) prev.length = 50;
        localStorage.setItem('userPredictions', JSON.stringify(prev));
      } catch {}
    } catch (e) {
      setError("Prediction failed. Please verify your details are saved.");
    } finally {
      setLoading(false);
    }
  };

  // For admins: predict using the student selected by name in the form
  const predictFromFormName = async () => {
    try {
      const target = (students || []).find(s => (s.name || '').trim().toLowerCase() === (form.name || '').trim().toLowerCase());
      if (!target?._id) {
        setError('Please save this student first, then try Predict.');
        return;
      }
      await runPredict(target._id);
    } catch {
      setError('Unable to run prediction for the selected student.');
    }
  };

  const analyzeInterview = (student, details) => {
    const cg = Number(student?.cgpa ?? 0) || 0;
    const att = Number(student?.attendance ?? 0) || 0;
    const bl = Number(student?.backlogs ?? 0) || 0;
    const branch = String(student?.branch || '').toLowerCase();
    const lang = String(student?.primaryLanguage || '').toLowerCase();
    const role = String(details?.role || '').toLowerCase();
    const round = String(details?.round || '').toLowerCase();
    let skills = 0, comm = 0, problem = 0, compcs = 0, consistency = 0;
    skills += cg >= 8.0 ? 2 : cg >= 7.0 ? 1 : 0;
    compcs += (branch.includes('cse') || branch.includes('it') || branch.includes('ai')) ? 2 : 0;
    problem += cg >= 7.5 ? 1 : 0;
    consistency += att >= 85 ? 2 : att >= 70 ? 1 : 0;
    if (bl > 0) consistency -= 1;
    if (role.includes('java') && lang.includes('java')) skills += 2;
    if (role.includes('python') && lang.includes('python')) skills += 2;
    if (role.includes('data') || role.includes('ml') || role.includes('ai')) {
      problem += 1; compcs += 1;
    }
    if (round.includes('aptitude') || round.includes('online') || round.includes('assessment')) problem += 1;
    if (round.includes('technical')) { skills += 1; compcs += 1; }
    if (round.includes('hr') || round.includes('manager')) comm += 2;
    const total = Math.max(0, skills) + Math.max(0, comm) + Math.max(0, problem) + Math.max(0, compcs) + Math.max(0, consistency);
    const outOf = 10;
    const score = Math.min(outOf, Math.round((total / 12) * outOf));
    const strengths = [];
    if (skills >= 2) strengths.push('Core skills match the role');
    if (problem >= 2 || cg >= 8) strengths.push('Good problem-solving fundamentals');
    if (consistency >= 2) strengths.push('Consistent academics and attendance');
    const gaps = [];
    if (round.includes('technical') && skills < 2) gaps.push('Strengthen core DSA, OOP, and role-specific tech stack');
    if ((round.includes('aptitude') || round.includes('online')) && problem < 2) gaps.push('Practice timed aptitude and coding challenges');
    if ((round.includes('hr') || round.includes('manager')) && comm < 2) gaps.push('Improve behavioral answers and STAR storytelling');
    if (bl > 0) gaps.push('Address backlogs with a clear plan and recent wins');
    const actions = [];
    if (round.includes('technical')) actions.push('Solve 20-30 role-relevant problems (LeetCode/Easy-Medium), revise 2 projects end-to-end');
    if (round.includes('aptitude') || round.includes('online')) actions.push('Daily 30-45 mins timed practice on aptitude and coding tests');
    if (round.includes('hr') || round.includes('manager')) actions.push('Prepare 10 STAR stories, mock interview with peer or mentor');
    if (role) actions.push(`Review top topics for ${details.role} interviews and build a curated notes sheet`);
    return {
      score,
      band: score >= 8 ? 'Strong' : score >= 6 ? 'Good' : score >= 4 ? 'Average' : 'Needs Improvement',
      strengths,
      gaps,
      actions
    };
  };

  const runInterviewAnalysis = () => {
    setError("");
    const target = isAdmin ? selectedStudent : selfRecord;
    if (!target?._id) { setError('Please save/select a student before analysis.'); return; }
    if (!interviewForm.role || !interviewForm.round) { setError('Role and Round are required for interview analysis.'); return; }
    const res = analyzeInterview(target, interviewForm);
    setInterviewResult(res);
  };


  const adminPrefillFromSelected = () => {
    if (!selectedStudent) return;
    setForm({
      name: selectedStudent.name || '',
      rollNumber: selectedStudent.rollNumber || '',
      cgpa: selectedStudent.cgpa != null ? String(selectedStudent.cgpa) : '',
      attendance: selectedStudent.attendance != null ? String(selectedStudent.attendance) : '',
      backlogs: selectedStudent.backlogs != null ? String(selectedStudent.backlogs) : '',
      branch: selectedStudent.branch || '',
      gender: selectedStudent.gender || '',
      "1st Year": selectedStudent.semGpas?.[0] != null ? String(selectedStudent.semGpas[0]) : '',
      "2nd Year": selectedStudent.semGpas?.[1] != null ? String(selectedStudent.semGpas[1]) : '',
      "3rd Year": selectedStudent.semGpas?.[2] != null ? String(selectedStudent.semGpas[2]) : '',
      "4th Year": selectedStudent.semGpas?.[3] != null ? String(selectedStudent.semGpas[3]) : '',
      primaryLanguage: selectedStudent.primaryLanguage || ''
    });
    editScrollToForm();
  };

  const deleteSelectedStudent = async () => {
    if (!selectedStudent?._id) return;
    if (!confirm('Delete this student? This cannot be undone.')) return;
    try {
      const token = localStorage.getItem('token');
      await deleteStudent(selectedStudent._id, token);
      const list = await fetchStudents();
      if (Array.isArray(list)) setStudents(list);
      setError('');
      window.toast('Student deleted', 'success');
    } catch (e) {
      setError('Failed to delete student.');
    }
  };

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ background: 'var(--edu-gradient)', color: 'white', padding: '24px 20px' }}>
          <div style={{ width: '100%', maxWidth: 980, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0 }}>Predict</h2>
              <p style={{ marginTop: 6, opacity: 0.9 }}>Run academic and placement predictions.</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => navigate('/history')}>View History</button>
              <button className="btn" onClick={() => navigate('/settings')}>Open Settings</button>
            </div>
          </div>
        </div>
      </div>

      {/* Predict form (available to both students and admins) */}
      <form className="card" onSubmit={saveMyDetails} style={{ padding: '1rem' }}>
        <h3 style={{ marginTop: 0, marginBottom: '0.5rem' }}>{isAdmin ? 'Student Details' : 'My Details'}</h3>
        <div className="form-grid" style={{ display: 'grid', gap: '0.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <input className="form-input" placeholder={isAdmin ? 'Student Full Name' : 'Full Name'} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <input className="form-input" placeholder="Roll Number" value={form.rollNumber} onChange={e => setForm({ ...form, rollNumber: e.target.value })} required />
          <input className="form-input" placeholder="CGPA" type="number" step="0.01" min="0" max="10" value={form.cgpa} onChange={e => setForm({ ...form, cgpa: e.target.value })} required />
          <input className="form-input" placeholder="Attendance %" type="number" min="0" max="100" value={form.attendance} onChange={e => setForm({ ...form, attendance: e.target.value })} required />
          <input className="form-input" placeholder="Backlogs" type="number" min="0" value={form.backlogs} onChange={e => setForm({ ...form, backlogs: e.target.value })} required />
          <select className="form-select" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} required>
            <option value="">Select Branch</option>
            <option value="CSE">Computer Science</option>
            <option value="CSE(AI&ML)">CSE(AI&ML)</option>
            <option value="AI&ML">AI&ML</option>
            <option value="CSE(DS)">CSE(DS)</option>
            <option value="CSE(CS)">CSE(CS)</option>
            <option value="IT">IT</option>
            <option value="ECE">Electronics</option>
            <option value="MECH">Mechanical</option>
            <option value="CIVIL">Civil</option>
            <option value="EEE">Electrical</option>
          </select>
          <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} required>
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <input className="form-input" placeholder="1st Year CGPA" type="number" step="0.01" min="0" max="10" value={form["1st Year"]} onChange={e => setForm({ ...form, ["1st Year"]: e.target.value })} />
          <input className="form-input" placeholder="2nd Year CGPA" type="number" step="0.01" min="0" max="10" value={form["2nd Year"]} onChange={e => setForm({ ...form, ["2nd Year"]: e.target.value })} />
          <input className="form-input" placeholder="3rd Year CGPA" type="number" step="0.01" min="0" max="10" value={form["3rd Year"]} onChange={e => setForm({ ...form, ["3rd Year"]: e.target.value })} />
          <input className="form-input" placeholder="4th Year CGPA" type="number" step="0.01" min="0" max="10" value={form["4th Year"]} onChange={e => setForm({ ...form, ["4th Year"]: e.target.value })} />
          <select className="form-select" value={form.primaryLanguage} onChange={e => setForm({ ...form, primaryLanguage: e.target.value })}>
            <option value="">Select Primary Language</option>
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="C">C</option>
            <option value="C++">C++</option>
            <option value="Rust">Rust</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" type="submit">{isAdmin ? 'Save Student' : (selfRecord ? 'Save Changes' : 'Save My Details')}</button>
          {isAdmin ? (
            <button className="btn" type="button" disabled={loading} onClick={predictFromFormName}>
              {loading ? 'Predicting…' : 'Predict'}
            </button>
          ) : (
            <button className="btn" type="button" disabled={!selfRecord || loading} onClick={() => selfRecord && runPredict(selfRecord._id)}>
              {loading ? 'Predicting…' : 'Predict My Details'}
            </button>
          )}
        </div>
        {error && <div style={{ color: 'var(--danger-600)', marginTop: 8 }}>{error}</div>}
      </form>

      {/* Saved/Selected details panel under the form (visible for both roles) */}
      {(() => {
        const detail = isAdmin ? selectedStudent : (selfRecord || selfCache);
        if (!detail) return null;
        return (
          <div className="card" style={{ padding: '1rem', display: 'grid', gap: '0.5rem', marginTop: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{isAdmin ? 'Selected Student' : 'Saved Details'}</h3>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="button" disabled={loading || !detail?._id} onClick={() => detail?._id && runPredict(detail._id)}>
                  {loading ? 'Predicting…' : 'Predict'}
                </button>
                <button className="btn" type="button" onClick={editScrollToForm}>Edit</button>
              <button className="btn" type="button" onClick={() => deleteStudentRecord(selectedStudent._id)}>Delete</button>
                {!isAdmin && (<button className="btn" type="button" onClick={deleteMyDetails}>Delete</button>)}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem' }}>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Name</div><div style={{ fontWeight: 700 }}>{detail.name || '-'}</div></div>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Roll</div><div style={{ fontWeight: 700 }}>{detail.rollNumber || '-'}</div></div>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>CGPA</div><div style={{ fontWeight: 700 }}>{detail.cgpa ?? '-'}</div></div>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Attendance</div><div style={{ fontWeight: 700 }}>{detail.attendance ?? '-'}</div></div>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Backlogs</div><div style={{ fontWeight: 700 }}>{detail.backlogs ?? '-'}</div></div>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Branch</div><div style={{ fontWeight: 700 }}>{detail.branch || '-'}</div></div>
              <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Language</div><div style={{ fontWeight: 700 }}>{detail.primaryLanguage || '-'}</div></div>
            </div>
          </div>
        );
      })()}

      {/* Selected student panel for admins */}
      {isAdmin && selectedStudent && (
        <div className="card" style={{ padding: '1rem', display: 'grid', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>Selected Student (Admin)</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" type="button" disabled={loading} onClick={() => runPredict(selectedStudent._id)}>
                {loading ? 'Predicting…' : 'Predict'}
              </button>
              <button className="btn" type="button" onClick={editScrollToForm}>Edit</button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem' }}>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Name</div><div style={{ fontWeight: 700 }}>{selectedStudent.name || '-'}</div></div>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Roll</div><div style={{ fontWeight: 700 }}>{selectedStudent.rollNumber || '-'}</div></div>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>CGPA</div><div style={{ fontWeight: 700 }}>{selectedStudent.cgpa ?? '-'}</div></div>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Attendance</div><div style={{ fontWeight: 700 }}>{selectedStudent.attendance ?? '-'}</div></div>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Backlogs</div><div style={{ fontWeight: 700 }}>{selectedStudent.backlogs ?? '-'}</div></div>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Branch</div><div style={{ fontWeight: 700 }}>{selectedStudent.branch || '-'}</div></div>
            <div className="card" style={{ padding: '0.6rem' }}><div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Language</div><div style={{ fontWeight: 700 }}>{selectedStudent.primaryLanguage || '-'}</div></div>
          </div>
        </div>
      )}

      {/* Always show saved students list under the form (Admin only list) */}
      {isAdmin && Array.isArray(students) && students.length > 0 && (
        <div className="card" style={{ padding: '1rem', display: 'grid', gap: '0.75rem', marginTop: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>Saved Students</h3>
            <div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Showing {students.length}</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.6rem' }}>
            {students.map(s => (
              <div key={s._id || `${s.rollNumber}-${s.name}`} className="card" style={{ padding: '0.75rem', display: 'grid', gap: '0.25rem' }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8 }}>
                  <div style={{ fontWeight: 700 }}>{s.name || '-'}</div>
                  <button className="btn" type="button" onClick={() => {
                    setForm(prev => ({
                      ...prev,
                      name: s.name || '',
                      rollNumber: s.rollNumber || '',
                      cgpa: String(s.cgpa ?? ''),
                      attendance: String(s.attendance ?? ''),
                      backlogs: String(s.backlogs ?? ''),
                      branch: s.branch || '',
                      gender: s.gender || '',
                      "1st Year": s.semGpas?.[0] != null ? String(s.semGpas[0]) : '',
                      "2nd Year": s.semGpas?.[1] != null ? String(s.semGpas[1]) : '',
                      "3rd Year": s.semGpas?.[2] != null ? String(s.semGpas[2]) : '',
                      "4th Year": s.semGpas?.[3] != null ? String(s.semGpas[3]) : '',
                      primaryLanguage: s.primaryLanguage || ''
                    }));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}>Load</button>
                </div>
                <div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>Roll: <strong>{s.rollNumber || '-'}</strong></div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3, minmax(0,1fr))', gap:6 }}>
                  <div style={{ fontSize: 12 }}>CGPA: <strong>{s.cgpa ?? '-'}</strong></div>
                  <div style={{ fontSize: 12 }}>Att: <strong>{s.attendance ?? '-'}</strong></div>
                  <div style={{ fontSize: 12 }}>BL: <strong>{s.backlogs ?? '-'}</strong></div>
                </div>
                <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginTop:6 }}>
                  <button className="btn" type="button" onClick={() => runPredict(s._id)} disabled={!s._id || loading}>{loading ? 'Predict…' : 'Predict'}</button>
                  <button className="btn" type="button" onClick={openInterviewModal}>Analyze</button>
                  <button className="btn" type="button" onClick={() => deleteStudentRecord(s._id)} disabled={!s._id}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="card" style={{ padding: '1rem', display: 'grid', gap: '0.5rem' }}>
          <div style={{ fontWeight: 700 }}>Admin Notice</div>
          <div style={{ color: 'var(--edu-text-muted)' }}>
            Predictions are self-service for students on this page.
          </div>
        </div>
      )}

      {showInterviewModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="iv-title" onClick={closeInterviewModal}>
          <div className="modal-card" onClick={(e)=>e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="iv-title" style={{ margin: 0 }}>Interview Review & Guidance</h3>
              <button className="btn" onClick={closeInterviewModal}>Close</button>
            </div>
            <div className="modal-body">
              <div className="form-grid" style={{ display: 'grid', gap: '0.6rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                <input className="form-input" placeholder="Job Role (e.g., Java Developer)" value={interviewForm.role} onChange={e=>setInterviewForm({...interviewForm, role:e.target.value})} />
                <select className="form-select" value={interviewForm.round} onChange={e=>setInterviewForm({...interviewForm, round:e.target.value})}>
                  <option value="">Select Round</option>
                  <option value="Online Assessment">Online Assessment</option>
                  <option value="Technical Round 1">Technical Round 1</option>
                  <option value="Technical Round 2">Technical Round 2</option>
                  <option value="Managerial">Managerial</option>
                  <option value="HR">HR</option>
                </select>
                <input className="form-input" placeholder="Company (optional)" value={interviewForm.company} onChange={e=>setInterviewForm({...interviewForm, company:e.target.value})} />
                <textarea className="form-textarea" rows={3} placeholder="Notes (optional): topics asked, where you felt stuck" value={interviewForm.notes} onChange={e=>setInterviewForm({...interviewForm, notes:e.target.value})} />
              </div>
              <div className="modal-actions">
                <button className="btn" type="button" onClick={()=>{ setInterviewForm({ role:"", round:"", company:"", notes:"" }); setInterviewResult(null); }}>Clear</button>
                <button className="btn btn-primary" type="button" onClick={runInterviewAnalysis}>Analyze</button>
              </div>
              {interviewResult && (
                <div className="modal-section">
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
                    <div style={{ fontWeight:800 }}>Estimated Performance: {interviewResult.band} ({interviewResult.score}/10)</div>
                  </div>
                  {Array.isArray(interviewResult.strengths) && interviewResult.strengths.length>0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize:12, color:'var(--edu-text-muted)', marginBottom:4 }}>Strengths</div>
                      <ul style={{ margin:0, paddingLeft:'1.1rem' }}>
                        {interviewResult.strengths.map((s,i)=>(<li key={i}>{s}</li>))}
                      </ul>
                    </div>
                  )}
                  {Array.isArray(interviewResult.gaps) && interviewResult.gaps.length>0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize:12, color:'var(--edu-text-muted)', marginBottom:4 }}>Gaps</div>
                      <ul style={{ margin:0, paddingLeft:'1.1rem' }}>
                        {interviewResult.gaps.map((s,i)=>(<li key={i}>{s}</li>))}
                      </ul>
                    </div>
                  )}
                  {Array.isArray(interviewResult.actions) && interviewResult.actions.length>0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize:12, color:'var(--edu-text-muted)', marginBottom:4 }}>Action Plan (2-3 weeks)</div>
                      <ul style={{ margin:0, paddingLeft:'1.1rem' }}>
                        {interviewResult.actions.map((s,i)=>(<li key={i}>{s}</li>))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {prediction && (
        <PredictionCard
          prediction={prediction}
          onPredict={() => setPrediction(null)}
          onClose={() => setPrediction(null)}
        />
      )}
    </div>
  );
}

export default Predict;
