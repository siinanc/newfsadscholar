import React, { useState } from 'react';
import { ToastContainer, useToast } from '../components/Toast';
import API_BASE_URL from '../config';
import './StudentDashboard.css';   // shared dashboard styles

// removed static INITIAL_SCHOLARSHIPS

// removed static INITIAL_APPLICATIONS

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function AdminDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('scholarships');
  const [scholarships, setScholarships] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [newScholarship, setNewScholarship] = useState({
    title: '', description: '', amount: '', deadline: '', category: '', status: 'open',
  });
  const [editingId, setEditingId] = useState(null);
  const { toasts, addToast, dismissToast } = useToast();

  React.useEffect(() => {
    fetch(`${API_BASE_URL}/api/scholarships`)
      .then(res => res.json())
      .then(data => setScholarships(data))
      .catch(err => {
        console.error(err);
        addToast('Error loading scholarships from DB', 'error');
      });

    fetch(`${API_BASE_URL}/api/applications`)
      .then(res => res.json())
      .then(data => setApplications(Array.isArray(data) ? data : []))
      .catch(err => {
         console.error(err);
         setApplications([]);
      });
  }, [addToast]);

  const handleStatusChange = (appId, newStatus) => {
    fetch(`${API_BASE_URL}/api/applications/${appId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    })
    .then(res => res.json())
    .then(updatedApp => {
      setApplications(prev =>
        prev.map(app => app.id === appId ? updatedApp : app)
      );
      const labels = { approved: '✅ Application approved', rejected: '❌ Application rejected', 'under review': '🔍 Moved to Under Review' };
      addToast(labels[newStatus] || 'Status updated', newStatus === 'approved' ? 'success' : newStatus === 'rejected' ? 'error' : 'info');
    })
    .catch(err => addToast('Failed to update status', 'error'));
  };

  const handleAddScholarship = (e) => {
    e.preventDefault();
    const s = { ...newScholarship, amount: parseInt(newScholarship.amount) };
    
    const url = editingId 
      ? `${API_BASE_URL}/api/scholarships/${editingId}`
      : `${API_BASE_URL}/api/scholarships`;
    
    const method = editingId ? 'PUT' : 'POST';

    fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s)
    })
    .then(res => res.json())
    .then(saved => {
      if (editingId) {
        setScholarships(prev => prev.map(x => x.id === editingId ? saved : x));
        addToast(`"${saved.title}" updated successfully!`, 'success');
      } else {
        setScholarships(prev => [...prev, saved]);
        addToast(`"${saved.title}" added to database!`, 'success');
      }
      setNewScholarship({ title: '', description: '', amount: '', deadline: '', category: '', status: 'open' });
      setShowAddForm(false);
      setEditingId(null);
    })
    .catch(err => addToast(`Failed to ${editingId ? 'update' : 'add'} scholarship`, 'error'));
  };

  const startEdit = (s) => {
    setNewScholarship({
      title: s.title,
      description: s.description,
      amount: s.amount,
      deadline: Array.isArray(s.deadline) ? s.deadline.join('-') : s.deadline,
      category: s.category,
      status: s.status
    });
    setEditingId(s.id);
    setShowAddForm(true);
  };

  const deleteScholarship = (id) => {
    fetch(`${API_BASE_URL}/api/scholarships/${id}`, { method: 'DELETE' })
      .then(res => {
        if(res.ok) {
          const s = scholarships.find(x => x.id === id);
          setScholarships(prev => prev.filter(x => x.id !== id));
          addToast(`"${s?.title}" has been deleted.`, 'warning');
        } else throw new Error();
      })
      .catch(err => addToast('Failed to delete scholarship', 'error'));
  };

  const stats = {
    total:    (applications || []).length,
    pending:  (applications || []).filter(a => a.status === 'pending').length,
    approved: (applications || []).filter(a => a.status === 'approved').length,
    awarded:  (applications || []).filter(a => a.status === 'approved').reduce((s, a) => s + (a.amount || 0), 0),
  };

  const tabs = [
    { id: 'scholarships', label: 'Scholarships',  icon: '🏆' },
    { id: 'applications', label: 'Applications',  icon: '📋', badge: stats.pending || null },
    { id: 'settings',     label: 'Settings',      icon: '⚙️' },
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
          <span className="sidebar-section-label">Admin Portal</span>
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
              <div className="sidebar-user-name">{user?.name || 'Admin'}</div>
              <div className="sidebar-user-role">Administrator</div>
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
              {activeTab === 'scholarships' && 'Scholarship Listings'}
              {activeTab === 'applications' && 'Applications Review'}
              {activeTab === 'settings' && 'Settings'}
            </h1>
            <p>Scholarship Management · Admin Portal</p>
          </div>
          {activeTab === 'scholarships' && (
            <div className="topbar-right">
              <button className="btn-primary" onClick={() => setShowAddForm(true)}>
                + Add Scholarship
              </button>
            </div>
          )}
        </header>

        <main className="page-content">
          {/* KPI Cards */}
          <div className="stats-row">
            <div className="kpi-card kpi-blue animate-fade-in-up delay-100">
              <div className="kpi-icon-wrap">🏆</div>
              <div className="kpi-body">
                <div className="kpi-label">Total Scholarships</div>
                <div className="kpi-value">{stats.total}</div>
              </div>
            </div>
            <div className="kpi-card kpi-amber animate-fade-in-up delay-200">
              <div className="kpi-icon-wrap">⏳</div>
              <div className="kpi-body">
                <div className="kpi-label">Pending Reviews</div>
                <div className="kpi-value">{stats.pending}</div>
              </div>
            </div>
            <div className="kpi-card kpi-green animate-fade-in-up delay-300">
              <div className="kpi-icon-wrap">✅</div>
              <div className="kpi-body">
                <div className="kpi-label">Approved</div>
                <div className="kpi-value">{stats.approved}</div>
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

          {/* ── Scholarships Tab ── */}
          {activeTab === 'scholarships' && (
            <>
              {showAddForm && (
                <div className="panel animate-fade-in-up delay-500" style={{ marginBottom: '1.5rem' }}>
                  <div className="panel-header">
                    <h2>{editingId ? 'Edit Scholarship' : 'Add New Scholarship'}</h2>
                  </div>
                  <div className="panel-body">
                    <form onSubmit={handleAddScholarship}>
                      <div className="form-grid">
                        <div className="form-field">
                          <label>Title</label>
                          <input
                            type="text"
                            placeholder="Scholarship name"
                            value={newScholarship.title}
                            onChange={e => setNewScholarship({ ...newScholarship, title: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label>Award Amount ($)</label>
                          <input
                            type="number"
                            placeholder="e.g. 5000"
                            value={newScholarship.amount}
                            onChange={e => setNewScholarship({ ...newScholarship, amount: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-field form-full">
                          <label>Description</label>
                          <textarea
                            placeholder="Brief scholarship description..."
                            value={newScholarship.description}
                            onChange={e => setNewScholarship({ ...newScholarship, description: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label>Application Deadline</label>
                          <input
                            type="date"
                            value={newScholarship.deadline}
                            onChange={e => setNewScholarship({ ...newScholarship, deadline: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label>Category</label>
                          <input
                            type="text"
                            placeholder="e.g. STEM, Academic..."
                            value={newScholarship.category}
                            onChange={e => setNewScholarship({ ...newScholarship, category: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-actions">
                        <button type="button" className="btn-cancel" onClick={() => { setShowAddForm(false); setEditingId(null); }}>Cancel</button>
                        <button type="submit" className="btn-primary">{editingId ? 'Update Scholarship' : 'Save Scholarship'}</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              <div className="panel animate-fade-in-up delay-500">
                <div className="panel-header">
                  <h2>All Scholarships</h2>
                  <span className="badge badge-category">{scholarships.length} listings</span>
                </div>
                <div className="panel-body">
                  <div className="scholarships-grid">
                    {scholarships.map((s, idx) => (
                      <div key={s.id} className="scholarship-card animate-fade-in-up" style={{ animationDelay: `${500 + idx * 100}ms` }}>
                        <div className="scholarship-card-title">{s.title}</div>
                        <div className="scholarship-card-desc">{s.description}</div>
                        <div className="scholarship-card-meta">
                          <span className="badge badge-amount">💰 ${s.amount.toLocaleString()}</span>
                          <span className="badge badge-deadline">📅 {Array.isArray(s.deadline) ? s.deadline.join('-') : s.deadline}</span>
                          <span className="badge badge-category">{s.category}</span>
                        </div>
                        <div className="scholarship-actions">
                          <button className="btn-edit" onClick={() => startEdit(s)}>✏️ Edit</button>
                          <button className="btn-delete" onClick={() => deleteScholarship(s.id)}>🗑 Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ── Applications Tab ── */}
          {activeTab === 'applications' && (
            <div className="panel animate-fade-in-up delay-500">
              <div className="panel-header">
                <h2>Student Applications</h2>
                <span className="badge badge-category">{applications.length} total</span>
              </div>
              <div className="panel-body" style={{ padding: 0 }}>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Scholarship</th>
                        <th>CGPA</th>
                        <th>School</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(applications || []).map(app => (
                        <tr key={app.id} onClick={() => { setSelectedApp(app); setShowDetailModal(true); }} style={{ cursor: 'pointer' }}>
                          <td>
                            <div className="student-cell">
                              <strong>{app.studentName}</strong>
                              <small>{app.email}</small>
                            </div>
                          </td>
                          <td>{app.scholarship}</td>
                          <td><strong>{app.cgpa}</strong></td>
                          <td>{app.schoolName}</td>
                          <td>
                            <span className={`status-badge ${app.status.replace(/\s+/g, '-')}`}>
                              {app.status === 'approved' && '✅ '}
                              {app.status === 'pending' && '⏳ '}
                              {app.status === 'rejected' && '❌ '}
                              {app.status === 'under review' && '🔍 '}
                              {app.status}
                            </span>
                          </td>
                          <td onClick={e => e.stopPropagation()}>
                            <div className="action-group">
                              {app.status === 'pending' && (
                                <>
                                  <button className="btn-approve" onClick={() => handleStatusChange(app.id, 'approved')}>✓ Approve</button>
                                  <button className="btn-reject"  onClick={() => handleStatusChange(app.id, 'rejected')}>✕ Reject</button>
                                </>
                              )}
                              {app.status === 'under review' && (
                                <button className="btn-review" onClick={() => handleStatusChange(app.id, 'approved')}>→ Approve</button>
                              )}
                              {app.status === 'approved' && (
                                <span className="approved-text">✅ Done</span>
                              )}
                              {app.status === 'rejected' && (
                                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-danger)', fontWeight: 700 }}>❌ Rejected</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── Settings Tab ── */}
          {activeTab === 'settings' && (
            <div className="panel animate-fade-in-up delay-500">
              <div className="panel-header">
                <h2>Admin Settings</h2>
              </div>
              <div className="panel-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
                  <div className="sidebar-avatar" style={{ width: 64, height: 64, fontSize: '1.5rem' }}>
                    {getInitials(user?.name)}
                  </div>
                  <div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--gray-900)' }}>{user?.name}</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--gray-400)' }}>{user?.email}</div>
                    <span className="badge badge-amount" style={{ marginTop: '0.4rem', display: 'inline-flex' }}>⚙️ Administrator</span>
                  </div>
                </div>
                <p style={{ color: 'var(--gray-400)', fontSize: 'var(--text-sm)' }}>
                  Administrative settings and user management coming in the next release.
                </p>
              </div>
            </div>
          )}
          {/* ── Detail Modal ── */}
          {showDetailModal && selectedApp && (
            <div className="modal-overlay">
              <div className="panel animate-fade-in-up" style={{ maxWidth: '800px', width: '100%' }}>
                <div className="panel-header">
                  <h2>Application Details # {selectedApp.id}</h2>
                  <button className="btn-cancel" onClick={() => setShowDetailModal(false)}>✕</button>
                </div>
                <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                  <div>
                    <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>Personal Info</h3>
                    <p><strong>Name:</strong> {selectedApp.studentName}</p>
                    <p><strong>Email:</strong> {selectedApp.email}</p>
                    <p><strong>Caste:</strong> {selectedApp.caste}</p>
                    <p><strong>Address:</strong> {selectedApp.address}</p>
                    
                    <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '0.5rem', marginTop: '1.5rem' }}>Education & Bank</h3>
                    <p><strong>School:</strong> {selectedApp.schoolName}</p>
                    <p><strong>CGPA:</strong> {selectedApp.cgpa}</p>
                    <p><strong>Bank Account:</strong> {selectedApp.bankAccountNumber}</p>
                    <p><strong>Scholarship:</strong> {selectedApp.scholarship}</p>
                    <p><strong>Amount:</strong> ${selectedApp.amount.toLocaleString()}</p>
                  </div>
                  <div style={{ borderLeft: '1px solid #eee', paddingLeft: '2rem' }}>
                    <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>Uploaded Proof</h3>
                    {selectedApp.idProofBase64 ? (
                      <div style={{ marginTop: '1rem' }}>
                        <img 
                          src={selectedApp.idProofBase64} 
                          alt="ID Proof" 
                          style={{ width: '100%', borderRadius: '12px', boxShadow: 'var(--shadow-md)', border: '1px solid var(--gray-200)' }} 
                        />
                        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--gray-400)', marginTop: '0.5rem', textAlign: 'center' }}>
                          Verified Identity Document
                        </p>
                      </div>
                    ) : (
                      <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--gray-50)', borderRadius: '12px', border: '2px dashed var(--gray-200)', color: 'var(--gray-400)' }}>
                        <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>📷</span>
                        No ID Proof Uploaded
                      </div>
                    )}
                  </div>
                </div>
                <div className="panel-footer" style={{ padding: '1.5rem', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                   {selectedApp.status === 'pending' && (
                     <>
                        <button className="btn-reject" onClick={() => { handleStatusChange(selectedApp.id, 'rejected'); setShowDetailModal(false); }}>Reject</button>
                        <button className="btn-approve" onClick={() => { handleStatusChange(selectedApp.id, 'approved'); setShowDetailModal(false); }}>Approve</button>
                     </>
                   )}
                   <button className="btn-cancel" onClick={() => setShowDetailModal(false)}>Close</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;