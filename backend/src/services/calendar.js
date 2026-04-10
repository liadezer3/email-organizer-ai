const { google } = require('googleapis');
const { getAuthClient } = require('./gmail');

// Create a calendar event from extracted email data
async function createCalendarEvent(tokens, eventData) {
  const auth = getAuthClient(tokens);
  const calendar = google.calendar({ version: 'v3', auth });

  const event = {
    summary: eventData.title,
    description: `Auto-created from email: ${eventData.emailSubject}\n\n${eventData.description || ''}`,
    start: {
      dateTime: eventData.startTime,
      timeZone: eventData.timezone || 'Asia/Jerusalem'
    },
    end: {
      dateTime: eventData.endTime,
      timeZone: eventData.timezone || 'Asia/Jerusalem'
    },
    attendees: eventData.attendees?.map(email => ({ email })) || [],
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 60 },
        { method: 'popup', minutes: 30 }
      ]
    }
  };

  const res = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: event,
    sendUpdates: 'all'
  });

  return res.data;
}

// List upcoming events
async function listUpcomingEvents(tokens, maxResults = 10) {
  const auth = getAuthClient(tokens);
  const calendar = google.calendar({ version: 'v3', auth });

  const now = new Date().toISOString();
  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: now,
    maxResults,
    singleEvents: true,
    orderBy: 'startTime'
  });

  return res.data.items || [];
}

module.exports = { createCalendarEvent, listUpcomingEvents };
