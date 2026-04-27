import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API_BASE_URL from '../config';
import './Auth.css';

function SignUp({ onLogin }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target || {};
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match");
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    const userData = {
      email: formData.email,
      role: formData.role,
      name: formData.name,
      password: formData.password
    };

    fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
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
      if (onLogin) onLogin(data);
      navigate(data.role === 'admin' ? '/admin' : '/student');
    })
    .catch(err => {
      setError(err.message || 'Registration failed.');
    });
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
          Start Your Journey<br />to Success
        </h1>
        <p className="auth-brand-sub">
          Join over 25,000 students who have discovered and secured
          funding for their education through ScholarTrack.
        </p>

        <div className="auth-brand-features animate-fade-in delay-200">
          <div className="auth-feature-item">
            <div className="auth-feature-icon">🏆</div>
            <span>10,000+ scholarships available</span>
          </div>
          <div className="auth-feature-item">
            <div className="auth-feature-icon">💰</div>
            <span>$50M+ in funding awarded</span>
          </div>
          <div className="auth-feature-item">
            <div className="auth-feature-icon">⭐</div>
            <span>95% student success rate</span>
          </div>
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="auth-form-panel">
        <div className="auth-form-wrapper animate-slide-right">
          <div className="auth-form-header">
            <h2>Create your account</h2>
            <p>It's free and only takes a minute</p>
          </div>

          {error && (
            <div className="error-message">
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="signup-name">Full Name</label>
              <div className="input-wrapper">
                <span className="input-icon">👤</span>
                <input
                  id="signup-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="signup-email">Email address</label>
              <div className="input-wrapper">
                <span className="input-icon">✉</span>
                <input
                  id="signup-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="signup-password">Password</label>
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password"
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="signup-confirm">Confirm Password</label>
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  id="signup-confirm"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat your password"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>I am registering as</label>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-btn ${formData.role === 'student' ? 'active' : ''}`}
                  onClick={() => setFormData({...formData, role: 'student'})}
                >
                  🎓 Student
                </button>
                <button
                  type="button"
                  className={`role-btn ${formData.role === 'admin' ? 'active' : ''}`}
                  onClick={() => setFormData({...formData, role: 'admin'})}
                >
                  🛡️ Admin
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" id="signup-submit">
              Create Account
            </button>
          </form>

          <p className="auth-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default SignUp;