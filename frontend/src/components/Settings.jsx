import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function Settings({ showToast }) {
  const [settings, setSettings] = useState({
    closeContacts: [],
    autoDeleteSpam: true,
    autoCreateEvents: true,
    sendDailySummary: true,
    whatsappEnabled: true
  });
  const [status, setStatus] = useState({});
  const [newContact, setNewContact] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(e => showToast(e.message, 'error'));
    api.getStatus().then(setStatus).catch(() => {});
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await api.saveSettings(settings);
      showToast('✅ Settings saved!', 'success');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleTestWhatsApp() {
    try {
      await api.testWhatsApp();
      showToast('📱 Test message sent to WhatsApp!', 'success');
    } catch (e) {
      showToast(`WhatsApp error: ${e.message}`, 'error');
    }
  }

  async function handleRunNow() {
    try {
      await api.runSummary();
      showToast('🤖 Processing started! Check your email and WhatsApp.', 'success');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  }

  function addContact() {
    const email = newContact.trim();
    if (!email || settings.closeContacts.includes(email)) return;
    setSettings(s => ({ ...s, closeContacts: [...s.closeContacts, email] }));
    setNewContact('');
  }

  function removeContact(email) {
    setSettings(s => ({ ...s, closeContacts: s.closeContacts.filter(c => c !== email) }));
  }

  const IntegrationBadge = ({ ok, label }) => (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      background: ok ? '#052e16' : '#1a0000',
      border: `1px solid ${ok ? '#10b981' : '#ef4444'}33`,
      borderRadius: 8, padding: '8px 14px', fontSize: 13
    }}>
      <span style={{ fontSize: 16 }}>{ok ? '✅' : '❌'}</span>
      <span style={{ color: ok ? '#86efac' : '#fca5a5' }}>{label}</span>
    </div>
  );

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '24px 20px' }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, color: '#e2e8f0' }}>
        ⚙️ Settings
      </h2>

      {/* Integration Status */}
      <section style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Integration Status
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
          <IntegrationBadge ok={status.gmail}         label="Gmail"           />
          <IntegrationBadge ok={status.anthropic}     label="Claude AI"       />
          <IntegrationBadge ok={status.googleCalendar} label="Google Calendar" />
          <IntegrationBadge ok={status.googleDrive}   label="Google Drive"    />
          <IntegrationBadge ok={status.whatsapp}      label="WhatsApp"        />
        </div>
      </section>

      {/* Close Contacts */}
      <section style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          🟡 Close Contacts
        </h3>
        <p style={{ fontSize: 12, color: '#475569', marginBottom: 12 }}>
          Emails from these addresses will be highlighted in yellow and treated as high priority.
        </p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            type="email"
            placeholder="friend@example.com"
            value={newContact}
            onChange={e => setNewContact(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addContact()}
            style={{
              flex: 1, padding: '9px 14px',
              background: '#1a1a2e', border: '1px solid #2d2d4e',
              borderRadius: 8, color: '#e2e8f0', fontSize: 13, outline: 'none'
            }}
          />
          <button className="btn btn-primary" onClick={addContact}>Add</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {settings.closeContacts?.map(c => (
            <span key={c} style={{
              background: '#451a03', border: '1px solid #f59e0b44',
              color: '#fde68a', padding: '4px 10px', borderRadius: 999,
              fontSize: 12, display: 'flex', alignItems: 'center', gap: 6
            }}>
              🟡 {c}
              <button
                onClick={() => removeContact(c)}
                style={{ background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer', fontSize: 14, padding: 0 }}
              >×</button>
            </span>
          ))}
          {settings.closeContacts?.length === 0 && (
            <span style={{ fontSize: 12, color: '#475569' }}>No close contacts added yet</span>
          )}
        </div>
      </section>

      {/* Automation */}
      <section style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          🤖 Automation
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { key: 'autoDeleteSpam',   label: '🗑️ Auto-delete spam emails',        desc: 'Automatically trash detected spam on daily run' },
            { key: 'autoCreateEvents', label: '📅 Auto-create calendar events',     desc: 'Extract meeting details and create Google Calendar events' },
            { key: 'sendDailySummary', label: '📧 Send daily summary email',        desc: 'Email yourself a summary at 8:00 AM daily' },
            { key: 'whatsappEnabled',  label: '💬 WhatsApp notifications',          desc: 'Send daily summary and urgent alerts via WhatsApp' }
          ].map(opt => (
            <label key={opt.key} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: '#1a1a2e', border: '1px solid #2d2d4e',
              borderRadius: 10, padding: '12px 16px', cursor: 'pointer'
            }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 14, color: '#e2e8f0' }}>{opt.label}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{opt.desc}</div>
              </div>
              <div
                onClick={() => setSettings(s => ({ ...s, [opt.key]: !s[opt.key] }))}
                style={{
                  width: 44, height: 24, borderRadius: 12,
                  background: settings[opt.key] ? '#6366f1' : '#2d2d4e',
                  position: 'relative', cursor: 'pointer', transition: 'background 0.2s',
                  flexShrink: 0
                }}
              >
                <div style={{
                  position: 'absolute', top: 3, left: settings[opt.key] ? 23 : 3,
                  width: 18, height: 18, borderRadius: '50%',
                  background: '#fff', transition: 'left 0.2s'
                }} />
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Schedule Info */}
      <section style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          ⏰ Schedule
        </h3>
        <div style={{
          background: '#1a1a2e', border: '1px solid #2d2d4e',
          borderRadius: 10, padding: '16px'
        }}>
          <div style={{ fontSize: 13, color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>🌅 <strong style={{ color: '#e2e8f0' }}>8:00 AM</strong> — Morning cleanup + summary email + WhatsApp</div>
            <div>🌆 <strong style={{ color: '#e2e8f0' }}>6:00 PM</strong> — Evening check — WhatsApp alert for high-priority emails</div>
          </div>
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-success" onClick={handleRunNow} style={{ fontSize: 12 }}>
              ▶️ Run Now Manually
            </button>
          </div>
        </div>
      </section>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <span className="spinner" /> : '💾'} Save Settings
        </button>
        <button className="btn btn-ghost" onClick={handleTestWhatsApp}>
          📱 Test WhatsApp
        </button>
      </div>

      {/* Color coding legend */}
      <section style={{ marginTop: 32 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          🎨 Color Coding
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
          {[
            { color: '#f59e0b', label: 'Yellow — Close contacts',   desc: 'People in your contact list' },
            { color: '#3b82f6', label: 'Blue — Newsletters',        desc: 'Subscriptions & marketing' },
            { color: '#ef4444', label: 'Red — Urgent',             desc: 'Requires immediate action' },
            { color: '#10b981', label: 'Green — Positive',          desc: 'Confirmations & good news' },
            { color: '#6b7280', label: 'Gray — General',            desc: 'Regular / low priority' }
          ].map((c, i) => (
            <div key={i} style={{
              background: '#1a1a2e', border: `1px solid ${c.color}44`,
              borderLeft: `3px solid ${c.color}`,
              borderRadius: 8, padding: '10px 12px'
            }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#e2e8f0' }}>{c.label}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{c.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
