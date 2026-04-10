import React from 'react';

export default function StatsBar({ stats, loading }) {
  if (loading) {
    return (
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{
            flex: 1, height: 80,
            background: '#13132b', borderRadius: 12,
            border: '1px solid #2d2d4e',
            animation: 'pulse 1.5s infinite'
          }} />
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { icon: '📧', label: 'Total Emails',   value: stats.total,       color: '#6366f1' },
    { icon: '🗑️', label: 'Spam Detected',  value: stats.spam,        color: '#9333ea' },
    { icon: '⚠️', label: 'High Priority',  value: stats.highPriority, color: '#ef4444' },
    { icon: '📅', label: 'Events Found',   value: stats.withEvents,   color: '#10b981' }
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
      {cards.map((c, i) => (
        <div key={i} style={{
          background: '#13132b',
          border: `1px solid ${c.color}33`,
          borderTop: `3px solid ${c.color}`,
          borderRadius: 12,
          padding: '16px 20px'
        }}>
          <div style={{ fontSize: 22, marginBottom: 6 }}>{c.icon}</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: c.color }}>{c.value ?? 0}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{c.label}</div>
        </div>
      ))}

      {/* Category breakdown */}
      {stats.byCategory && Object.keys(stats.byCategory).length > 0 && (
        <div style={{
          background: '#13132b',
          border: '1px solid #2d2d4e',
          borderRadius: 12,
          padding: '16px 20px',
          gridColumn: 'span 2'
        }}>
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8, fontWeight: 600 }}>
            BY CATEGORY
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {Object.entries(stats.byCategory).map(([cat, count]) => (
              <span key={cat} style={{
                background: '#1a1a2e', border: '1px solid #2d2d4e',
                padding: '3px 10px', borderRadius: 999,
                fontSize: 12, color: '#94a3b8'
              }}>
                {cat}: {count}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
