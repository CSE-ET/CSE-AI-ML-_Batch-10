import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Layout from "./components/Layout";
import StudyTips from "./pages/StudyTips";
import DrivePrep from "./pages/DrivePrep";
import LandingPage from "./pages/LandingPage";
import Signup from "./pages/Signup";
import AdminDashboard from "./pages/AdminDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import History from "./pages/History";
import Predict from "./pages/Predict";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Apply saved theme and appearance globally
  useEffect(() => {
    const resolveTheme = (t) => {
      if (t === 'system') {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return prefersDark ? 'dark' : 'light';
      }
      return t || 'light';
    };
    try {
      const savedTheme = localStorage.getItem('theme') || 'system';
      document.documentElement.setAttribute('data-theme', resolveTheme(savedTheme));

      const accent = localStorage.getItem('accentColor') || '#3b82f6';
      document.documentElement.style.setProperty('--accent', accent);

      const fs = Math.max(40, Math.min(150, Number(localStorage.getItem('fontScale') || 100)));
      document.documentElement.style.setProperty('--font-scale', `${fs}%`);

      const highContrast = (localStorage.getItem('highContrast') === 'true');
      if (highContrast) document.documentElement.setAttribute('data-contrast', 'high');
      else document.documentElement.removeAttribute('data-contrast');

      // Live update when using system theme
      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const handler = () => {
          const current = localStorage.getItem('theme') || 'system';
          if (current === 'system') {
            document.documentElement.setAttribute('data-theme', resolveTheme('system'));
          }
        };
        mq.addEventListener?.('change', handler);
        return () => mq.removeEventListener?.('change', handler);
      }
    } catch {}
  }, []);

  useEffect(() => {
    // Check if user is actually logged in by verifying token
    try {
      const token = localStorage.getItem("token");
      if (token) {
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
    } catch (e) {
      setIsLoggedIn(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Function to handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsLoggedIn(false);
    window.location.href = "/signin";
  };

  // Helper function to check if user has token
  const hasToken = () => {
    return localStorage.getItem("token") !== null;
  };
  const getRole = () => (localStorage.getItem('role') || 'student').toLowerCase();

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '18px'
      }}>
        🔄 Loading...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes (no sidebar) */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/signin" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected app shell with sidebar */}
        <Route
          path="/admin"
          element={hasToken() ? (
            getRole() === 'admin' ? (
              <Layout><AdminDashboard /></Layout>
            ) : (
              <Navigate to="/student" replace />
            )
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/admin/students"
          element={hasToken() ? (
            getRole() === 'admin' ? (
              <Layout><Predict /></Layout>
            ) : (
              <Navigate to="/student" replace />
            )
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/student"
          element={hasToken() ? (
            getRole() !== 'admin' ? (
              <Layout><StudentDashboard /></Layout>
            ) : (
              <Navigate to="/admin" replace />
            )
          ) : (
            <Navigate to="/signin" />
          )}
        />
        
        <Route
          path="/dashboard"
          element={hasToken() ? (
            <Layout><Dashboard /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/study-tips"
          element={hasToken() ? (
            <Layout><StudyTips /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/drive-prep"
          element={hasToken() ? (
            <Layout><DrivePrep /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/predict"
          element={hasToken() ? (
            <Layout><Predict /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/history"
          element={hasToken() ? (
            <Layout><History /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/profile"
          element={hasToken() ? (
            <Layout><Profile /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
        <Route
          path="/settings"
          element={hasToken() ? (
            <Layout><Settings /></Layout>
          ) : (
            <Navigate to="/signin" />
          )}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
