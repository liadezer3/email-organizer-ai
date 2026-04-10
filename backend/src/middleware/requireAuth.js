function requireAuth(req, res, next) {
  if (!req.session.authenticated || !req.session.tokens) {
    return res.status(401).json({ error: 'Not authenticated. Please connect your Google account.' });
  }
  next();
}

module.exports = requireAuth;
