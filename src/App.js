import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LandingPage from './components/LandingPage';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on app start
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  // Show loading while checking authentication
  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-logo">
          <span className="loading-logo-icon">🎓</span>
          <span className="loading-logo-text">ScholarTrack</span>
        </div>
        <div className="loading-spinner-ring"></div>
      </div>
    );
  }

  return (
    <div className="App">
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route 
            path="/login" 
            element={
              user ? 
              (user.role === 'admin' ? <Navigate to="/admin" replace /> : <Navigate to="/student" replace />) : 
              <Login onLogin={handleLogin} />
            } 
          />
          <Route 
            path="/signup" 
            element={
              user ? 
              (user.role === 'admin' ? <Navigate to="/admin" replace /> : <Navigate to="/student" replace />) : 
              <SignUp onLogin={handleLogin} />
            } 
          />
          
          {/* Protected routes */}
          <Route 
            path="/student" 
            element={
              user ? 
                (user.role === 'student' ? 
                  <StudentDashboard user={user} onLogout={handleLogout} /> : 
                  <Navigate to={user.role === 'admin' ? "/admin" : "/login"} replace />
                ) : 
                <Navigate to="/login" replace />
            } 
          />
          <Route 
            path="/admin" 
            element={
              user ? 
                (user.role === 'admin' ? 
                  <AdminDashboard user={user} onLogout={handleLogout} /> : 
                  <Navigate to={user.role === 'student' ? "/student" : "/login"} replace />
                ) : 
                <Navigate to="/login" replace />
            } 
          />
          
          {/* Catch all route - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;