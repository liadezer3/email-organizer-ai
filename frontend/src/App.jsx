import React, { useState, useEffect } from 'react';
import { api } from './services/api';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import LoginPage from './components/LoginPage';

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Check URL params for auth result
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth') === 'success') {
      showToast('✅ Google account connected!', 'success');
      window.history.replaceState({}, '', '/');
    }
    if (params.get('error')) {
      showToast('❌ Authentication failed. Please try again.', 'error');
      window.history.replaceState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const { authenticated } = await api.getAuthStatus();
      setAuthenticated(authenticated);
    } catch (e) {
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin() {
    try {
      const { url } = await api.getAuthUrl();
      window.location.href = url;
    } catch (e) {
      showToast('Failed to get login URL', 'error');
    }
  }

  async function handleLogout() {
    await api.logout();
    setAuthenticated(false);
    showToast('Logged out', 'success');
  }

  function showToast(message, type = 'info') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top Nav */}
      <header style={{
        background: '#13132b',
        borderBottom: '1px solid #2d2d4e',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 60,
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>📬</span>
            <span style={{ fontWeight: 700, fontSize: 18, color: '#e2e8f0' }}>Email Organizer AI</span>
          </div>
          <nav style={{ display: 'flex', gap: 4 }}>
            {[
              { id: 'dashboard', label: '📋 Dashboard' },
              { id: 'settings',  label: '⚙️ Settings' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setPage(tab.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: page === tab.id ? '#6366f1' : 'transparent',
                  color: page === tab.id ? '#fff' : '#94a3b8',
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: 13
                }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
        <button className="btn btn-ghost" onClick={handleLogout} style={{ fontSize: 12 }}>
          🚪 Logout
        </button>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1 }}>
        {page === 'dashboard' && <Dashboard showToast={showToast} />}
        {page === 'settings'  && <Settings  showToast={showToast} />}
      </main>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24,
          background: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : '#6366f1',
          color: '#fff', padding: '12px 20px', borderRadius: 10,
          fontWeight: 500, fontSize: 14, zIndex: 9999,
          boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
          animation: 'slideIn 0.2s ease'
        }}>
          {toast.message}
        </div>
      )}

      <style>{`
        @keyframes slideIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
    </div>
  );
}
