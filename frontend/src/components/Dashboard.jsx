import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import EmailCard from './EmailCard';
import StatsBar from './StatsBar';

const CATEGORIES = [
  { id: 'inbox',     label: '📥 Inbox' },
  { id: 'important', label: '⭐ Important' },
  { id: 'starred',   label: '🌟 Starred' },
  { id: 'all',       label: '📁 All Mail' }
];

const COLOR_FILTERS = [
  { id: 'all',    label: 'All',         color: '#6366f1' },
  { id: 'yellow', label: '🟡 Contacts', color: '#f59e0b' },
  { id: 'blue',   label: '🔵 Newsletters', color: '#3b82f6' },
  { id: 'red',    label: '🔴 Urgent',   color: '#ef4444' },
  { id: 'green',  label: '🟢 Positive', color: '#10b981' },
  { id: 'gray',   label: '⚪ Other',    color: '#6b7280' }
];

export default function Dashboard({ showToast }) {
  const [emails, setEmails]         = useState([]);
  const [loading, setLoading]       = useState(false);
  const [processing, setProcessing] = useState(false);
  const [category, setCategory]     = useState('inbox');
  const [colorFilter, setColorFilter] = useState('all');
  const [selected, setSelected]     = useState(new Set());
  const [stats, setStats]           = useState(null);
  const [search, setSearch]         = useState('');
  const [statsLoading, setStatsLoading] = useState(false);

  const loadEmails = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getEmails({ maxResults: 30, category });
      setEmails(data.emails || []);
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [category, showToast]);

  useEffect(() => {
    loadEmails();
    loadStats();
  }, [loadEmails]);

  async function loadStats() {
    setStatsLoading(true);
    try {
      const s = await api.getStats();
      setStats(s);
    } catch (e) {
      console.error('Stats error:', e.message);
    } finally {
      setStatsLoading(false);
    }
  }

  async function handleProcess() {
    setProcessing(true);
    try {
      const result = await api.processEmails();
      showToast(`✅ Processed ${result.processed} emails. Deleted: ${result.actions.deleted}, Events: ${result.actions.eventsCreated}`, 'success');
      loadEmails();
      loadStats();
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    } finally {
      setProcessing(false);
    }
  }

  async function handleRunSummary() {
    try {
      await api.runSummary();
      showToast('📬 Summary is being generated. Check your email and WhatsApp!', 'success');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  }

  async function handleDeleteSpam() {
    setProcessing(true);
    try {
      const result = await api.deleteSpam();
      showToast(`🗑️ Deleted ${result.deleted} spam emails`, 'success');
      loadEmails();
      loadStats();
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    } finally {
      setProcessing(false);
    }
  }

  async function handleDeleteSelected() {
    if (selected.size === 0) return;
    const ids = Array.from(selected);
    try {
      await api.deleteBatch(ids);
      showToast(`🗑️ Deleted ${ids.length} emails`, 'success');
      setSelected(new Set());
      setEmails(prev => prev.filter(e => !ids.includes(e.id)));
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  }

  async function handleDeleteEmail(id) {
    try {
      await api.deleteEmail(id);
      setEmails(prev => prev.filter(e => e.id !== id));
      showToast('🗑️ Email moved to trash', 'success');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  }

  async function handleMarkImportant(id) {
    try {
      await api.markImportant(id);
      setEmails(prev => prev.map(e => e.id === id ? { ...e, isImportant: true } : e));
      showToast('⭐ Marked as important', 'success');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  }

  function toggleSelect(id) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // Filter emails
  const filtered = emails.filter(e => {
    if (colorFilter !== 'all' && e.analysis?.color !== colorFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return e.subject?.toLowerCase().includes(q) ||
             e.from?.toLowerCase().includes(q) ||
             e.snippet?.toLowerCase().includes(q);
    }
    return true;
  });

  const spamCount = emails.filter(e => e.analysis?.isSpam).length;
  const highPriorityCount = emails.filter(e => e.analysis?.priority === 'high').length;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px' }}>

      {/* Stats Bar */}
      {stats && <StatsBar stats={stats} loading={statsLoading} />}

      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        flexWrap: 'wrap', marginBottom: 16
      }}>
        <button className="btn btn-primary" onClick={handleProcess} disabled={processing}>
          {processing ? <span className="spinner" /> : '🤖'} AI Process Inbox
        </button>
        <button className="btn btn-danger" onClick={handleDeleteSpam} disabled={processing}>
          🗑️ Delete Spam {spamCount > 0 && `(${spamCount})`}
        </button>
        <button className="btn btn-success" onClick={handleRunSummary}>
          📊 Send Summary
        </button>
        <button className="btn btn-ghost" onClick={loadEmails} disabled={loading}>
          🔄 Refresh
        </button>

        {selected.size > 0 && (
          <button className="btn btn-danger" onClick={handleDeleteSelected}>
            🗑️ Delete Selected ({selected.size})
          </button>
        )}

        {/* Alerts */}
        {highPriorityCount > 0 && (
          <div style={{
            marginLeft: 'auto',
            background: '#450a0a',
            border: '1px solid #ef4444',
            color: '#fca5a5',
            padding: '6px 14px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 500
          }}>
            ⚠️ {highPriorityCount} high-priority email{highPriorityCount > 1 ? 's' : ''} need attention
          </div>
        )}
      </div>

      {/* Search */}
      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="🔍 Search emails..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 16px',
            background: '#1a1a2e',
            border: '1px solid #2d2d4e',
            borderRadius: 10,
            color: '#e2e8f0',
            fontSize: 14,
            outline: 'none'
          }}
        />
      </div>

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        {CATEGORIES.map(c => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            style={{
              padding: '6px 14px', borderRadius: 20, border: 'none',
              background: category === c.id ? '#6366f1' : '#1a1a2e',
              color: category === c.id ? '#fff' : '#94a3b8',
              cursor: 'pointer', fontSize: 13, fontWeight: 500,
              transition: 'all 0.15s'
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Color Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {COLOR_FILTERS.map(f => (
          <button
            key={f.id}
            onClick={() => setColorFilter(f.id)}
            style={{
              padding: '4px 12px', borderRadius: 20, border: 'none',
              background: colorFilter === f.id ? f.color + '33' : 'transparent',
              border: colorFilter === f.id ? `1px solid ${f.color}` : '1px solid #2d2d4e',
              color: colorFilter === f.id ? '#e2e8f0' : '#64748b',
              cursor: 'pointer', fontSize: 12, fontWeight: 500
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Email List */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div className="spinner" style={{ width: 36, height: 36 }} />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
          <p>No emails found</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(email => (
            <EmailCard
              key={email.id}
              email={email}
              selected={selected.has(email.id)}
              onSelect={() => toggleSelect(email.id)}
              onDelete={() => handleDeleteEmail(email.id)}
              onMarkImportant={() => handleMarkImportant(email.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
