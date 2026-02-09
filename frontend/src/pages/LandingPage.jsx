import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

function LandingPage() {
  const navigate = useNavigate();
  const [showSplash, setShowSplash] = useState(true);
  const [fading, setFading] = useState(false);
  const [logoReady, setLogoReady] = useState(false);
  const imgRef = useRef(null);

  // Configure splash timings
  const SPLASH_DURATION_MS = 800;
  const FADE_OUT_MS = 500;

  // If image is already cached, trigger animation on next frame (ensures CSS animation starts)
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      requestAnimationFrame(() => {
        // force reflow so animation restarts reliably
        // eslint-disable-next-line no-unused-expressions
        img.offsetHeight;
        setLogoReady(true);
      });
    }
  }, []);

  // Quick fallback: if the image load event is delayed, start animation shortly
  useEffect(() => {
    if (logoReady) return;
    const quick = setTimeout(() => setLogoReady(true), 150);
    return () => clearTimeout(quick);
  }, [logoReady]);

  // Show splash a bit longer, then fade out
  useEffect(() => {
    if (!logoReady) return;
    const fs = setTimeout(() => {
      setFading(true);
      setTimeout(() => setShowSplash(false), FADE_OUT_MS);
    }, SPLASH_DURATION_MS);
    return () => clearTimeout(fs);
  }, [logoReady]);

  return (
    <div className="landing-root">
      {showSplash && (
        <div
          className={`splash-overlay ${fading ? 'fade-out' : ''}`}
          onClick={() => {
            if (!fading) {
              setFading(true);
              setTimeout(() => setShowSplash(false), FADE_OUT_MS);
            }
          }}
        >
          <img
            key={logoReady ? 'animate' : 'idle'}
            ref={imgRef}
            src="/logo.png"
            alt="Logo"
            className={`splash-logo ${logoReady ? 'animate' : ''}`}
            style={logoReady ? {
              animationName: 'splash-zoom',
              animationDuration: '1.4s',
              animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              animationFillMode: 'forwards'
            } : undefined}
            decoding="async"
            loading="eager"
            fetchPriority="high"
            onLoad={() => {
              // next frame to ensure class transition applies
              requestAnimationFrame(() => {
                // force reflow so animation restarts reliably
                // eslint-disable-next-line no-unused-expressions
                imgRef.current && imgRef.current.offsetHeight;
                setLogoReady(true);
              });
            }}
            onError={() => setLogoReady(true)}
            onAnimationEnd={() => {
              // Only mark ready; actual hide is controlled by SPLASH_DURATION_MS
              setLogoReady(true);
            }}
          />
        </div>
      )}

      {(!showSplash || fading) && (
        <div className={`landing-content ${fading ? 'content-enter' : ''} ${!showSplash ? 'content-visible' : ''}`}>
      <header className="landing-hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Empowering Student <span style={{color:"#57f538ff"}}>Success</span> with AI Insights
          </h1>
          <p className="hero-subtitle">
            Predict academic and placement outcomes using intelligent analytics.
            Our platform helps educators and students make data-driven decisions
            for a brighter future.
          </p>
          <div className="hero-buttons">
            <button className="btn-primary" onClick={() => navigate("/signup")}>
              Get Started
            </button>
            <button className="btn-outline" onClick={() => navigate("/signin")}>
              Sign In
            </button>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="features-section">
        <h2>Why Choose Student Success Predictor?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon" aria-hidden>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <path d="M7 14l3-3 2 2 4-4"/>
              </svg>
            </div>
            <h3>Predict Academic Success</h3>
            <p>
              Get accurate insights on students’ academic performance using
              machine learning models trained on real-world data.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon" aria-hidden>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 13V8a2 2 0 0 0-2-2h-3V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2H5a2 2 0 0 0-2 2v5"/>
                <rect x="3" y="13" width="18" height="8" rx="2"/>
              </svg>
            </div>
            <h3>Forecast Career Placement</h3>
            <p>
              Understand placement likelihood based on performance, attendance,
              and other key factors.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon" aria-hidden>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18"/>
                <rect x="7" y="12" width="3" height="6" rx="1"/>
                <rect x="12" y="9" width="3" height="9" rx="1"/>
                <rect x="17" y="6" width="3" height="12" rx="1"/>
              </svg>
            </div>
            <h3>Interactive Dashboards</h3>
            <p>
              Visualize insights through detailed Power BI–style dashboards to
              monitor and improve student performance metrics.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon" aria-hidden>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="10" rx="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <h3>Secure & Reliable</h3>
            <p>
              Built using modern MERN architecture with secure JWT
              authentication for educators and admin users.
            </p>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <h3 className="stats-title">By the numbers</h3>
        <div className="cta-stats" role="list" aria-label="Key highlights">
          <div className="stat" role="listitem">
            <div className="stat-icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12" y="9" width="3" height="9" rx="1"/><rect x="17" y="6" width="3" height="12" rx="1"/></svg>
            </div>
            <div className="stat-value">95%</div>
            <div className="stat-label">Prediction confidence bands tuned</div>
          </div>
          <div className="stat" role="listitem">
            <div className="stat-icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
            </div>
            <div className="stat-value">1k+</div>
            <div className="stat-label">Profiles supported across roles</div>
          </div>
          <div className="stat" role="listitem">
            <div className="stat-icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </div>
            <div className="stat-value">200+</div>
            <div className="stat-label">Study guides and interview tips</div>
          </div>
          <div className="stat" role="listitem">
            <div className="stat-icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/></svg>
            </div>
            <div className="stat-value">20+</div>
            <div className="stat-label">Exports and dashboard views</div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <h2><span style={{color:"var(--edu-primary)"}}>Your hard work</span> <span style={{color:"#44738eff"}}>can take you here</span></h2>
        <p>Upskill with personalized resources and guidance. Aim high and land roles at top companies.</p>
        <div className="marquee-wrap">
          <marquee
            className="company-marquee"
            behavior="scroll"
            direction="left"
            scrollamount="8"
            onMouseEnter={(e) => e.currentTarget.stop()}
            onMouseLeave={(e) => e.currentTarget.start()}
          >
            <span className="company-row" style={{ whiteSpace: 'nowrap', display: 'inline-flex' }}>
              {/* sequence A */}
              <img className="company-logo" src="https://logo.clearbit.com/google.com" alt="Google" />
              <img className="company-logo" src="https://logo.clearbit.com/microsoft.com" alt="Microsoft" />
              <img className="company-logo" src="https://logo.clearbit.com/amazon.com" alt="Amazon" />
              <img className="company-logo" src="https://logo.clearbit.com/netflix.com" alt="Netflix" />
              <img className="company-logo" src="https://logo.clearbit.com/meta.com" alt="Meta" />
              <img className="company-logo" src="https://logo.clearbit.com/apple.com" alt="Apple" />
              <img className="company-logo" src="https://logo.clearbit.com/salesforce.com" alt="Salesforce" />
              <img className="company-logo" src="https://logo.clearbit.com/deloitte.com" alt="Deloitte" />
              <img className="company-logo" src="https://logo.clearbit.com/accenture.com" alt="Accenture" />
              <img className="company-logo" src="https://logo.clearbit.com/infosys.com" alt="Infosys" />
              <img className="company-logo" src="https://logo.clearbit.com/tcs.com" alt="TCS" />
              <img className="company-logo" src="https://logo.clearbit.com/wipro.com" alt="Wipro" />
              <img className="company-logo" src="https://logo.clearbit.com/cognizant.com" alt="Cognizant" />
              <img className="company-logo" src="https://logo.clearbit.com/capgemini.com" alt="Capgemini" />
              {/* sequence B (duplicate) */}
              <img className="company-logo" src="https://logo.clearbit.com/google.com" alt="Google" />
              <img className="company-logo" src="https://logo.clearbit.com/microsoft.com" alt="Microsoft" />
              <img className="company-logo" src="https://logo.clearbit.com/amazon.com" alt="Amazon" />
              <img className="company-logo" src="https://logo.clearbit.com/netflix.com" alt="Netflix" />
              <img className="company-logo" src="https://logo.clearbit.com/meta.com" alt="Meta" />
              <img className="company-logo" src="https://logo.clearbit.com/apple.com" alt="Apple" />
              <img className="company-logo" src="https://logo.clearbit.com/salesforce.com" alt="Salesforce" />
              <img className="company-logo" src="https://logo.clearbit.com/deloitte.com" alt="Deloitte" />
              <img className="company-logo" src="https://logo.clearbit.com/accenture.com" alt="Accenture" />
              <img className="company-logo" src="https://logo.clearbit.com/infosys.com" alt="Infosys" />
              <img className="company-logo" src="https://logo.clearbit.com/tcs.com" alt="TCS" />
              <img className="company-logo" src="https://logo.clearbit.com/wipro.com" alt="Wipro" />
              <img className="company-logo" src="https://logo.clearbit.com/cognizant.com" alt="Cognizant" />
              <img className="company-logo" src="https://logo.clearbit.com/capgemini.com" alt="Capgemini" />
              {/* sequence A again */}
              <img className="company-logo" src="https://logo.clearbit.com/google.com" alt="Google" />
              <img className="company-logo" src="https://logo.clearbit.com/microsoft.com" alt="Microsoft" />
              <img className="company-logo" src="https://logo.clearbit.com/amazon.com" alt="Amazon" />
              <img className="company-logo" src="https://logo.clearbit.com/netflix.com" alt="Netflix" />
              <img className="company-logo" src="https://logo.clearbit.com/meta.com" alt="Meta" />
              <img className="company-logo" src="https://logo.clearbit.com/apple.com" alt="Apple" />
              <img className="company-logo" src="https://logo.clearbit.com/salesforce.com" alt="Salesforce" />
              <img className="company-logo" src="https://logo.clearbit.com/deloitte.com" alt="Deloitte" />
              <img className="company-logo" src="https://logo.clearbit.com/accenture.com" alt="Accenture" />
              <img className="company-logo" src="https://logo.clearbit.com/infosys.com" alt="Infosys" />
              <img className="company-logo" src="https://logo.clearbit.com/tcs.com" alt="TCS" />
              <img className="company-logo" src="https://logo.clearbit.com/wipro.com" alt="Wipro" />
              <img className="company-logo" src="https://logo.clearbit.com/cognizant.com" alt="Cognizant" />
              <img className="company-logo" src="https://logo.clearbit.com/capgemini.com" alt="Capgemini" />
              {/* sequence B again */}
              <img className="company-logo" src="https://logo.clearbit.com/google.com" alt="Google" />
              <img className="company-logo" src="https://logo.clearbit.com/microsoft.com" alt="Microsoft" />
              <img className="company-logo" src="https://logo.clearbit.com/amazon.com" alt="Amazon" />
              <img className="company-logo" src="https://logo.clearbit.com/netflix.com" alt="Netflix" />
              <img className="company-logo" src="https://logo.clearbit.com/meta.com" alt="Meta" />
              <img className="company-logo" src="https://logo.clearbit.com/apple.com" alt="Apple" />
              <img className="company-logo" src="https://logo.clearbit.com/salesforce.com" alt="Salesforce" />
              <img className="company-logo" src="https://logo.clearbit.com/deloitte.com" alt="Deloitte" />
              <img className="company-logo" src="https://logo.clearbit.com/accenture.com" alt="Accenture" />
              <img className="company-logo" src="https://logo.clearbit.com/infosys.com" alt="Infosys" />
              <img className="company-logo" src="https://logo.clearbit.com/tcs.com" alt="TCS" />
              <img className="company-logo" src="https://logo.clearbit.com/wipro.com" alt="Wipro" />
              <img className="company-logo" src="https://logo.clearbit.com/cognizant.com" alt="Cognizant" />
              <img className="company-logo" src="https://logo.clearbit.com/capgemini.com" alt="Capgemini" />
            </span>
          </marquee>
        </div>
        <div className="cta-note">These are examples. With focus and the right prep, opportunities open up.</div>
      </section>

      

      <section className="how-section">
        <h2>How it works</h2>
        <div className="grid-3">
          <div className="info-card">
            <h3>Input student details</h3>
            <p>Provide academics, attendance, and preferences to start a prediction.</p>
          </div>
          <div className="info-card">
            <h3>AI analyzes patterns</h3>
            <p>Our models evaluate risk and success factors across multiple dimensions.</p>
          </div>
          <div className="info-card">
            <h3>Get guidance</h3>
            <p>Receive actionable tips and next steps for studies, interviews, and placements.</p>
          </div>
        </div>
      </section>

      <section className="use-section">
        <h2>Who is it for?</h2>
        <div className="grid-3">
          <div className="info-card">
            <h3>Students</h3>
            <p>Track readiness, improve study plans, and prepare for interviews with targeted tips.</p>
          </div>
          <div className="info-card">
            <h3>Educators</h3>
            <p>Identify at‑risk students early and support them with data‑driven interventions.</p>
          </div>
          <div className="info-card">
            <h3>Admins</h3>
            <p>Monitor placement outcomes, create posts, and export insights for reporting.</p>
          </div>
        </div>
      </section>

      <section className="social-proof">
        <h2>What users say</h2>
        <div className="quotes">
          <blockquote>
            “The interview guidance helped me structure answers and crack my first tech interview.”
          </blockquote>
          <blockquote>
            “As a mentor, I can finally see where students struggle and act before exams.”
          </blockquote>
          <blockquote>
            “The dashboard exports saved hours preparing placement reports.”
          </blockquote>
        </div>
      </section>

      <section className="faq-section">
        <h2>Frequently asked questions</h2>
        <div className="faq-list">
          <details>
            <summary>Is my data secure?</summary>
            <p>Yes. Authentication uses JWT and all operations follow secure best practices.</p>
          </details>
          <details>
            <summary>Do I need to be an admin to use predictions?</summary>
            <p>No. Students can use predictions and guidance; admins get extra controls and exports.</p>
          </details>
          <details>
            <summary>Will this replace teachers?</summary>
            <p>No. It supports educators with insights; the final decisions remain with mentors.</p>
          </details>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© {new Date().getFullYear()} Student Success Predictor · AI-driven analytics for academic and placement insights.</p>
      </footer>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
