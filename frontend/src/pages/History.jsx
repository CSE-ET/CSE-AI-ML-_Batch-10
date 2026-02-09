import { useEffect, useState } from "react";

function History() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem('userPredictions') || '[]');
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setItems([]);
    }
  }, []);

  return (
    <div className="container animate-fade-in" style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="card-header">
          <h2>Prediction History</h2>
          <p style={{ color: 'var(--edu-text-muted)' }}>
            Your most recent prediction runs, stored on this device.
          </p>
        </div>
        <div className="card-body">
          {items.length === 0 ? (
            <p style={{ color: 'var(--edu-text-muted)' }}>No predictions recorded yet. Go to Students and run a prediction.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.5rem' }}>
              {items.map((p, idx) => (
                <li key={idx} className="card" style={{ padding: '0.75rem', display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '0.5rem', alignItems: 'center' }}>
                  <div style={{ fontWeight: 600 }}>{p.studentName || 'Student'}</div>
                  <div style={{ opacity: 0.8 }}>A: {p.academic}</div>
                  <div style={{ opacity: 0.8 }}>P: {p.placement}</div>
                  <div style={{ opacity: 0.7 }}>{new Date(p.at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default History;
