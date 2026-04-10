const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const { fetchEmails, trashEmail, markImportant, markRead, addLabel } = require('../services/gmail');
const { analyzeEmails } = require('../services/claude');
const { processEmails } = require('../services/scheduler');
const { setActiveSession } = require('../services/scheduler');
const path = require('path');
const fs = require('fs');

const SETTINGS_PATH = path.join(__dirname, '../../settings.json');

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
    }
  } catch (e) {}
  return {};
}

// GET /api/emails — Fetch and analyze emails
router.get('/', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  setActiveSession(tokens); // Keep session for cron jobs

  const { maxResults = 30, query = '', category = 'inbox' } = req.query;
  const settings = loadSettings();

  try {
    const labelMap = {
      inbox: ['INBOX'],
      spam: ['SPAM'],
      starred: ['STARRED'],
      important: ['IMPORTANT'],
      all: []
    };

    const emails = await fetchEmails(tokens, {
      maxResults: parseInt(maxResults),
      query,
      labelIds: labelMap[category] || ['INBOX']
    });

    // Analyze with Claude
    const closeContacts = settings.closeContacts || [];
    const analyses = await analyzeEmails(emails, closeContacts, settings);

    // Merge email data with analysis
    const enrichedEmails = emails.map(email => {
      const analysis = analyses.find(a => a.id === email.id) || {};
      return { ...email, analysis };
    });

    // Sort by priority: high > medium > low, non-spam first
    enrichedEmails.sort((a, b) => {
      if (a.analysis?.isSpam && !b.analysis?.isSpam) return 1;
      if (!a.analysis?.isSpam && b.analysis?.isSpam) return -1;
      const order = { high: 0, medium: 1, low: 2 };
      return (order[a.analysis?.priority] ?? 2) - (order[b.analysis?.priority] ?? 2);
    });

    res.json({ emails: enrichedEmails, total: enrichedEmails.length });
  } catch (err) {
    console.error('Fetch emails error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/emails/process — Run full processing pipeline
router.post('/process', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  setActiveSession(tokens);
  const settings = loadSettings();

  try {
    const { processedEmails, actions } = await processEmails(tokens, settings);
    res.json({
      success: true,
      processed: processedEmails.length,
      actions,
      emails: processedEmails
    });
  } catch (err) {
    console.error('Process error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/emails/:id — Trash email
router.delete('/:id', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  try {
    await trashEmail(tokens, req.params.id);
    res.json({ success: true, action: 'trashed', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/emails/batch — Trash multiple emails
router.delete('/batch/delete', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  const { ids } = req.body;
  if (!Array.isArray(ids)) {
    return res.status(400).json({ error: 'ids must be an array' });
  }

  let deleted = 0;
  const errors = [];

  for (const id of ids) {
    try {
      await trashEmail(tokens, id);
      deleted++;
    } catch (err) {
      errors.push({ id, error: err.message });
    }
  }

  res.json({ success: true, deleted, errors });
});

// PATCH /api/emails/:id/important — Mark as important
router.patch('/:id/important', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  try {
    await markImportant(tokens, req.params.id);
    res.json({ success: true, action: 'marked_important', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/emails/:id/read — Mark as read
router.patch('/:id/read', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  try {
    await markRead(tokens, req.params.id);
    res.json({ success: true, action: 'marked_read', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/emails/delete-spam — Auto-delete all detected spam
router.post('/delete-spam', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  const settings = loadSettings();

  try {
    const emails = await fetchEmails(tokens, { maxResults: 50 });
    const closeContacts = settings.closeContacts || [];
    const analyses = await analyzeEmails(emails, closeContacts, settings);

    let deleted = 0;
    for (let i = 0; i < emails.length; i++) {
      const analysis = analyses.find(a => a.id === emails[i].id);
      if (analysis?.isSpam) {
        await trashEmail(tokens, emails[i].id);
        deleted++;
      }
    }

    res.json({ success: true, deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
