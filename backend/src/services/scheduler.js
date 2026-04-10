const cron = require('node-cron');
const { fetchEmails, trashEmail, markImportant, sendEmail, getUserProfile } = require('./gmail');
const { createCalendarEvent } = require('./calendar');
const { saveSummaryToDrive } = require('./drive');
const { analyzeEmails, generateDailySummary, generateWhatsAppSummary } = require('./claude');
const { sendWhatsAppMessage } = require('./whatsapp');

// In-memory session store (in production use Redis or DB)
let activeSession = null;

function setActiveSession(tokens) {
  activeSession = tokens;
}

function getActiveSession() {
  return activeSession;
}

// Main email processing pipeline
async function processEmails(tokens, settings = {}) {
  console.log('[Scheduler] Starting email processing...');

  const closeContacts = settings.closeContacts || [];
  const autoDeleteSpam = settings.autoDeleteSpam !== false;
  const autoCreateEvents = settings.autoCreateEvents !== false;
  const sendDailySummary = settings.sendDailySummary !== false;

  const actions = { deleted: 0, markedImportant: 0, eventsCreated: 0 };
  const processedEmails = [];

  try {
    // Fetch recent emails
    const emails = await fetchEmails(tokens, { maxResults: 30 });
    if (emails.length === 0) {
      console.log('[Scheduler] No emails to process.');
      return { processedEmails, actions };
    }

    console.log(`[Scheduler] Analyzing ${emails.length} emails with Claude AI...`);

    // Analyze with Claude in batches of 10
    const batchSize = 10;
    const analyses = [];
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize);
      const batchAnalyses = await analyzeEmails(batch, closeContacts, settings);
      analyses.push(...batchAnalyses);
    }

    // Process each email based on analysis
    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];
      const analysis = analyses.find(a => a.id === email.id) || {};
      const processed = { ...email, analysis };
      processedEmails.push(processed);

      // Auto-delete spam
      if (analysis.isSpam && autoDeleteSpam) {
        try {
          await trashEmail(tokens, email.id);
          actions.deleted++;
          console.log(`[Scheduler] Trashed spam: "${email.subject}"`);
        } catch (err) {
          console.error(`[Scheduler] Failed to trash ${email.id}:`, err.message);
        }
      }

      // Mark high-priority as important
      if (analysis.priority === 'high' && !email.isImportant) {
        try {
          await markImportant(tokens, email.id);
          actions.markedImportant++;
        } catch (err) {
          console.error(`[Scheduler] Failed to mark important ${email.id}:`, err.message);
        }
      }

      // Create calendar events
      if (analysis.hasEvent && analysis.eventDetails && autoCreateEvents) {
        try {
          const eventDetails = analysis.eventDetails;
          // Parse date hints - use tomorrow as default if unclear
          const startTime = parseEventTime(eventDetails.dateHint, eventDetails.timeHint) || getDefaultEventTime();
          const endTime = new Date(new Date(startTime).getTime() + 60 * 60 * 1000).toISOString();

          await createCalendarEvent(tokens, {
            title: eventDetails.title || email.subject,
            description: analysis.summary,
            emailSubject: email.subject,
            startTime,
            endTime,
            attendees: eventDetails.attendees || []
          });
          actions.eventsCreated++;
          console.log(`[Scheduler] Created event: "${eventDetails.title}"`);
        } catch (err) {
          console.error(`[Scheduler] Failed to create event:`, err.message);
        }
      }
    }

    return { processedEmails, actions };
  } catch (err) {
    console.error('[Scheduler] Processing error:', err.message);
    return { processedEmails, actions };
  }
}

// Send daily summary email + WhatsApp
async function sendDailySummaryReport(tokens, processedEmails, actions) {
  try {
    const profile = await getUserProfile(tokens);
    const userEmail = profile.emailAddress;

    // Generate HTML summary
    const htmlSummary = await generateDailySummary(processedEmails, actions);
    const whatsappMsg = await generateWhatsAppSummary(processedEmails, actions);

    // Send summary email to self
    await sendEmail(tokens, {
      to: userEmail,
      subject: `📬 Daily Email Report - ${new Date().toLocaleDateString()}`,
      body: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
          ${htmlSummary}
          <hr style="margin:20px 0">
          <p style="color:#888;font-size:12px">Sent by Email Organizer AI</p>
        </div>
      `
    });
    console.log(`[Scheduler] Daily summary email sent to ${userEmail}`);

    // Send WhatsApp notification
    await sendWhatsAppMessage(whatsappMsg);

    // Save to Drive
    const today = new Date().toISOString().split('T')[0];
    try {
      await saveSummaryToDrive(tokens, whatsappMsg, today);
      console.log('[Scheduler] Summary saved to Drive');
    } catch (e) {
      console.error('[Scheduler] Drive save error:', e.message);
    }

  } catch (err) {
    console.error('[Scheduler] Daily summary error:', err.message);
  }
}

// Initialize cron jobs
function init() {
  // Daily email cleanup at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('[Cron] Running daily email cleanup...');
    const tokens = getActiveSession();
    if (!tokens) {
      console.log('[Cron] No active session, skipping.');
      return;
    }

    // Load settings from file
    let settings = {};
    try {
      const fs = require('fs');
      const settingsPath = require('path').join(__dirname, '../../settings.json');
      if (fs.existsSync(settingsPath)) {
        settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
      }
    } catch (e) {}

    const { processedEmails, actions } = await processEmails(tokens, settings);
    await sendDailySummaryReport(tokens, processedEmails, actions);
  }, { timezone: 'Asia/Jerusalem' });

  // Also run at 6:00 PM for end-of-day check
  cron.schedule('0 18 * * *', async () => {
    console.log('[Cron] Running evening email check...');
    const tokens = getActiveSession();
    if (!tokens) return;

    let settings = {};
    try {
      const fs = require('fs');
      const settingsPath = require('path').join(__dirname, '../../settings.json');
      if (fs.existsSync(settingsPath)) {
        settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
      }
    } catch (e) {}

    const { processedEmails, actions } = await processEmails(tokens, settings);

    // Only send WhatsApp for high priority evening check
    const highPriority = processedEmails.filter(e => e.analysis?.priority === 'high' && !e.analysis?.isSpam);
    if (highPriority.length > 0) {
      const { sendWhatsAppMessage } = require('./whatsapp');
      const msg = `🌆 *Evening Email Check*\n\n⚠️ ${highPriority.length} high-priority email(s) need your attention:\n\n${highPriority.slice(0, 3).map(e => `📧 ${e.subject}`).join('\n')}`;
      await sendWhatsAppMessage(msg);
    }
  }, { timezone: 'Asia/Jerusalem' });

  console.log('[Scheduler] Cron jobs initialized (8:00 AM & 6:00 PM daily)');
}

function parseEventTime(dateHint, timeHint) {
  if (!dateHint && !timeHint) return null;

  try {
    const combined = `${dateHint || ''} ${timeHint || ''}`.trim();
    const parsed = new Date(combined);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  } catch (e) {}

  return null;
}

function getDefaultEventTime() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  return tomorrow.toISOString();
}

module.exports = { init, processEmails, sendDailySummaryReport, setActiveSession, getActiveSession };
