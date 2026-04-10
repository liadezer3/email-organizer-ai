const twilio = require('twilio');

function getTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    throw new Error('Twilio credentials not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env');
  }

  return twilio(accountSid, authToken);
}

// Send WhatsApp message via Twilio
async function sendWhatsAppMessage(message) {
  const from = process.env.TWILIO_WHATSAPP_FROM; // e.g., 'whatsapp:+14155238886'
  const to = process.env.WHATSAPP_RECIPIENT;     // e.g., 'whatsapp:+972XXXXXXXXX'

  if (!from || !to) {
    console.warn('WhatsApp not configured: missing TWILIO_WHATSAPP_FROM or WHATSAPP_RECIPIENT');
    return null;
  }

  try {
    const client = getTwilioClient();
    const result = await client.messages.create({
      from,
      to,
      body: message
    });
    console.log(`WhatsApp sent: ${result.sid}`);
    return result;
  } catch (err) {
    console.error('WhatsApp send error:', err.message);
    return null;
  }
}

// Send urgent alert for high-priority email
async function sendUrgentAlert(email, analysis) {
  const message = `🚨 *Urgent Email Alert*\n\n📧 From: ${email.from}\n📌 Subject: ${email.subject}\n💬 ${analysis.summary}\n\n${analysis.importantReason || ''}\n\nCheck your inbox now!`;
  return sendWhatsAppMessage(message);
}

module.exports = { sendWhatsAppMessage, sendUrgentAlert };
