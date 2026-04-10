const { google } = require('googleapis');
const { getAuthClient } = require('./gmail');

// Save daily summary report to Google Drive
async function saveSummaryToDrive(tokens, summaryText, date) {
  const auth = getAuthClient(tokens);
  const drive = google.drive({ version: 'v3', auth });
  const { Readable } = require('stream');

  const fileName = `Email Summary - ${date}.txt`;
  const content = summaryText;

  const stream = Readable.from([content]);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      mimeType: 'text/plain',
      parents: [] // Root folder; you can specify a folder ID here
    },
    media: {
      mimeType: 'text/plain',
      body: stream
    }
  });

  return res.data;
}

// Create a folder for email summaries (idempotent)
async function getOrCreateSummaryFolder(tokens) {
  const auth = getAuthClient(tokens);
  const drive = google.drive({ version: 'v3', auth });

  const folderName = 'Email Organizer Summaries';

  // Check if folder exists
  const res = await drive.files.list({
    q: `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: 'files(id, name)'
  });

  if (res.data.files?.length > 0) {
    return res.data.files[0].id;
  }

  // Create folder
  const folder = await drive.files.create({
    requestBody: {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    }
  });

  return folder.data.id;
}

module.exports = { saveSummaryToDrive, getOrCreateSummaryFolder };
