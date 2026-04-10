import React from 'react';

export default function LoginPage({ onLogin }) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)'
    }}>
      <div style={{
        background: '#13132b',
        border: '1px solid #2d2d4e',
        borderRadius: 20,
        padding: '48px 40px',
        maxWidth: 460,
        width: '90%',
        textAlign: 'center',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
      }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>📬</div>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>
          Email Organizer AI
        </h1>
        <p style={{ color: '#64748b', marginBottom: 32, lineHeight: 1.6 }}>
          Powered by Claude AI. Automatically organizes your inbox, deletes spam,
          creates calendar events, and sends you daily summaries.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 32, textAlign: 'left' }}>
          {[
            { icon: '🗑️', text: 'Auto-delete spam' },
            { icon: '⭐', text: 'Mark important emails' },
            { icon: '🎨', text: 'Color-code by sender' },
            { icon: '📅', text: 'Create calendar events' },
            { icon: '📊', text: 'Daily email summary' },
            { icon: '💬', text: 'WhatsApp alerts' }
          ].map((f, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: '#1a1a2e', padding: '10px 12px', borderRadius: 8,
              fontSize: 13, color: '#94a3b8'
            }}>
              <span>{f.icon}</span> {f.text}
            </div>
          ))}
        </div>

        <button
          onClick={onLogin}
          style={{
            width: '100%',
            padding: '14px',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            transition: 'opacity 0.15s'
          }}
          onMouseOver={e => e.currentTarget.style.opacity = '0.9'}
          onMouseOut={e => e.currentTarget.style.opacity = '1'}
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" style={{ width: 18, height: 18 }} />
          Connect Google Account
        </button>

        <p style={{ marginTop: 16, fontSize: 12, color: '#475569' }}>
          Requires Gmail, Calendar & Drive permissions
        </p>
      </div>
    </div>
  );
}
