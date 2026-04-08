import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Auth.css';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    const loginData = {
      email,
      password
    };

    fetch('http://localhost:8080/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginData)
    })
    .then(async (res) => {
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      return res.json();
    })
    .then(data => {
      localStorage.setItem('user', JSON.stringify(data));
      onLogin(data);
      navigate(data.role === 'admin' ? '/admin' : '/student');
    })
    .catch(err => {
      setError(err.message || 'Login failed.');
    });
  };

  const handleDemoLogin = (demoRole) => {
    const userData = {
      email: 'demo@example.com',
      role: demoRole,
      name: demoRole === 'admin' ? 'Admin User' : 'Student User',
    };
    onLogin(userData);
    navigate(demoRole === 'admin' ? '/admin' : '/student');
  };

  return (
    <div className="auth-page">
      {/* ── Left Brand Panel ── */}
      <div className="auth-brand-panel">
        <div className="auth-brand-logo">
          <span className="auth-brand-logo-icon">🎓</span>
          <span className="auth-brand-logo-text">ScholarTrack</span>
        </div>

        <h1 className="auth-brand-headline">
          Your Gateway to<br />Educational Funding
        </h1>
        <p className="auth-brand-sub">
          Access thousands of scholarships, track your applications,
          and never miss a deadline — all in one place.
        </p>

        <div className="auth-brand-features animate-fade-in delay-200">
          <div className="auth-feature-item">
            <div className="auth-feature-icon">🔍</div>
            <span>Smart scholarship matching</span>
          </div>
          <div className="auth-feature-item">
            <div className="auth-feature-icon">📅</div>
            <span>Deadline reminders & tracking</span>
          </div>
          <div className="auth-feature-item">
            <div className="auth-feature-icon">✅</div>
            <span>Real-time application status</span>
          </div>
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="auth-form-panel">
        <div className="auth-form-wrapper animate-slide-right">
          <div className="auth-form-header">
            <h2>Welcome back</h2>
            <p>Sign in to your ScholarTrack account</p>
          </div>

          {error && (
            <div className="error-message" style={{ color: 'var(--color-danger)', background: 'var(--color-danger-bg)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email">Email address</label>
              <div className="input-wrapper">
                <span className="input-icon">✉</span>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {/* Role selector removed */}

            <button type="submit" className="auth-submit-btn" id="login-submit">
              Sign In
            </button>
          </form>

          <div className="demo-section">
            <p className="demo-label">Quick Demo Access</p>
            <div className="demo-buttons">
              <button
                id="demo-student"
                className="demo-btn student-demo"
                onClick={() => handleDemoLogin('student')}
              >
                🎓 Student Demo
              </button>
              <button
                id="demo-admin"
                className="demo-btn admin-demo"
                onClick={() => handleDemoLogin('admin')}
              >
                ⚙️ Admin Demo
              </button>
            </div>
          </div>

          <p className="auth-link">
            Don't have an account? <Link to="/signup">Create one free</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;