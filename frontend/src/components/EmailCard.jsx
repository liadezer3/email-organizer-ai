import React, { useState } from 'react';

const COLOR_MAP = {
  yellow: { border: '#f59e0b', bg: '#451a03', dot: '#f59e0b', label: '🟡 Close Contact' },
  blue:   { border: '#3b82f6', bg: '#172554', dot: '#3b82f6', label: '🔵 Newsletter' },
  red:    { border: '#ef4444', bg: '#450a0a', dot: '#ef4444', label: '🔴 Urgent' },
  green:  { border: '#10b981', bg: '#052e16', dot: '#10b981', label: '🟢 Positive' },
  gray:   { border: '#4b5563', bg: '#111827', dot: '#6b7280', label: '⚪ General' }
};

const PRIORITY_MAP = {
  high:   { bg: '#450a0a', color: '#fca5a5', label: 'HIGH' },
  medium: { bg: '#431407', color: '#fed7aa', label: 'MED' },
  low:    { bg: '#052e16', color: '#86efac', label: 'LOW' }
};

export default function EmailCard({ email, selected, onSelect, onDelete, onMarkImportant }) {
  const [expanded, setExpanded] = useState(false);
  const analysis = email.analysis || {};
  const colorStyle = COLOR_MAP[analysis.color] || COLOR_MAP.gray;
  const priorityStyle = PRIORITY_MAP[analysis.priority] || PRIORITY_MAP.low;

  const fromName = email.from?.replace(/<.*>/, '').trim() || email.from;
  const fromEmail = email.from?.match(/<(.+)>/)?.[1] || email.from;

  return (
    <div
      style={{
        background: selected ? '#1e1e3f' : '#13132b',
        border: `1px solid ${selected ? '#6366f1' : colorStyle.border + '66'}`,
        borderLeft: `3px solid ${colorStyle.border}`,
        borderRadius: 10,
        padding: '14px 16px',
        transition: 'all 0.15s',
        opacity: analysis.isSpam ? 0.6 : 1,
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Spam overlay */}
      {analysis.isSpam && (
        <div style={{
          position: 'absolute', top: 6, right: 6,
          background: '#9333ea', color: '#fff',
          fontSize: 10, padding: '2px 8px', borderRadius: 999, fontWeight: 700
        }}>
          SPAM
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          style={{ marginTop: 3, accentColor: '#6366f1', cursor: 'pointer' }}
        />

        {/* Avatar */}
        <div style={{
          width: 38, height: 38, borderRadius: '50%',
          background: `linear-gradient(135deg, ${colorStyle.border}44, ${colorStyle.border}22)`,
          border: `1px solid ${colorStyle.border}55`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, flexShrink: 0
        }}>
          {fromName[0]?.toUpperCase() || '?'}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: 14, color: '#e2e8f0', truncate: true }}>
              {fromName}
            </span>
            <span style={{ fontSize: 11, color: '#64748b' }}>{fromEmail}</span>

            {/* Priority badge */}
            <span style={{
              marginLeft: 'auto',
              background: priorityStyle.bg,
              color: priorityStyle.color,
              padding: '2px 7px', borderRadius: 999,
              fontSize: 10, fontWeight: 700
            }}>
              {priorityStyle.label}
            </span>

            {/* Color label */}
            <span style={{ fontSize: 11, color: colorStyle.dot }}>{colorStyle.label}</span>
          </div>

          {/* Subject */}
          <div style={{
            fontWeight: email.isRead ? 400 : 600,
            color: email.isRead ? '#94a3b8' : '#e2e8f0',
            fontSize: 14, marginBottom: 4,
            display: 'flex', alignItems: 'center', gap: 6
          }}>
            {email.isImportant && <span style={{ color: '#f59e0b' }}>⭐</span>}
            {analysis.hasEvent && <span title="Contains calendar event">📅</span>}
            {email.subject}
          </div>

          {/* AI Summary */}
          {analysis.summary && (
            <div style={{
              fontSize: 12, color: '#6366f1',
              background: '#1e1e38', padding: '5px 10px',
              borderRadius: 6, marginBottom: 6,
              borderLeft: '2px solid #6366f1'
            }}>
              🤖 {analysis.summary}
            </div>
          )}

          {/* Snippet */}
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {email.snippet?.substring(0, 100)}...
          </div>

          {/* Event details */}
          {analysis.hasEvent && analysis.eventDetails && (
            <div style={{
              marginTop: 6,
              background: '#052e16', border: '1px solid #10b98133',
              borderRadius: 6, padding: '6px 10px', fontSize: 12, color: '#86efac'
            }}>
              📅 Event: <strong>{analysis.eventDetails.title}</strong>
              {analysis.eventDetails.dateHint && ` • ${analysis.eventDetails.dateHint}`}
              {analysis.eventDetails.location && ` • 📍 ${analysis.eventDetails.location}`}
            </div>
          )}

          {/* Expanded body */}
          {expanded && email.body && (
            <div style={{
              marginTop: 10,
              background: '#0f0f1a',
              border: '1px solid #2d2d4e',
              borderRadius: 8,
              padding: 12,
              fontSize: 12,
              color: '#94a3b8',
              whiteSpace: 'pre-wrap',
              maxHeight: 200,
              overflowY: 'auto'
            }}>
              {email.body}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{
        display: 'flex', gap: 6, marginTop: 10,
        paddingLeft: 50, flexWrap: 'wrap', alignItems: 'center'
      }}>
        <span style={{ fontSize: 11, color: '#475569', marginRight: 4 }}>
          {new Date(email.date).toLocaleDateString()}
        </span>

        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            background: 'transparent', border: '1px solid #2d2d4e',
            color: '#94a3b8', padding: '3px 10px', borderRadius: 6,
            fontSize: 11, cursor: 'pointer'
          }}
        >
          {expanded ? '🔼 Collapse' : '🔽 Preview'}
        </button>

        {!email.isImportant && (
          <button
            onClick={onMarkImportant}
            style={{
              background: 'transparent', border: '1px solid #2d2d4e',
              color: '#f59e0b', padding: '3px 10px', borderRadius: 6,
              fontSize: 11, cursor: 'pointer'
            }}
          >
            ⭐ Important
          </button>
        )}

        <button
          onClick={onDelete}
          style={{
            background: 'transparent', border: '1px solid #2d2d4e',
            color: '#ef4444', padding: '3px 10px', borderRadius: 6,
            fontSize: 11, cursor: 'pointer'
          }}
        >
          🗑️ Delete
        </button>

        {analysis.category && (
          <span style={{
            marginLeft: 'auto',
            fontSize: 11, color: '#475569',
            background: '#1a1a2e', padding: '2px 8px', borderRadius: 999
          }}>
            {analysis.category}
          </span>
        )}
      </div>
    </div>
  );
}
