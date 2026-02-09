import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchPosts, createPost, deletePost } from "../services/api";

function AdminDashboard() {
  const navigate = useNavigate();
  const name = useMemo(() => localStorage.getItem('userName') || 'Admin', []);
  
  const [posts, setPosts] = useState([]);
  const [posting, setPosting] = useState(false);
  const [postForm, setPostForm] = useState({
    title: "",
    company: "",
    location: "",
    link: "",
    description: "",
    requirements: ""
  });
  const [imageDataUrl, setImageDataUrl] = useState("");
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
  const exportPostsCSV = () => {
    try {
      const rows = [
        ["Title","Company","Location","Link","Description","Requirements","CreatedBy"],
        ...posts.map(p => [
          p.title || "",
          p.company || "",
          p.location || "",
          p.link || "",
          (p.description || "").replace(/\n/g, " "),
          Array.isArray(p.requirements) ? p.requirements.join(" | ") : "",
          p.createdBy || ""
        ])
      ];
      const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g,'""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'job-posts.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };

  

  // Load latest job posts
  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPosts();
        if (Array.isArray(list)) setPosts(list);
      } catch {}
    })();
  }, []);

  // No per-home charts; analytics live on /dashboard for admins

  const submitPost = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.toast('You need to be logged in to create a post.', 'error');
      navigate('/login');
      return;
    }

    try {
      // Get user info from token
      const userData = JSON.parse(localStorage.getItem('userData') || '{}');
      const userRole = userData.role || 'student';
      
      if (userRole !== 'admin') {
        window.toast('You do not have permission to create posts. Only administrators can create posts.', 'error');
        return;
      }
      
      const payload = {
        title: postForm.title.trim(),
        company: postForm.company.trim(),
        location: postForm.location.trim(),
        link: postForm.link.trim(),
        description: postForm.description.trim(),
        requirements: (postForm.requirements || '')
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean),
        image: imageDataUrl || ''
      };
      
      if (!payload.title || !payload.company) {
        window.toast('Title and Company are required fields', 'error');
        return;
      }
      
      setPosting(true);
      const created = await createPost(payload, token);
      
      // Reset form
      setPostForm({ 
        title: "", 
        company: "", 
        location: "", 
        link: "", 
        description: "", 
        requirements: "" 
      });
      setImageDataUrl("");
      
      // Update posts list
      setPosts(prev => [created, ...prev]);
      
      // Show success message
      window.toast('Job post created successfully!', 'success');
      
    } catch (error) {
      console.error('Error creating post:', error);
      
      if (error.message.includes('403') || error.message.includes('Forbidden')) {
        window.toast('You do not have permission to create posts. Please contact an administrator.', 'error');
      } else {
        window.toast(error.message || 'Failed to create post. Please try again.', 'error');
      }
    } finally {
      setPosting(false);
    }
  };

  const onDeletePost = async (id) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    if (!confirm('Delete this post?')) return;
    try {
      await deletePost(id, token);
      setPosts(prev => prev.filter(p => p._id !== id));
    } catch {
      window.toast('Failed to delete', 'error');
    }
  };

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      {/* Hero */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ background: 'var(--edu-gradient)', color: 'white', padding: '28px 20px' }}>
          <div style={{ width: '100%', maxWidth: 980, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0 }}>Welcome, {name}</h2>
              <p style={{ marginTop: 6, opacity: 0.9 }}>Manage students, curate tips, and review predictions.</p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('/admin/students')}>Manage Students</button>
              <button className="btn" onClick={() => navigate('/study-tips')}>Edit Study Tips</button>
              <button className="btn" onClick={() => navigate('/drive-prep')}>Edit Interview Prep</button>
              <button className="btn" onClick={() => navigate('/dashboard')}>View Analytics</button>
              <button className="btn" onClick={exportPostsCSV}>Export Posts CSV</button>
            </div>
          </div>
        </div>
      </div>

      

      {/* Post a Job (Admin) */}
      <div className="card" style={{ padding: '1rem' }}>
        <h3 style={{ margin: 0, marginBottom: 8 }}>Post a Job</h3>
        <div className="form-grid" style={{ display: 'grid', gap: '0.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <input className="form-input" placeholder="Job Title" value={postForm.title} onChange={e=>setPostForm({...postForm,title:e.target.value})} />
          <input className="form-input" placeholder="Company" value={postForm.company} onChange={e=>setPostForm({...postForm,company:e.target.value})} />
          <input className="form-input" placeholder="Location" value={postForm.location} onChange={e=>setPostForm({...postForm,location:e.target.value})} />
          <input className="form-input" placeholder="Apply Link (URL)" value={postForm.link} onChange={e=>setPostForm({...postForm,link:e.target.value})} />
          <input type="file" accept="image/*" onChange={e=>{
            const f = e.target.files?.[0];
            if (!f) { setImageDataUrl(""); return; }
            const reader = new FileReader();
            reader.onload = () => setImageDataUrl(String(reader.result||""));
            reader.readAsDataURL(f);
          }} />
          <textarea className="form-input" rows={3} placeholder="Short Description" value={postForm.description} onChange={e=>setPostForm({...postForm,description:e.target.value})} />
          <textarea className="form-input" rows={4} placeholder="Requirements (one per line)" value={postForm.requirements} onChange={e=>setPostForm({...postForm,requirements:e.target.value})} />
        </div>
        <div className="card" style={{ marginTop: 8, padding: '0.75rem', border: '1px dashed var(--gray-300)' }}>
          <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', marginBottom: 6 }}>Tips to boost conversions</div>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: 4 }}>
            <li>Include compensation (CTC), location, and eligibility in description</li>
            <li>Keep requirements concise (5–6 bullets, action verbs)</li>
            <li>Add a clear link (careers page or application form)</li>
          </ul>
        </div>
        {imageDataUrl && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--edu-text-muted)', marginBottom: 6 }}>Preview</div>
            <img src={imageDataUrl} alt="Preview" style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 8, boxShadow: 'var(--shadow-sm)' }} />
          </div>
        )}
        <div style={{ marginTop: 8 }}>
          <button className="btn btn-primary" disabled={posting} onClick={submitPost}>{posting ? 'Posting…' : 'Post Job'}</button>
        </div>
      </div>


      {/* Latest Job Posts */}
      <div className="card">
        <div className="card-header"><h3 style={{ margin: 0 }}>Latest Job Posts</h3></div>
        <div className="card-body" style={{ display: 'grid', gap: '0.75rem' }}>
          {Array.isArray(posts) && posts.length === 0 && (
            <div style={{ color: 'var(--edu-text-muted)' }}>No posts yet.</div>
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
                      <button className="btn" onClick={()=>onDeletePost(p._id)}>Delete</button>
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
export default AdminDashboard;
