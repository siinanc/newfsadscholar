import React, { useState } from 'react';
import { ToastContainer, useToast } from '../components/Toast';
import API_BASE_URL from '../config';
import './StudentDashboard.css';

// removed static AVAILABLE_SCHOLARSHIPS

function daysUntil(dateStr) {
  if (!dateStr) return 0;
  const parsedDate = Array.isArray(dateStr) 
    ? new Date(dateStr[0], dateStr[1] - 1, dateStr[2]) 
    : new Date(dateStr);
  const diff = parsedDate - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function deadlinePercent(dateStr) {
  const total = 90; // assume 90-day window for visual
  const remaining = daysUntil(dateStr);
  return Math.min(100, Math.round((remaining / total) * 100));
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function StudentDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('browse');
  const [availableScholarships, setAvailableScholarships] = useState([]);
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [formData, setFormData] = useState({
    cgpa: '', caste: '', schoolName: '', address: '', bankAccountNumber: '', idProofBase64: ''
  });
  const [currentUser, setCurrentUser] = useState(user);
  const [formLoading, setFormLoading] = useState(false);
  const { toasts, addToast, dismissToast } = useToast();

  React.useEffect(() => {
    // Current user local state update
    setCurrentUser(user);

    fetch(`${API_BASE_URL}/api/scholarships`)
      .then(res => res.json())
      .then(data => setAvailableScholarships(data))
      .catch(err => console.error('Error fetching scholarships:', err));

    const email = user?.email || '';
    if (email) {
      fetch(`${API_BASE_URL}/api/applications/student?email=${encodeURIComponent(email)}`)
        .then(res => res.json())
        .then(data => setApplications(Array.isArray(data) ? data : []))
        .catch(err => setApplications([]));
    }
  }, [user, addToast]);

  React.useEffect(() => {
    if (currentUser) {
      setFormData({
        cgpa: currentUser.cgpa || '',
        caste: currentUser.caste || '',
        schoolName: currentUser.schoolName || '',
        address: currentUser.address || '',
        bankAccountNumber: currentUser.bankAccountNumber || '',
        idProofBase64: currentUser.idProofBase64 || ''
      });
    }
  }, [currentUser]);

  const openApplyForm = (s) => {
    if ((applications || []).some(a => a.scholarship === s.title)) return;
    
    // Check if profile is complete
    if (!currentUser.cgpa || !currentUser.schoolName || !currentUser.bankAccountNumber) {
       addToast("Please complete your profile details first to apply!", "warning");
       setActiveTab('profile');
       return;
    }

    setFormLoading(true);
    const newApp = {
      scholarship: s.title,
      amount: s.amount,
      studentName: currentUser.name,
      email: currentUser.email,
      submittedDate: new Date().toISOString().split('T')[0],
      status: 'pending',
      // Attach profile info to this specific application record too
      cgpa: currentUser.cgpa,
      schoolName: currentUser.schoolName,
      address: currentUser.address,
      caste: currentUser.caste,
      bankAccountNumber: currentUser.bankAccountNumber,
      idProofBase64: currentUser.idProofBase64
    };

    fetch(`${API_BASE_URL}/api/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApp)
    })
    .then(async (res) => {
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    })
    .then(saved => {
      setApplications(prev => [...prev, saved]);
      addToast(`Applied for "${s.title}" successfully! 🎉`, 'success');
    })
    .catch(err => addToast('Failed to submit: ' + err.message, 'error'))
    .finally(() => setFormLoading(false));
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    setFormLoading(true);

    fetch(`${API_BASE_URL}/api/auth/profile/${currentUser.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    })
    .then(res => res.json())
    .then(updated => {
      setCurrentUser(updated);
      addToast("Profile updated successfully! Now you can apply for scholarships.", "success");
    })
    .catch(err => addToast("Failed to update profile", "error"))
    .finally(() => setFormLoading(false));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(p => ({ ...p, idProofBase64: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const stats = {
    total: (applications || []).length,
    approved: (applications || []).filter(a => a && a.status === 'approved').length,
    pending: (applications || []).filter(a => a && a.status === 'pending').length,
    awarded: (applications || []).filter(a => a && a.status === 'approved').reduce((s, a) => s + (a.amount || 0), 0),
  };

  const categories = ['All', ...new Set(availableScholarships.map(s => s.category))];

  const filteredScholarships = availableScholarships.filter(s => {
    const matchCat = category === 'All' || s.category === category;
    const matchSearch = s.title.toLowerCase().includes(search.toLowerCase()) ||
                        (s.description && s.description.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchSearch;
  });

  const tabs = [
    { id: 'browse',       label: 'Browse',           icon: '🔍' },
    { id: 'applications', label: 'My Applications',  icon: '📋', badge: stats.pending || null },
    { id: 'profile',      label: 'Profile',           icon: '👤' },
  ];

  return (
    <div className="dashboard-shell">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="sidebar-logo-icon">🎓</span>
            <span className="sidebar-logo-text">ScholarTrack</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Student Portal</span>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`sidebar-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="sidebar-item-icon">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="sidebar-item-badge">{tab.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{getInitials(user?.name)}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name || 'Student'}</div>
              <div className="sidebar-user-role">Student</div>
            </div>
          </div>
          <button className="sidebar-logout" onClick={onLogout}>
            <span>🚪</span>
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <h1>
              {activeTab === 'browse' && 'Browse Scholarships'}
              {activeTab === 'applications' && 'My Applications'}
              {activeTab === 'profile' && 'My Profile'}
            </h1>
            <p>Welcome back, {user?.name} 👋</p>
          </div>
        </header>

        <main className="page-content">
          {/* KPI Cards */}
          <div className="stats-row">
            <div className="kpi-card kpi-blue animate-fade-in-up delay-100">
              <div className="kpi-icon-wrap">📋</div>
              <div className="kpi-body">
                <div className="kpi-label">Total Applications</div>
                <div className="kpi-value">{stats.total}</div>
              </div>
            </div>
            <div className="kpi-card kpi-green animate-fade-in-up delay-200">
              <div className="kpi-icon-wrap">✅</div>
              <div className="kpi-body">
                <div className="kpi-label">Approved</div>
                <div className="kpi-value">{stats.approved}</div>
              </div>
            </div>
            <div className="kpi-card kpi-amber animate-fade-in-up delay-300">
              <div className="kpi-icon-wrap">⏳</div>
              <div className="kpi-body">
                <div className="kpi-label">Pending Review</div>
                <div className="kpi-value">{stats.pending}</div>
              </div>
            </div>
            <div className="kpi-card kpi-purple animate-fade-in-up delay-400">
              <div className="kpi-icon-wrap">💰</div>
              <div className="kpi-body">
                <div className="kpi-label">Total Awarded</div>
                <div className="kpi-value">${stats.awarded.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* ── Browse Tab ── */}
          {activeTab === 'browse' && (
            <div className="panel animate-fade-in-up delay-500">
              <div className="panel-header">
                <h2>Available Scholarships</h2>
              </div>
              <div className="panel-body">
                <div className="search-row">
                  <div className="search-input-wrap">
                    <span className="search-icon">🔍</span>
                    <input
                      type="text"
                      placeholder="Search scholarships..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <select
                    className="filter-select"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                  >
                    {categories.map(c => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="scholarships-grid">
                  {filteredScholarships.map((s, idx) => {
                    const applied = (applications || []).some(a => a.scholarship === s.title);
                    const days = daysUntil(s.deadline);
                    const pct = deadlinePercent(s.deadline);
                    return (
                      <div key={s.id} className="scholarship-card animate-fade-in-up" style={{ animationDelay: `${500 + idx * 100}ms` }}>
                        <div className="scholarship-card-title">{s.title}</div>
                        <div className="scholarship-card-desc">{s.description}</div>
                        <div className="scholarship-card-meta">
                          <span className="badge badge-amount">💰 ${s.amount.toLocaleString()}</span>
                          <span className="badge badge-deadline">📅 {days}d left</span>
                          <span className="badge badge-category">{s.category}</span>
                        </div>
                        <div className="deadline-bar" title={`${days} days until deadline`}>
                          <div className="deadline-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <button
                          className={`apply-btn ${applied ? 'applied' : ''}`}
                          onClick={() => openApplyForm(s)}
                          disabled={applied || formLoading}
                        >
                          {applied ? '✓ Applied' : (formLoading ? 'Applying...' : 'Apply Now →')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── Applications Tab ── */}
          {activeTab === 'applications' && (
            <div className="panel animate-fade-in-up delay-500">
              <div className="panel-header">
                <h2>My Applications</h2>
                <span className="badge badge-category">{applications.length} total</span>
              </div>
              <div className="panel-body">
                <div className="applications-list">
                  {(applications || []).map((app, idx) => (
                    <div key={app.id} className="application-card animate-fade-in-up" style={{ animationDelay: `${500 + idx * 100}ms` }}>
                      <div className="app-left">
                        <h4>{app.scholarship}</h4>
                        <p>Submitted: {app.submittedDate}</p>
                        <p className="app-amount">
                          Award: ${app.amount.toLocaleString()}
                        </p>
                      </div>
                      <span className={`status-badge ${app.status.replace(/\s+/g, '-')}`}>
                        {app.status === 'approved' && '✅ '}
                        {app.status === 'pending' && '⏳ '}
                        {app.status === 'rejected' && '❌ '}
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Profile Tab ── */}
          {activeTab === 'profile' && (
            <div className="panel animate-fade-in-up delay-500">
              <div className="panel-header">
                <h2>Complete Your Profile</h2>
                <p style={{margin:0, color:'var(--gray-400)', fontSize:'var(--text-xs)'}}>Fill these out once to apply for any scholarship instantly.</p>
              </div>
              <div className="panel-body">
                <form className="form-grid" onSubmit={handleProfileSubmit}>
                  <div className="form-field">
                    <label>Full Name</label>
                    <input type="text" value={currentUser.name} disabled />
                  </div>
                  <div className="form-field">
                    <label>Caste</label>
                    <input type="text" required value={formData.caste} onChange={e => setFormData({...formData, caste: e.target.value})} placeholder="e.g. General, OBC, etc." />
                  </div>
                  <div className="form-field form-full">
                    <label>School/College Name</label>
                    <input type="text" required value={formData.schoolName} onChange={e => setFormData({...formData, schoolName: e.target.value})} />
                  </div>
                  <div className="form-field form-full">
                    <label>Full Address</label>
                    <textarea required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                  </div>
                  <div className="form-field">
                    <label>Current CGPA</label>
                    <input type="number" step="0.01" required value={formData.cgpa} onChange={e => setFormData({...formData, cgpa: e.target.value})} />
                  </div>
                  <div className="form-field">
                    <label>Bank Account Number</label>
                    <input type="text" required value={formData.bankAccountNumber} onChange={e => setFormData({...formData, bankAccountNumber: e.target.value})} />
                  </div>
                  <div className="form-field form-full">
                    <label>Identity Proof (ID Card / Aadhaar)</label>
                    <input type="file" accept="image/*" onChange={handleFileChange} />
                    {formData.idProofBase64 && (
                      <div style={{marginTop:'1rem'}}>
                         <p style={{fontSize:'var(--text-xs)', color:'var(--gray-400)'}}>Preview:</p>
                         <img src={formData.idProofBase64} alt="ID Preview" style={{width:'150px', borderRadius:'8px', border:'1px solid #ddd'}} />
                      </div>
                    )}
                  </div>
                  <div className="form-actions" style={{gridColumn:'span 2', marginTop:'1rem'}}>
                    <button type="submit" className="btn-primary" disabled={formLoading}>
                      {formLoading ? 'Saving...' : 'Save Profile Details'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default StudentDashboard;