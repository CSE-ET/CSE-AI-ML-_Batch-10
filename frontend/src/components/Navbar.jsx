import { useNavigate } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const role = (localStorage.getItem("role") || "student").toLowerCase();
  const isAdmin = role === "admin";
  const homePath = token ? (isAdmin ? "/admin" : "/student") : "/";

  return (
    <nav className="navbar">
      <div className="nav-left" onClick={() => navigate("/")}>
        <h1 className="logo">🎓 Student Success Predictor</h1>
      </div>

      <div className="nav-right">
        <button className="nav-btn" onClick={() => navigate(homePath)}>Home</button>
        {token && isAdmin && <button className="nav-btn" onClick={() => navigate("/admin/students")}>Manage Students</button>}
        {token && !isAdmin && <button className="nav-btn" onClick={() => navigate("/profile")}>Profile</button>}
        {!token && <button className="nav-btn" onClick={() => navigate("/signin")}>Sign In</button>}
        {token && (
          <button
            className="nav-btn logout"
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("role");
              navigate("/signin");
            }}
          >
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
