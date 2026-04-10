const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const fs = require('fs');
const path = require('path');

const SETTINGS_PATH = path.join(__dirname, '../../settings.json');

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
    }
  } catch (e) {}
  return {
    closeContacts: [],
    autoDeleteSpam: true,
    autoCreateEvents: true,
    sendDailySummary: true,
    dailySummaryTime: '08:00',
    whatsappEnabled: true
  };
}

function saveSettings(settings) {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

// GET /api/settings
router.get('/', requireAuth, (req, res) => {
  res.json(loadSettings());
});

// POST /api/settings
router.post('/', requireAuth, (req, res) => {
  const existing = loadSettings();
  const updated = { ...existing, ...req.body };
  saveSettings(updated);
  res.json({ success: true, settings: updated });
});

// GET /api/settings/status — Check which integrations are configured
router.get('/status', requireAuth, (req, res) => {
  res.json({
    gmail: !!req.session.tokens,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    twilio: !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
    whatsapp: !!(process.env.TWILIO_WHATSAPP_FROM && process.env.WHATSAPP_RECIPIENT),
    googleCalendar: !!req.session.tokens,
    googleDrive: !!req.session.tokens
  });
});

module.exports = router;
