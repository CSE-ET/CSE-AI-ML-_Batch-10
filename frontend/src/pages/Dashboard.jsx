import { useEffect, useMemo, useState } from "react";
import { Pie, Bar, Line } from "react-chartjs-2";
import { useNavigate } from "react-router-dom";
import { Chart as ChartJS, ArcElement, BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler } from "chart.js";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";
import "./Dashboard.css";
import { fetchStudents } from "../services/api";

ChartJS.register(ArcElement, BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

function Dashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({});
  const [academicChart, setAcademicChart] = useState([]);
  const [placementChart, setPlacementChart] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const [students, setStudents] = useState([]);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingCharts, setLoadingCharts] = useState(false);
  const role = (localStorage.getItem('role') || 'student').toLowerCase();
  const isAdmin = role === 'admin';
  const [rangeDays, setRangeDays] = useState(7);

  const token = localStorage.getItem("token");

  const COLORS = { primary: '#3b82f6', primaryDark: '#2563eb', success: '#22c55e', warning: '#f59e0b', danger: '#ef4444', grid: 'rgba(17,24,39,0.08)' };
  const baseLegend = { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } };

  if (!token) {
    return (
      <div className="auth-required">
        <div className="auth-card">
          <h2>🔒 Authentication Required</h2>
          <p>Please log in to access the dashboard.</p>
          <button className="btn-primary" onClick={() => window.location.href = "/login"}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  async function handleApiResponse(response) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
      return null;
    }
    try {
      return await response.json();
    } catch (e) {
      return null;
    }
  }

  async function fetchSummary() {
    try {
      setLoadingSummary(true);
      const res = await fetch("http://localhost:5000/api/analytics/summary", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await handleApiResponse(res);
      if (data) setSummary(data);
    } catch (e) {
      setSummary({});
    } finally {
      setLoadingSummary(false);
    }
  }

  async function fetchCharts() {
    try {
      setLoadingCharts(true);
      const [res1, res2] = await Promise.all([
        fetch("http://localhost:5000/api/analytics/academic-chart", {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch("http://localhost:5000/api/analytics/placement-chart", {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      const [data1, data2] = await Promise.all([
        handleApiResponse(res1),
        handleApiResponse(res2)
      ]);
      setAcademicChart(Array.isArray(data1) ? data1 : []);
      setPlacementChart(Array.isArray(data2) ? data2 : []);
    } catch (e) {
      setAcademicChart([]);
      setPlacementChart([]);
    } finally {
      setLoadingCharts(false);
    }
  }

  async function fetchRecent() {
    try {
      setLoadingRecent(true);
      if (isAdmin) {
        const res = await fetch("http://localhost:5000/api/analytics/recent", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await handleApiResponse(res);
        setRecent(Array.isArray(data) ? data : []);
      } else {
        const local = JSON.parse(localStorage.getItem('userPredictions') || '[]');
        setRecent(Array.isArray(local) ? local : []);
      }
    } catch (e) {
      setRecent([]);
    } finally {
      setLoadingRecent(false);
    }
  }

  useEffect(() => {
    if (isAdmin) {
      fetchSummary();
      fetchCharts();
    }
    fetchRecent();
    (async () => {
      try {
        const list = await fetchStudents();
        if (Array.isArray(list)) setStudents(list);
      } catch {}
    })();
  }, [isAdmin]);

  function downloadCSV() {
    const rows = recent.map((r) => {
      const pick = (...vals) => { for (const v of vals) if (v !== undefined && v !== null && v !== '') return v; };
      const name = pick(r.studentName, r.student_name, r.fullName, r.name, r.student) ?? 'Unknown';
      const roll = pick(r.rollNumber, r.roll, r.roll_no, r.rollNo) ?? '-';
      const branch = pick(r.branch, r.department) ?? '-';
      const gender = pick(r.gender) ?? '-';
      const lang = pick(r.primaryLanguage, r.language, r.lang) ?? '-';
      const cgpa = pick(r.cgpa, r.CGPA, r.gpa, r.GPA) ?? 0;
      const att = pick(r.attendance, r.Attendance, r.attend, r.Att) ?? 0;
      const bl = pick(r.backlogs, r.Backlogs, r.arrears, r.Arrears, r.backlog) ?? 0;
      const acad = pick(r.academic_success, r.academic, r.academics) ?? 'Unknown';
      const place = pick(r.placement_success, r.placement, r.hiring) ?? 'Unknown';
      const dt = pick(r.createdAt, r.date, r.at);
      const dateStr = dt ? new Date(dt).toLocaleString() : '-';
      return { name, roll, branch, gender, cgpa, att, bl, lang, acad, place, dateStr };
    });
    let csv = "Name,Roll No,Branch,Gender,CGPA,Attendance,Backlogs,Academic,Placement,Date\n";
    rows.forEach(r => {
      csv += `${r.name},${r.roll},${r.branch},${r.gender},${r.cgpa},${r.att},${r.bl},${r.acad},${r.place},${r.dateStr}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "Prediction_Report.csv");
  }

  function downloadPDF() {
    const doc = new jsPDF();
    doc.text("Prediction Report", 14, 10);
    const pick = (...vals) => { for (const v of vals) if (v !== undefined && v !== null && v !== '') return v; };
    const body = recent.map((r) => {
      const name = pick(r.studentName, r.student_name, r.fullName, r.name, r.student) ?? 'Unknown';
      const roll = pick(r.rollNumber, r.roll, r.roll_no, r.rollNo) ?? '-';
      const branch = pick(r.branch, r.department) ?? '-';
      const gender = pick(r.gender) ?? '-';
      const lang = pick(r.primaryLanguage, r.language, r.lang) ?? '-';
      const cgpa = pick(r.cgpa, r.CGPA, r.gpa, r.GPA) ?? 0;
      const att = pick(r.attendance, r.Attendance, r.attend, r.Att) ?? 0;
      const bl = pick(r.backlogs, r.Backlogs, r.arrears, r.Arrears, r.backlog) ?? 0;
      const acad = pick(r.academic_success, r.academic, r.academics) ?? 'Unknown';
      const place = pick(r.placement_success, r.placement, r.hiring) ?? 'Unknown';
      const dt = pick(r.createdAt, r.date, r.at);
      const dateStr = dt ? new Date(dt).toLocaleString() : '-';
      return [name, roll, branch, gender, cgpa, att, bl, acad, place, dateStr];
    });
    doc.autoTable({
      head: [["Name", "Roll No", "Branch", "Gender", "CGPA", "Attendance", "Backlogs", "Academic", "Placement", "Date"]],
      body
    });
    doc.save("Prediction_Report.pdf");
  }

  function downloadExcel() {
    const pick = (...vals) => { for (const v of vals) if (v !== undefined && v !== null && v !== '') return v; };
    const rows = recent.map((r) => ({
      Name: pick(r.studentName, r.student_name, r.fullName, r.name, r.student) ?? 'Unknown',
      "Roll No": pick(r.rollNumber, r.roll, r.roll_no, r.rollNo) ?? '-',
      Branch: pick(r.branch, r.department) ?? '-',
      Gender: pick(r.gender) ?? '-',
      CGPA: pick(r.cgpa, r.CGPA, r.gpa, r.GPA) ?? 0,
      Attendance: pick(r.attendance, r.Attendance, r.attend, r.Att) ?? 0,
      Backlogs: pick(r.backlogs, r.Backlogs, r.arrears, r.Arrears, r.backlog) ?? 0,
      Academic: pick(r.academic_success, r.academic, r.academics) ?? 'Unknown',
      Placement: pick(r.placement_success, r.placement, r.hiring) ?? 'Unknown',
      Date: (() => { const dt = pick(r.createdAt, r.date, r.at); return dt ? new Date(dt).toLocaleString() : '-'; })()
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Predictions");
    XLSX.writeFile(workbook, "Prediction_Report.xlsx");
  }

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  // Derived KPIs (admin)
  const totalAcademic = (Array.isArray(academicChart) ? academicChart : []).reduce((s, a) => s + (a?.count || 0), 0);
  const topAcademic = (Array.isArray(academicChart) ? academicChart : []).reduce((best, a) => (a && (a.count || 0) > (best?.count || 0) ? a : best), null);
  const topAcademicPct = totalAcademic > 0 && topAcademic ? Math.round((topAcademic.count / totalAcademic) * 100) : 0;

  const totalPlacement = (Array.isArray(placementChart) ? placementChart : []).reduce((s, a) => s + (a?.count || 0), 0);
  const topPlacement = (Array.isArray(placementChart) ? placementChart : []).reduce((best, a) => (a && (a.count || 0) > (best?.count || 0) ? a : best), null);
  const topPlacementPct = totalPlacement > 0 && topPlacement ? Math.round((topPlacement.count / totalPlacement) * 100) : 0;

  // Build last 7 days from recent/admin data for a line chart and KPIs
  const now = new Date();
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
  const dayKeys = Array.from({ length: rangeDays }, (_, k) => { const d = new Date(now); d.setDate(now.getDate() - (rangeDays - 1 - k)); return startOfDay(d).getTime(); });
  const dayLabels = useMemo(() => dayKeys.map(ts => { const d = new Date(ts); return `${d.getMonth()+1}/${d.getDate()}`; }), [rangeDays]);
  const adminRecent = recent; // for admins this is backend data, for students local
  const counts7 = dayKeys.map(() => 0);
  (Array.isArray(adminRecent) ? adminRecent : []).forEach(r => {
    const t = startOfDay(new Date(r.createdAt || r.at || Date.now())).getTime();
    const idx = dayKeys.indexOf(t);
    if (idx >= 0) counts7[idx] += 1;
  });
  const todayCount = counts7[counts7.length - 1] || 0;
  const weekCount = counts7.reduce((a,b) => a + b, 0);

  // Student helpers: bookmarks and reminder
  let bookmarkedTips = [];
  let bookmarkedInterviewTips = [];
  let reminderSetting = '';
  try { bookmarkedTips = JSON.parse(localStorage.getItem('bookmarkedTips') || '[]'); } catch {}
  try { bookmarkedInterviewTips = JSON.parse(localStorage.getItem('bookmarkedInterviewTips') || '[]'); } catch {}
  try { reminderSetting = localStorage.getItem('reminderTime') || ''; } catch {}

  const userName = (localStorage.getItem('userName') || 'Student');

  // Build indices for quick student lookup
  const studentsIndex = useMemo(() => {
    const byId = new Map();
    const byRoll = new Map();
    const byName = new Map();
    (Array.isArray(students) ? students : []).forEach(s => {
      if (s?._id) byId.set(String(s._id), s);
      const r = String(s?.rollNumber || '').trim().toLowerCase();
      if (r) byRoll.set(r, s);
      const n = String(s?.name || '').trim().toLowerCase();
      if (n) byName.set(n, s);
    });
    return { byId, byRoll, byName };
  }, [students]);

  // Merge prediction entries with student master data for full row values
  const hydratedRecent = useMemo(() => {
    const pick = (...vals) => { for (const v of vals) if (v !== undefined && v !== null && v !== '') return v; };
    return (Array.isArray(recent) ? recent : []).map((r) => {
      // Try to find matching student by id, then roll, then name
      const id = pick(r.studentId, r.id, r._student, r._idRef, r.sid);
      const rollKey = String(pick(r.rollNumber, r.roll, r.roll_no, r.rollNo) || '').trim().toLowerCase();
      const nameKey = String(pick(r.studentName, r.student_name, r.fullName, r.name, r.student) || '').trim().toLowerCase();
      let s = null;
      if (id && studentsIndex.byId.has(String(id))) s = studentsIndex.byId.get(String(id));
      if (!s && rollKey && studentsIndex.byRoll.has(rollKey)) s = studentsIndex.byRoll.get(rollKey);
      if (!s && nameKey && studentsIndex.byName.has(nameKey)) s = studentsIndex.byName.get(nameKey);
      return { r, s };
    });
  }, [recent, studentsIndex]);

  return (
    <div className="dashboard-container">
      <div className="dashboard-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <h2 className="dashboard-title" style={{ margin: 0 }}>{isAdmin ? 'Admin Dashboard' : 'Student Dashboard'}</h2>
        {isAdmin && (
          <div className="dashboard-actions">
            <button className="btn-primary" onClick={() => navigate('/predict')}>Manage Students</button>
            <button className="btn-primary" onClick={() => window.location.href = '/study-tips'}>Edit Study Tips</button>
            <button className="btn-primary" onClick={() => window.location.href = '/drive-prep'}>Edit Interview Prep</button>
            <button className="btn-primary" onClick={() => { fetchSummary(); fetchCharts(); fetchRecent(); }}>↻ Refresh</button>
            <div className="range-select">
              <label htmlFor="range" style={{ color: 'var(--edu-text-muted)', fontSize: 12 }}>Range</label>
              <select id="range" value={rangeDays} onChange={e => setRangeDays(Number(e.target.value))}>
                <option value={7}>7d</option>
                <option value={30}>30d</option>
                <option value={90}>90d</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {isAdmin ? (
        <>
          <div className="summary-cards">
            {(loadingSummary ? Array.from({length:4}) : [1]).map((_,i)=> (
              loadingSummary ? (
                <div key={i} className="summary-card">
                  <div className="skeleton skeleton-text" style={{ width: '60%', height: 18 }} />
                  <div className="skeleton" style={{ width: '40%', height: 36, marginTop: 12 }} />
                </div>
              ) : (
                <>
                  <div className="summary-card">
                    <h3>Total Students</h3>
                    <h1>{summary.totalStudents || 0}</h1>
                  </div>
                  <div className="summary-card">
                    <h3>Total Predictions</h3>
                    <h1>{summary.totalPredictions || 0}</h1>
                  </div>
                  <div className="summary-card">
                    <h3>Predictions Today</h3>
                    <h1>{todayCount}</h1>
                  </div>
                  <div className="summary-card">
                    <h3>Last {rangeDays} Days</h3>
                    <h1>{weekCount}</h1>
                  </div>
                </>
              )
            ))}
          </div>

          <div className="charts-container">
            <div className="chart-card">
              <h3>Academic Success</h3>
              {loadingCharts ? (
                <div className="skeleton" style={{ height: 300 }} />
              ) : (
                (Array.isArray(academicChart) && academicChart.length > 0) ? (
                  <Pie
                    data={{
                      labels: academicChart.map(a => a._id),
                      datasets: [{
                        data: academicChart.map(a => a.count),
                        backgroundColor: [COLORS.success, COLORS.warning, COLORS.danger],
                        borderWidth: 0
                      }]
                    }}
                    options={{
                      plugins: {
                        legend: baseLegend,
                        tooltip: {
                          callbacks: {
                            label: (ctx) => {
                              const dataset = ctx.dataset;
                              const total = (dataset.data || []).reduce((a, b) => a + (Number(b) || 0), 0);
                              const val = Number(dataset.data?.[ctx.dataIndex] || 0);
                              const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                              const label = ctx.label || '';
                              return `${label}: ${val} (${pct}%)`;
                            }
                          }
                        }
                      },
                      responsive: true,
                      maintainAspectRatio: false
                    }}
                    height={300}
                  />
                ) : (
                  <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--edu-text-muted)' }}>No data to display</div>
                )
              )}
            </div>
            <div className="chart-card">
              <h3>Placement Success</h3>
              {loadingCharts ? (
                <div className="skeleton" style={{ height: 300 }} />
              ) : (
                (Array.isArray(placementChart) && placementChart.length > 0) ? (
                  <Bar
                    data={{
                      labels: placementChart.map(p => p._id),
                      datasets: [{
                        data: placementChart.map(p => p.count),
                        backgroundColor: COLORS.primary,
                        hoverBackgroundColor: COLORS.primaryDark,
                        borderWidth: 0,
                        borderRadius: 8,
                        borderSkipped: false,
                        maxBarThickness: 42
                      }]
                    }}
                    options={{
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          callbacks: {
                            label: (ctx) => `${ctx.dataset.label ? ctx.dataset.label + ': ' : ''}${ctx.parsed.y.toLocaleString()}`
                          }
                        }
                      },
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        x: { grid: { display: false } },
                        y: {
                          beginAtZero: true,
                          ticks: {
                            precision: 0,
                            callback: (v) => Number(v).toLocaleString()
                          },
                          grid: { color: COLORS.grid }
                        }
                      }
                    }}
                    height={300}
                  />
                ) : (
                  <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--edu-text-muted)' }}>No data to display</div>
                )
              )}
            </div>
            <div className="chart-card">
              <h3>Predictions (Last {rangeDays} Days)</h3>
              {loadingCharts ? (
                <div className="skeleton" style={{ height: 300 }} />
              ) : (
                (Array.isArray(counts7) && counts7.reduce((s, n) => s + n, 0) > 0) ? (
                  <Line
                    data={{
                      labels: dayLabels,
                      datasets: [{
                        label: 'Predictions',
                        data: counts7,
                        fill: true,
                        borderColor: COLORS.primary,
                        backgroundColor: 'rgba(59,130,246,0.15)',
                        borderWidth: 2,
                        tension: 0.35,
                        pointRadius: 2,
                        pointHoverRadius: 4,
                        pointHitRadius: 10
                      }]
                    }}
                    options={{
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          callbacks: {
                            label: (ctx) => `${ctx.dataset.label ? ctx.dataset.label + ': ' : ''}${ctx.parsed.y.toLocaleString()}`
                          }
                        }
                      },
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        x: { grid: { display: false } },
                        y: {
                          beginAtZero: true,
                          ticks: {
                            precision: 0,
                            callback: (v) => Number(v).toLocaleString()
                          },
                          grid: { color: COLORS.grid, borderDash: [4, 4] }
                        }
                      }
                    }}
                    height={300}
                  />
                ) : (
                  <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--edu-text-muted)' }}>No data to display</div>
                )
              )}
            </div>
          </div>

          <div className="recent-predictions">
            <div className="predictions-header">
              <h3>Recent Predictions</h3>
              <div className="export-buttons">
                <button className="btn-export" onClick={downloadCSV}>📄 CSV</button>
                <button className="btn-export" onClick={downloadPDF}>📑 PDF</button>
                <button className="btn-export" onClick={downloadExcel}>📊 Excel</button>
              </div>
            </div>

            <div className="table-container">
              <table className="predictions-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Roll No</th>
                    <th>Branch</th>
                    <th>Gender</th>
                    <th>CGPA</th>
                    <th>Attendance</th>
                    <th>Backlogs</th>
                    <th>Academic</th>
                    <th>Placement</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRecent && Array.from({ length: 6 }).map((_, i) => (
                    <tr key={`sk-${i}`}>
                      {Array.from({ length: 10 }).map((__, j) => (
                        <td key={`sk-${i}-${j}`}>
                          <div className="skeleton skeleton-text" style={{ width: `${70 - j * 4}%`, height: 14 }} />
                        </td>
                      ))}
                    </tr>
                  ))}
                  {!loadingRecent && recent.length === 0 && (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', color: 'var(--edu-text-muted)' }}>No recent predictions found.</td>
                    </tr>
                  )}
                  {!loadingRecent && hydratedRecent.map(({ r, s }, index) => {
                    const pick = (...vals) => { for (const v of vals) if (v !== undefined && v !== null && v !== '') return v; };
                    const name = pick(r.studentName, r.student_name, r.fullName, r.name, r.student, s?.name) ?? 'Unknown';
                    const roll = pick(r.rollNumber, r.roll, r.roll_no, r.rollNo, s?.rollNumber) ?? '-';
                    const branch = pick(r.branch, r.department, s?.branch) ?? '-';
                    const gender = pick(r.gender, s?.gender) ?? '-';
                    const lang = pick(r.primaryLanguage, r.language, r.lang, s?.primaryLanguage, s?.language, s?.lang) ?? '-';
                    const cgpaRaw = pick(r.cgpa, r.CGPA, r.gpa, r.GPA, s?.cgpa);
                    const attRaw = pick(r.attendance, r.Attendance, r.attend, r.Att, s?.attendance);
                    const blRaw = pick(r.backlogs, r.Backlogs, r.arrears, r.Arrears, r.backlog, s?.backlogs);
                    const acad = (pick(r.academic_success, r.academic, r.academics) ?? 'Unknown');
                    const place = (pick(r.placement_success, r.placement, r.hiring) ?? 'Unknown');
                    const dt = pick(r.createdAt, r.date, r.at, s?.updatedAt, s?.createdAt);
                    const fmtNum = (x) => {
                      if (x === undefined || x === null || x === '') return '0';
                      if (typeof x === 'number') return x % 1 === 0 ? x.toString() : x.toFixed(2);
                      if (typeof x === 'string') {
                        const n = Number(x);
                        if (!Number.isNaN(n)) return n % 1 === 0 ? n.toString() : n.toFixed(2);
                        return x;
                      }
                      return String(x);
                    };
                    const cgpa = fmtNum(cgpaRaw);
                    const att = fmtNum(attRaw);
                    const bl = fmtNum(blRaw);
                    const acadCls = String(acad || 'unknown').toLowerCase();
                    const placeCls = String(place || 'unknown').toLowerCase();
                    return (
                      <tr key={index}>
                        <td className="cell-name" title={String(name)}>{String(name)}</td>
                        <td className="cell-right">{roll}</td>
                        <td className="cell-right">{branch}</td>
                        <td className="cell-center">{gender}</td>
                        <td className="cell-right">{cgpa}</td>
                        <td className="cell-right">{att}</td>
                        <td className="cell-right">{bl}</td>
                        <td className="cell-center"><span className={`status ${acadCls}`}>{acad}</span></td>
                        <td className="cell-center"><span className={`status ${placeCls}`}>{place}</span></td>
                        <td className="cell-nowrap"><time dateTime={dt || ''}>{dt ? new Date(dt).toLocaleString() : '—'}</time></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="recent-predictions" style={{ padding: '1.25rem', background: 'linear-gradient(135deg, var(--primary-50), var(--secondary-50))' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0 }}>Welcome back, {userName}</h3>
                <p style={{ margin: '6px 0 0', color: 'var(--edu-text-muted)' }}>Track your progress and take your next step today.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => window.location.href='/predict'}>Make a Prediction</button>
                <button className="btn" onClick={() => window.location.href='/study-tips'}>Study Tips</button>
                <button className="btn" onClick={() => window.location.href='/drive-prep'}>Interview Prep</button>
              </div>
            </div>
          </div>

          <div className="summary-cards">
            <div className="summary-card">
              <h3>My Predictions</h3>
              <h1>{recent.length}</h1>
            </div>
            <div className="summary-card">
              <h3>Status</h3>
              <h1>Active</h1>
            </div>
          </div>

          <div className="recent-predictions">
            <div className="predictions-header">
              <h3>Recommended for You</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Study Tips</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                  {(bookmarkedTips || []).slice(0, 6).map((t, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 6, height: 6, background: 'var(--primary-600)', borderRadius: 9999 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{typeof t === 'string' ? t : (t?.title || 'Tip')}</span>
                    </li>
                  ))}
                  {(bookmarkedTips || []).length === 0 && (
                    <li style={{ color: 'var(--edu-text-muted)' }}>No bookmarks yet. Explore Study Tips to save some.</li>
                  )}
                </ul>
                <div style={{ marginTop: 8 }}>
                  <button className="btn" onClick={() => window.location.href='/study-tips'}>Open Study Tips</button>
                </div>
              </div>

              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Interview Prep</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                  {(bookmarkedInterviewTips || []).slice(0, 6).map((t, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 6, height: 6, background: 'var(--primary-600)', borderRadius: 9999 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{typeof t === 'string' ? t : (t?.question || t?.title || 'Prep Item')}</span>
                    </li>
                  ))}
                  {(bookmarkedInterviewTips || []).length === 0 && (
                    <li style={{ color: 'var(--edu-text-muted)' }}>No bookmarks yet. Explore Interview Prep to save some.</li>
                  )}
                </ul>
                <div style={{ marginTop: 8 }}>
                  <button className="btn" onClick={() => window.location.href='/drive-prep'}>Open Interview Prep</button>
                </div>
              </div>

              <div className="card" style={{ padding: '0.75rem' }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Quick Actions</div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <button className="btn btn-primary" onClick={() => window.location.href='/predict'}>Make a Prediction</button>
                  <button className="btn" onClick={() => window.location.href='/settings'}>Update Preferences</button>
                  <div style={{ fontSize: 12, color: 'var(--edu-text-muted)' }}>
                    {reminderSetting ? `Daily reminder set for ${reminderSetting}` : 'No daily reminder set'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
