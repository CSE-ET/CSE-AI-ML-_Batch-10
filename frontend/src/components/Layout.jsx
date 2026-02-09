import { useEffect } from "react";
import Sidebar from "./Sidebar";

function Layout({ children }) {
  useEffect(() => {
    const resolveTheme = (t) => {
      if (t === "system") {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return prefersDark ? "dark" : "light";
      }
      return t;
    };

    const applyTheme = (t) => {
      const resolved = resolveTheme(t);
      document.documentElement.setAttribute('data-theme', resolved);
    };

    const saved = localStorage.getItem('theme') || 'system';
    applyTheme(saved);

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

  useEffect(() => {
    const id = 'toast-container';
    let container = document.getElementById(id);
    if (!container) {
      container = document.createElement('div');
      container.id = id;
      container.style.position = 'fixed';
      container.style.bottom = '16px';
      container.style.right = '16px';
      container.style.display = 'grid';
      container.style.gap = '8px';
      container.style.zIndex = '9999';
      document.body.appendChild(container);
    }
    const colors = {
      info: 'rgba(30, 64, 175, 0.95)',
      success: 'rgba(22, 163, 74, 0.95)',
      error: 'rgba(220, 38, 38, 0.95)'
    };
    window.toast = (msg, type = 'info') => {
      try {
        const el = document.createElement('div');
        el.textContent = String(msg || '');
        el.style.background = colors[type] || colors.info;
        el.style.color = 'white';
        el.style.padding = '10px 12px';
        el.style.borderRadius = '8px';
        el.style.boxShadow = '0 6px 18px rgba(0,0,0,0.15)';
        el.style.fontSize = '14px';
        el.style.maxWidth = '360px';
        el.style.wordBreak = 'break-word';
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        el.style.transition = 'opacity 160ms ease, transform 160ms ease';
        container.appendChild(el);
        requestAnimationFrame(() => {
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
        });
        const t = setTimeout(() => {
          el.style.opacity = '0';
          el.style.transform = 'translateY(8px)';
          setTimeout(() => { el.remove(); }, 180);
        }, 2800);
        el.addEventListener('click', () => { clearTimeout(t); el.remove(); });
      } catch {}
    };
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;
