const express = require('express');
const router = express.Router();
const { getAuthUrl, getTokensFromCode, revokeAccess } = require('../services/gmail');

// Step 1: Redirect to Google OAuth
router.get('/google', (req, res) => {
  const url = getAuthUrl();
  res.json({ url });
});

// Step 2: Google redirects back with code
router.get('/google/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) {
    return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?error=no_code`);
  }

  try {
    const tokens = await getTokensFromCode(code);
    req.session.tokens = tokens;
    req.session.authenticated = true;
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?auth=success`);
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?error=auth_failed`);
  }
});

// Check auth status
router.get('/status', (req, res) => {
  res.json({
    authenticated: !!req.session.authenticated,
    hasTokens: !!req.session.tokens
  });
});

// Logout / revoke
router.post('/logout', async (req, res) => {
  if (req.session.tokens) {
    try {
      await revokeAccess(req.session.tokens);
    } catch (e) {
      console.error('Revoke error:', e.message);
    }
  }
  req.session.destroy();
  res.json({ success: true });
});

module.exports = router;
