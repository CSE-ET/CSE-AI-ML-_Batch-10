import { useEffect, useState } from "react";
import PredictionCard from "./PredictionCard";
import { fetchStudents, addStudent, updateStudent, predictStudent, deleteStudent, fetchPredictionHistory } from "../services/api";

import "./StudentPage.css";

function StudentPage() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ 
    name: "", 
    rollNumber: "", 
    cgpa: "", 
    attendance: "", 
    backlogs: "", 
    branch: "", 
    gender: "",
    // Updated inputs: 4 semester CGPAs and one primary language
    "1st Year": "",
    "2nd Year": "",
    "3rd Year": "",
    "4th Year": "",
    primaryLanguage: ""
  });

  // Derive the current student's record (by name) for convenience
  const selfName = (localStorage.getItem('userName') || '').trim().toLowerCase();
  const selfRecord = Array.isArray(students) && selfName
    ? students.find(s => (s.name || '').trim().toLowerCase() === selfName)
    : null;
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const token = localStorage.getItem("token");
  const role = (localStorage.getItem("role") || "student").toLowerCase();
  const isAdmin = role === 'admin';
  const [editingId, setEditingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editReadOnly, setEditReadOnly] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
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

  async function loadStudents() {
    const data = await fetchStudents();
    if (Array.isArray(data)) setStudents(data);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    // Build semester GPA array from 4 boxes
    const semGpas = [form["1st Year"], form["2nd Year"], form["3rd Year"], form["4th Year"]]
      .map(v => (v === "" ? null : Number(v)))
      .filter(v => v !== null && !Number.isNaN(v));

    const payload = {
      name: form.name,
      rollNumber: form.rollNumber,
      cgpa: Number(form.cgpa),
      attendance: Number(form.attendance),
      backlogs: Number(form.backlogs),
      branch: form.branch,
      gender: form.gender,
      semGpas,
      primaryLanguage: form.primaryLanguage
    };

    if (editingId) {
      await updateStudent(editingId, payload, token);
    } else {
      await addStudent(payload, token);
    }
    setForm({ 
      name: "", 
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
    setEditingId(null);
    loadStudents();
  }

  // Prefill inline form with selected student's data (legacy edit button)
  const handleEdit = (student) => {
    setForm({
      name: student.name || "",
      rollNumber: student.rollNumber || "",
      cgpa: String(student.cgpa ?? ""),
      attendance: String(student.attendance ?? ""),
      backlogs: String(student.backlogs ?? ""),
      branch: student.branch || "",
      gender: student.gender || "",
      "1st Year": student.semGpas?.[0] != null ? String(student.semGpas[0]) : "",
      "2nd Year": student.semGpas?.[1] != null ? String(student.semGpas[1]) : "",
      "3rd Year": student.semGpas?.[2] != null ? String(student.semGpas[2]) : "",
      "4th Year": student.semGpas?.[3] != null ? String(student.semGpas[3]) : "",
      primaryLanguage: student.primaryLanguage || ""
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open modal to edit student
  const openEditModal = (student) => {
    setEditId(student._id);
    setEditForm({
      name: student.name || "",
      rollNumber: student.rollNumber || "",
      cgpa: String(student.cgpa ?? ""),
      attendance: String(student.attendance ?? ""),
      backlogs: String(student.backlogs ?? ""),
      branch: student.branch || "",
      gender: student.gender || "",
      "1st Year": student.semGpas?.[0] != null ? String(student.semGpas[0]) : "",
      "2nd Year": student.semGpas?.[1] != null ? String(student.semGpas[1]) : "",
      "3rd Year": student.semGpas?.[2] != null ? String(student.semGpas[2]) : "",
      "4th Year": student.semGpas?.[3] != null ? String(student.semGpas[3]) : "",
      primaryLanguage: student.primaryLanguage || ""
    });
    const selfName = (localStorage.getItem('userName') || '').trim().toLowerCase();
    const isSelf = selfName && student.name && student.name.trim().toLowerCase() === selfName;
    setEditReadOnly(!(isAdmin || isSelf));
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setEditId(null);
  };

  const saveEditModal = async (e) => {
    e?.preventDefault?.();
    if (!editId) return;
    const semGpas = [editForm["1st Year"], editForm["2nd Year"], editForm["3rd Year"], editForm["4th Year"]]
      .map(v => (v === "" ? null : Number(v)))
      .filter(v => v !== null && !Number.isNaN(v));
    const payload = {
      name: editForm.name,
      rollNumber: editForm.rollNumber,
      cgpa: Number(editForm.cgpa),
      attendance: Number(editForm.attendance),
      backlogs: Number(editForm.backlogs),
      branch: editForm.branch,
      gender: editForm.gender,
      semGpas,
      primaryLanguage: editForm.primaryLanguage
    };
    await updateStudent(editId, payload, token);
    closeEditModal();
    loadStudents();
  };


  const handlePredict = async (studentId) => {
    // Guard: only admins or the owner can predict
    if (!isAdmin) {
      if (!selfRecord || studentId !== selfRecord._id) {
        window.toast('You can only predict your own details.', 'error');
        return;
      }
    }
    try {
      const token = localStorage.getItem("token");
      console.log("Calling predict for student ID:", studentId);
      const data = await predictStudent(studentId, token);
      console.log("Full prediction response:", data);
      console.log("Academic success:", data.academic_success);
      console.log("Placement success:", data.placement_success);
      console.log("Setting prediction state with:", data);
      setPrediction(data);
      console.log("Prediction state set");

      // Record this prediction for Profile page visibility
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
        if (prev.length > 50) prev.length = 50; // cap
        localStorage.setItem('userPredictions', JSON.stringify(prev));
      } catch (e) {
        console.warn('Failed to record prediction locally', e);
      }
    } catch (error) {
      console.error("Prediction Error:", error);
    }
  };

  const handleDelete = async (studentId) => {
    try {
      const result = await deleteStudent(studentId, token);
      console.log("Delete result:", result);
      loadStudents();
    } catch (error) {
      console.error("Delete Error:", error);
      alert(`Delete failed: ${error.message}`);
    }
  };
  
  const loadHistory = async (studentId) => {
    setLoading(true);
    const data = await fetchPredictionHistory(studentId, token);
    setLoading(false);
    // Ensure studentName present for display (fallback to the selected student's name)
    const current = students.find(x => x._id === studentId);
    const withNames = Array.isArray(data)
      ? data.map(h => ({ ...h, studentName: h.studentName || (current ? current.name : undefined) }))
      : [];
    setHistory(withNames);
  };

  function logout() {
    localStorage.removeItem("token");
    window.location.reload();
  }

  useEffect(() => {
    loadStudents();
  }, []);

  // Prefill non-admin form with their own student record if available
  useEffect(() => {
    if (!isAdmin && students && students.length) {
      const selfName = (localStorage.getItem('userName') || '').trim().toLowerCase();
      const mine = students.find(s => s.name && s.name.trim().toLowerCase() === selfName);
      if (mine) {
        setForm({
          name: mine.name || "",
          rollNumber: mine.rollNumber || "",
          cgpa: String(mine.cgpa ?? ""),
          attendance: String(mine.attendance ?? ""),
          backlogs: String(mine.backlogs ?? ""),
          branch: mine.branch || "",
          gender: mine.gender || "",
          "1st Year": mine.semGpas?.[0] != null ? String(mine.semGpas[0]) : "",
          "2nd Year": mine.semGpas?.[1] != null ? String(mine.semGpas[1]) : "",
          "3rd Year": mine.semGpas?.[2] != null ? String(mine.semGpas[2]) : "",
          "4th Year": mine.semGpas?.[3] != null ? String(mine.semGpas[3]) : "",
          primaryLanguage: mine.primaryLanguage || ""
        });
        setEditingId(mine._id);
      }
    }
  }, [students, isAdmin]);

  return (
    <div className="student-page-container">
      <div className="page-header">
        <h2 className="page-title">Student Management</h2>
      </div>

      {isAdmin && (
      <form className="student-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <input 
            className="form-input" 
            placeholder="Full Name" 
            value={form.name} 
            onChange={e => setForm({ ...form, name: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="Roll Number" 
            value={form.rollNumber} 
            onChange={e => setForm({ ...form, rollNumber: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="CGPA" 
            type="number" 
            step="0.01" 
            min="0" 
            max="10" 
            value={form.cgpa} 
            onChange={e => setForm({ ...form, cgpa: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="Attendance %" 
            type="number" 
            min="0" 
            max="100" 
            value={form.attendance} 
            onChange={e => setForm({ ...form, attendance: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="Backlogs" 
            type="number" 
            min="0" 
            value={form.backlogs} 
            onChange={e => setForm({ ...form, backlogs: e.target.value })} 
            required
          />
          <select 
            className="form-select" 
            value={form.branch} 
            onChange={e => setForm({ ...form, branch: e.target.value })}
            required
          >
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
          <select 
            className="form-select" 
            value={form.gender} 
            onChange={e => setForm({ ...form, gender: e.target.value })}
            required
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          {/* Updated inputs: 4 Year CGPA boxes */}
          <input
            className="form-input"
            placeholder="1st Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["1st Year"]}
            onChange={e => setForm({ ...form, ["1st Year"]: e.target.value })}
          />
          <input
            className="form-input"
            placeholder="2nd Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["2nd Year"]}
            onChange={e => setForm({ ...form, ["2nd Year"]: e.target.value })}
          />
          <input
            className="form-input"
            placeholder="3rd Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["3rd Year"]}
            onChange={e => setForm({ ...form, ["3rd Year"]: e.target.value })}
          />
          <input
            className="form-input"
            placeholder="4th Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["4th Year"]}
            onChange={e => setForm({ ...form, ["4th Year"]: e.target.value })}
          />
          <select
            className="form-select"
            value={form.primaryLanguage}
            onChange={e => setForm({ ...form, primaryLanguage: e.target.value })}
          >
            <option value="">Select Primary Language</option>
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="C">C</option>
            <option value="C++">C++</option>
            <option value="Rust">Rust</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn-submit" type="submit">{editingId ? "💾 Save Changes" : "➕ Add Student"}</button>
          {editingId && (
            <button type="button" className="btn-secondary" onClick={() => { setEditingId(null); setForm({ name: "", rollNumber: "", cgpa: "", attendance: "", backlogs: "", branch: "", gender: "", "1st Year": "", "2nd Year": "", "3rd Year": "", "4th Year": "", primaryLanguage: "" }); }}>Cancel</button>
          )}
        </div>
      </form>
      )}

      {!isAdmin && (
      <form className="student-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <input 
            className="form-input" 
            placeholder="Full Name" 
            value={form.name} 
            onChange={e => setForm({ ...form, name: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="Roll Number" 
            value={form.rollNumber} 
            onChange={e => setForm({ ...form, rollNumber: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="CGPA" 
            type="number" 
            step="0.01" 
            min="0" 
            max="10" 
            value={form.cgpa} 
            onChange={e => setForm({ ...form, cgpa: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="Attendance %" 
            type="number" 
            min="0" 
            max="100" 
            value={form.attendance} 
            onChange={e => setForm({ ...form, attendance: e.target.value })} 
            required
          />
          <input 
            className="form-input" 
            placeholder="Backlogs" 
            type="number" 
            min="0" 
            value={form.backlogs} 
            onChange={e => setForm({ ...form, backlogs: e.target.value })} 
            required
          />
          <select 
            className="form-select" 
            value={form.branch} 
            onChange={e => setForm({ ...form, branch: e.target.value })}
            required
          >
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
          <select 
            className="form-select" 
            value={form.gender} 
            onChange={e => setForm({ ...form, gender: e.target.value })}
            required
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <input
            className="form-input"
            placeholder="1st Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["1st Year"]}
            onChange={e => setForm({ ...form, ["1st Year"]: e.target.value })}
          />
          <input
            className="form-input"
            placeholder="2nd Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["2nd Year"]}
            onChange={e => setForm({ ...form, ["2nd Year"]: e.target.value })}
          />
          <input
            className="form-input"
            placeholder="3rd Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["3rd Year"]}
            onChange={e => setForm({ ...form, ["3rd Year"]: e.target.value })}
          />
          <input
            className="form-input"
            placeholder="4th Year CGPA"
            type="number"
            step="0.01"
            min="0"
            max="10"
            value={form["4th Year"]}
            onChange={e => setForm({ ...form, ["4th Year"]: e.target.value })}
          />
          <select
            className="form-select"
            value={form.primaryLanguage}
            onChange={e => setForm({ ...form, primaryLanguage: e.target.value })}
          >
            <option value="">Select Primary Language</option>
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="C">C</option>
            <option value="C++">C++</option>
            <option value="Rust">Rust</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn-submit" type="submit">{editingId ? "💾 Save My Changes" : "💾 Save My Details"}</button>
        </div>
      </form>
      )}

      {!isAdmin && (
        <div className="card" style={{ padding: '0.75rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ color: 'var(--edu-text-muted)' }}>
            {selfRecord ? 'You can run a prediction anytime using your saved details.' : 'Save your details above to enable predictions.'}
          </div>
          <div>
            <button
              className="btn-primary"
              disabled={!selfRecord}
              onClick={() => selfRecord && handlePredict(selfRecord._id)}
            >
              Predict My Details
            </button>
          </div>
        </div>
      )}

      <div className="students-list">
        {students.map(s => (
          <div key={s._id} className="student-card">
            <div
              className="student-info"
              onClick={() => openEditModal(s)}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div>
                <h3 className="student-name" style={{ marginBottom: 4 }}>{s.name}</h3>
                <span className="student-roll">{s.rollNumber}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="badge badge-info">CGPA {s.cgpa}</span>
                <span className="badge">Att {s.attendance}%</span>
              </div>
            </div>
            
            {/* Minimal card: no inline expanded details; click opens modal */}

            <div className="student-actions">
              {isAdmin || ((localStorage.getItem('userName')||'').trim().toLowerCase() === (s.name||'').trim().toLowerCase()) ? (
                <button className="btn-predict" onClick={() => handlePredict(s._id)}>
                  Predict
                </button>
              ) : null}
              {isAdmin && (
                <>
                  <button className="btn-history" onClick={() => openEditModal(s)}>Edit</button>
                  <button className="btn-delete" onClick={() => handleDelete(s._id)}>
                    Delete
                  </button>
                </>
              )}
            </div>

            {loading && <p className="loading-text">Loading history...</p>}
            
            {history.length > 0 && (
              <div className="history-section">
                <h4 className="history-title">Recent Predictions</h4>
                <ul className="history-list">
                  {history.map((h, index) => (
                    <li key={index} className="history-item">
                      <span className="history-name">{h.studentName || s.name}</span>
                      <span className="history-dot">•</span>
                      <span className="history-academic" title="Academic label">{h.academic_success}</span>
                      <span className="history-divider">|</span>
                      <span className="history-placement" title="Placement label">{h.placement_success}</span>
                      <span className="history-divider">|</span>
                      <span className="history-date">{new Date(h.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>

      {prediction && (
  <PredictionCard 
    prediction={prediction} 
    onPredict={() => setPrediction(null)}
    onClose={() => setPrediction(null)}  
  />
)}

      {editModalOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 'var(--z-modal)'
          }}
          onClick={(e) => { if (e.target === e.currentTarget) closeEditModal(); }}
        >
          <div
            className="card animate-scale-in"
            style={{ width: 'min(720px, 95%)', maxHeight: '90vh', overflow: 'auto' }}
          >
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Edit Student</h3>
              <button className="btn-secondary" onClick={closeEditModal}>Close</button>
            </div>
            <div className="card-body">
              <form onSubmit={saveEditModal} style={{ display: 'grid', gap: '0.75rem' }}>
                <input className="form-input" placeholder="Full Name" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} required disabled={editReadOnly} />
                <input className="form-input" placeholder="Roll Number" value={editForm.rollNumber} onChange={e => setEditForm({ ...editForm, rollNumber: e.target.value })} required disabled={editReadOnly} />
                <input className="form-input" placeholder="CGPA" type="number" step="0.01" min="0" max="10" value={editForm.cgpa} onChange={e => setEditForm({ ...editForm, cgpa: e.target.value })} required disabled={editReadOnly} />
                <input className="form-input" placeholder="Attendance %" type="number" min="0" max="100" value={editForm.attendance} onChange={e => setEditForm({ ...editForm, attendance: e.target.value })} required disabled={editReadOnly} />
                <input className="form-input" placeholder="Backlogs" type="number" min="0" value={editForm.backlogs} onChange={e => setEditForm({ ...editForm, backlogs: e.target.value })} required disabled={editReadOnly} />

                <select className="form-input" value={editForm.branch} onChange={e => setEditForm({ ...editForm, branch: e.target.value })} required disabled={editReadOnly}>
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

                <select className="form-input" value={editForm.gender} onChange={e => setEditForm({ ...editForm, gender: e.target.value })} required disabled={editReadOnly}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>

                <input className="form-input" placeholder="1st Year CGPA" type="number" step="0.01" min="0" max="10" value={editForm["1st Year"]} onChange={e => setEditForm({ ...editForm, ["1st Year"]: e.target.value })} disabled={editReadOnly} />
                <input className="form-input" placeholder="2nd Year CGPA" type="number" step="0.01" min="0" max="10" value={editForm["2nd Year"]} onChange={e => setEditForm({ ...editForm, ["2nd Year"]: e.target.value })} disabled={editReadOnly} />
                <input className="form-input" placeholder="3rd Year CGPA" type="number" step="0.01" min="0" max="10" value={editForm["3rd Year"]} onChange={e => setEditForm({ ...editForm, ["3rd Year"]: e.target.value })} disabled={editReadOnly} />
                <input className="form-input" placeholder="4th Year CGPA" type="number" step="0.01" min="0" max="10" value={editForm["4th Year"]} onChange={e => setEditForm({ ...editForm, ["4th Year"]: e.target.value })} disabled={editReadOnly} />

                <select className="form-input" value={editForm.primaryLanguage} onChange={e => setEditForm({ ...editForm, primaryLanguage: e.target.value })} disabled={editReadOnly}>
                  <option value="">Select Primary Language</option>
                  <option value="Python">Python</option>
                  <option value="Java">Java</option>
                  <option value="C">C</option>
                  <option value="C++">C++</option>
                  <option value="Rust">Rust</option>
                </select>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {!editReadOnly && <button type="submit" className="btn-primary">Save</button>}
                  <button type="button" className="btn-secondary" onClick={closeEditModal}>Close</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default StudentPage;
