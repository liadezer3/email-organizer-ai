const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const api = {
  // Auth
  getAuthUrl:    () => request('/auth/google'),
  getAuthStatus: () => request('/auth/status'),
  logout:        () => request('/auth/logout', { method: 'POST' }),

  // Emails
  getEmails:     (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/emails${qs ? '?' + qs : ''}`);
  },
  processEmails: () => request('/emails/process', { method: 'POST' }),
  deleteEmail:   (id) => request(`/emails/${id}`, { method: 'DELETE' }),
  deleteBatch:   (ids) => request('/emails/batch/delete', { method: 'DELETE', body: JSON.stringify({ ids }) }),
  deleteSpam:    () => request('/emails/delete-spam', { method: 'POST' }),
  markImportant: (id) => request(`/emails/${id}/important`, { method: 'PATCH' }),
  markRead:      (id) => request(`/emails/${id}/read`, { method: 'PATCH' }),

  // Summary
  runSummary:    () => request('/summary/run', { method: 'POST' }),
  getStats:      () => request('/summary/stats'),
  testWhatsApp:  () => request('/summary/whatsapp-test', { method: 'POST' }),

  // Settings
  getSettings:   () => request('/settings'),
  saveSettings:  (s) => request('/settings', { method: 'POST', body: JSON.stringify(s) }),
  getStatus:     () => request('/settings/status'),
};
