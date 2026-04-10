const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const { processEmails, sendDailySummaryReport, setActiveSession } = require('../services/scheduler');
const { sendWhatsAppMessage } = require('../services/whatsapp');
const { generateWhatsAppSummary } = require('../services/claude');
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

// POST /api/summary/run — Manually trigger full processing + summary
router.post('/run', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  setActiveSession(tokens);
  const settings = loadSettings();

  try {
    res.json({ success: true, message: 'Processing started. You will receive a summary shortly.' });

    // Run in background (don't await in response)
    setImmediate(async () => {
      const { processedEmails, actions } = await processEmails(tokens, settings);
      await sendDailySummaryReport(tokens, processedEmails, actions);
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/summary/whatsapp-test — Send test WhatsApp
router.post('/whatsapp-test', requireAuth, async (req, res) => {
  try {
    await sendWhatsAppMessage('✅ *Email Organizer Test*\n\nWhatsApp notifications are working! Your daily summaries will be sent here.');
    res.json({ success: true, message: 'Test WhatsApp message sent!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/summary/stats — Get processing stats
router.get('/stats', requireAuth, async (req, res) => {
  const tokens = req.session.tokens;
  setActiveSession(tokens);
  const settings = loadSettings();

  try {
    const { fetchEmails } = require('../services/gmail');
    const { analyzeEmails } = require('../services/claude');

    const emails = await fetchEmails(tokens, { maxResults: 50 });
    const closeContacts = settings.closeContacts || [];
    const analyses = await analyzeEmails(emails, closeContacts, settings);

    const stats = {
      total: emails.length,
      spam: analyses.filter(a => a.isSpam).length,
      highPriority: analyses.filter(a => a.priority === 'high').length,
      withEvents: analyses.filter(a => a.hasEvent).length,
      byCategory: {},
      byColor: {}
    };

    analyses.forEach(a => {
      stats.byCategory[a.category] = (stats.byCategory[a.category] || 0) + 1;
      stats.byColor[a.color] = (stats.byColor[a.color] || 0) + 1;
    });

    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
