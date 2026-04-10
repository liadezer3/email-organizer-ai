const { google } = require('googleapis');

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
];

function createOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/api/auth/google/callback'
  );
}

function getAuthUrl() {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent'
  });
}

async function getTokensFromCode(code) {
  const oauth2Client = createOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

async function revokeAccess(tokens) {
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(tokens);
  await oauth2Client.revokeCredentials();
}

function getAuthClient(tokens) {
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(tokens);
  return oauth2Client;
}

// Fetch emails from Gmail
async function fetchEmails(tokens, options = {}) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });

  const { maxResults = 50, query = '', labelIds = ['INBOX'] } = options;

  const listRes = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    q: query,
    labelIds
  });

  const messages = listRes.data.messages || [];
  if (messages.length === 0) return [];

  const emailDetails = await Promise.all(
    messages.map(msg => getEmailDetails(gmail, msg.id))
  );

  return emailDetails.filter(Boolean);
}

async function getEmailDetails(gmail, messageId) {
  try {
    const res = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full'
    });

    const msg = res.data;
    const headers = msg.payload?.headers || [];

    const getHeader = (name) =>
      headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    // Extract body
    let body = '';
    const extractBody = (parts) => {
      if (!parts) return;
      for (const part of parts) {
        if (part.mimeType === 'text/plain' && part.body?.data) {
          body += Buffer.from(part.body.data, 'base64').toString('utf-8');
        } else if (part.parts) {
          extractBody(part.parts);
        }
      }
    };

    if (msg.payload?.body?.data) {
      body = Buffer.from(msg.payload.body.data, 'base64').toString('utf-8');
    } else {
      extractBody(msg.payload?.parts);
    }

    return {
      id: msg.id,
      threadId: msg.threadId,
      subject: getHeader('Subject') || '(No Subject)',
      from: getHeader('From'),
      to: getHeader('To'),
      date: getHeader('Date'),
      snippet: msg.snippet || '',
      body: body.substring(0, 2000), // Limit body size
      labels: msg.labelIds || [],
      isRead: !msg.labelIds?.includes('UNREAD'),
      isImportant: msg.labelIds?.includes('IMPORTANT'),
      isStarred: msg.labelIds?.includes('STARRED')
    };
  } catch (err) {
    console.error(`Error fetching email ${messageId}:`, err.message);
    return null;
  }
}

// Delete (trash) an email
async function trashEmail(tokens, messageId) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });
  await gmail.users.messages.trash({ userId: 'me', id: messageId });
}

// Permanently delete an email
async function deleteEmail(tokens, messageId) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });
  await gmail.users.messages.delete({ userId: 'me', id: messageId });
}

// Mark email as important
async function markImportant(tokens, messageId) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });
  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: {
      addLabelIds: ['IMPORTANT', 'STARRED']
    }
  });
}

// Mark email as read
async function markRead(tokens, messageId) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });
  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: {
      removeLabelIds: ['UNREAD']
    }
  });
}

// Add label to email
async function addLabel(tokens, messageId, labelName) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });

  // Get or create label
  const labelsRes = await gmail.users.labels.list({ userId: 'me' });
  let label = labelsRes.data.labels?.find(l => l.name === labelName);

  if (!label) {
    const createRes = await gmail.users.labels.create({
      userId: 'me',
      requestBody: { name: labelName }
    });
    label = createRes.data;
  }

  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: { addLabelIds: [label.id] }
  });
}

// Send email (for daily summary)
async function sendEmail(tokens, { to, subject, body }) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });

  const message = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=utf-8',
    '',
    body
  ].join('\n');

  const encodedMessage = Buffer.from(message)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw: encodedMessage }
  });
}

// Get user profile (email address)
async function getUserProfile(tokens) {
  const auth = getAuthClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });
  const res = await gmail.users.getProfile({ userId: 'me' });
  return res.data;
}

module.exports = {
  getAuthUrl,
  getTokensFromCode,
  revokeAccess,
  getAuthClient,
  fetchEmails,
  trashEmail,
  deleteEmail,
  markImportant,
  markRead,
  addLabel,
  sendEmail,
  getUserProfile
};
