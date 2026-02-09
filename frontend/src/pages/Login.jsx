import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [role, setRole] = useState("student");
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      console.log("Attempting login with:", { email, password: "***" });
      
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role })
      });

      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", data);

      if (response.ok && data.token) {
        // Store token
        localStorage.setItem("token", data.token);
        
        // Decode token to get user info
        try {
          const tokenData = JSON.parse(atob(data.token.split('.')[1]));
          const userData = {
            id: tokenData.id,
            email: tokenData.email,
            role: (tokenData.role || 'student').toLowerCase(),
            name: tokenData.name || name || ''
          };
          
          // Store all user data in localStorage
          localStorage.setItem('userData', JSON.stringify(userData));
          
          // For backward compatibility, also store role separately
          localStorage.setItem("role", userData.role);
          if (userData.name) localStorage.setItem("userName", userData.name);
          if (userData.email) localStorage.setItem("userEmail", userData.email);
          
          console.log("Login successful, user data:", userData);
          
          // Redirect based on role
          window.location.href = userData.role === "admin" ? "/admin" : "/student";
        } catch (e) {
          console.error('Error parsing token:', e);
          // Fallback to old behavior if token parsing fails
          const resolvedRole = (data.role || data.user?.role || role || "student").toLowerCase();
          localStorage.setItem("role", resolvedRole);
          window.location.href = resolvedRole === "admin" ? "/admin" : "/student";
        }
      } else {
        setMessage(data.message || data.error || "Login failed");
      }
    } catch (error) {
      console.error("Login error:", error);
      setMessage("Network error. Please check if backend is running.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      console.log("Attempting registration with:", { name, email, password: "***" });
      
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });

      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", data);

      if (response.ok) {
        setMessage(data.message);
        if (data.message.includes("Successfully")) {
          setIsLogin(true);
        }
      } else {
        setMessage(data.message || data.error || "Registration failed");
      }
    } catch (error) {
      console.error("Registration error:", error);
      setMessage("Network error. Please check if backend is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h2>{isLogin ? "Sign In" : "Sign Up"}</h2>
        </div>

        {message && (
          <div className={`message-box ${message.includes("Successfully") ? "success" : "error"}`}>
            {message}
          </div>
        )}

        <form className="login-form" onSubmit={isLogin ? handleLogin : handleRegister}>
          {!isLogin && (
            <input
              className="form-input"
              placeholder="Full Name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          )}

          <input
            className="form-input"
            placeholder="Email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            className="form-input"
            placeholder="Password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          <select
            className="form-select"
            value={role}
            onChange={e => setRole(e.target.value)}
            required
          >
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>

          <button 
            className={`submit-button ${loading ? "loading-pulse" : ""}`}
            type="submit" 
            disabled={loading}
          >
            {loading ? "Processing..." : (isLogin ? "Login" : "Register")}
          </button>
        </form>

        <div className="toggle-section">
          <button
            className="toggle-button"
            onClick={() => {
              setMessage("");
              setName("");
              setEmail("");
              setPassword("");
              if (isLogin) {
                navigate("/signup");
              } else {
                navigate("/login");
              }
            }}
          >
            {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
