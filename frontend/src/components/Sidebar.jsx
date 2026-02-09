import { NavLink } from "react-router-dom";
import "./Sidebar.css";
import { Home, LayoutDashboard, LineChart, History as HistoryIcon, BookOpen, Briefcase, User as UserIcon, Settings as SettingsIcon, LogOut } from "lucide-react";

function Icon({ name, size = 18, strokeWidth = 2 }) {
  const map = {
    home: Home,
    dashboard: LayoutDashboard,
    predict: LineChart,
    history: HistoryIcon,
    study: BookOpen,
    prep: Briefcase,
    profile: UserIcon,
    settings: SettingsIcon,
    logout: LogOut,
  };
  const Cmp = map[name];
  if (!Cmp) return null;
  return <Cmp size={size} strokeWidth={strokeWidth} />;
}

function Sidebar() {
  const role = (localStorage.getItem("role") || "student").toLowerCase();
  const isAdmin = role === "admin";
  const homePath = isAdmin ? "/admin" : "/student";
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__logo">
          <img src="/logo.png" alt="eduKate logo" style={{ width: 28, height: 28, objectFit: 'contain', display: 'block' }} />
        </div>
        <div className="sidebar__title">preDict AI</div>
      </div>

      <nav className="sidebar__nav">
        <NavLink to={homePath} className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="home" /></span>
          <span>Home</span>
        </NavLink>
        {isAdmin && (
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
            <span className="sidebar__icon"><Icon name="dashboard" /></span>
            <span>Dashboard</span>
          </NavLink>
        )}
        <NavLink to="/predict" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="predict" /></span>
          <span>Predict</span>
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="history" /></span>
          <span>History</span>
        </NavLink>
        <NavLink to="/study-tips" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="study" /></span>
          <span>Study Tips</span>
        </NavLink>
        <NavLink to="/drive-prep" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="prep" /></span>
          <span>Interview Prep</span>
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="profile" /></span>
          <span>Profile</span>
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}>
          <span className="sidebar__icon"><Icon name="settings" /></span>
          <span>Settings</span>
        </NavLink>
      </nav>

      <div className="sidebar__footer">
        <a
          href="/"
          className="sidebar__link sidebar__logout"
          onClick={(e) => {
            e.preventDefault();
            try {
              localStorage.removeItem("token");
              localStorage.removeItem("role");
            } catch {}
            window.location.href = "/";
          }}
        >
          <span className="sidebar__icon"><Icon name="logout" /></span>
          <span>Logout</span>
        </a>
      </div>
    </aside>
  );
}

export default Sidebar;
