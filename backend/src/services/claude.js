const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Analyze a batch of emails: classify spam, priority, color, events
async function analyzeEmails(emails, closeContacts = [], settings = {}) {
  if (!emails || emails.length === 0) return [];

  const contactList = closeContacts.join(', ') || 'none specified';

  const emailsJson = emails.map(e => ({
    id: e.id,
    subject: e.subject,
    from: e.from,
    snippet: e.snippet,
    body: e.body?.substring(0, 500) || ''
  }));

  const prompt = `You are an intelligent email organizer. Analyze these emails and return a JSON array.

CLOSE CONTACTS (color them YELLOW): ${contactList}

For each email, determine:
1. "isSpam": true/false — Is it spam, phishing, or unwanted marketing?
2. "priority": "high" | "medium" | "low" — How urgent/important is it?
3. "color":
   - "yellow" if from a close contact
   - "blue" if it's a newsletter, marketing, or subscription email
   - "red" if urgent/action required
   - "green" if it's a positive notification (order confirmed, payment received, etc.)
   - "gray" for general/low-priority
4. "category": "personal" | "work" | "newsletter" | "spam" | "finance" | "social" | "notification" | "calendar"
5. "hasEvent": true/false — Does it mention a meeting, appointment, or event?
6. "eventDetails": if hasEvent=true, extract: { title, dateHint, timeHint, location, attendees[] }
7. "summary": A 1-sentence summary of what the email is about
8. "action": What should be done: "delete" | "archive" | "keep" | "reply" | "review"
9. "importantReason": If priority=high, explain why in one sentence

Emails to analyze:
${JSON.stringify(emailsJson, null, 2)}

Return ONLY a valid JSON array, no markdown, no explanation. Example format:
[{"id":"abc","isSpam":false,"priority":"high","color":"yellow","category":"personal","hasEvent":false,"eventDetails":null,"summary":"Alice needs help with the project deadline.","action":"reply","importantReason":"Direct request from a close contact requiring action"}]`;

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 4096,
      thinking: { type: 'adaptive' },
      messages: [{ role: 'user', content: prompt }]
    });

    const text = response.content.find(b => b.type === 'text')?.text || '[]';

    // Extract JSON from response
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return emails.map(e => defaultAnalysis(e));

    const analyses = JSON.parse(jsonMatch[0]);
    return analyses;
  } catch (err) {
    console.error('Claude analysis error:', err.message);
    return emails.map(e => defaultAnalysis(e));
  }
}

function defaultAnalysis(email) {
  return {
    id: email.id,
    isSpam: false,
    priority: 'low',
    color: 'gray',
    category: 'general',
    hasEvent: false,
    eventDetails: null,
    summary: email.snippet || '(No summary available)',
    action: 'keep',
    importantReason: null
  };
}

// Generate a daily summary report
async function generateDailySummary(processedEmails, actions) {
  const stats = {
    total: processedEmails.length,
    spamDeleted: actions.deleted || 0,
    markedImportant: actions.markedImportant || 0,
    eventsCreated: actions.eventsCreated || 0,
    highPriority: processedEmails.filter(e => e.analysis?.priority === 'high').length
  };

  const highPriorityEmails = processedEmails
    .filter(e => e.analysis?.priority === 'high')
    .slice(0, 5)
    .map(e => `- "${e.subject}" from ${e.from}: ${e.analysis?.summary}`);

  const prompt = `Generate a friendly, concise daily email summary report in HTML format.

Statistics:
- Total emails processed: ${stats.total}
- Spam/junk deleted: ${stats.spamDeleted}
- Marked as important: ${stats.markedImportant}
- Calendar events created: ${stats.eventsCreated}
- High priority emails: ${stats.highPriority}

High priority emails needing attention:
${highPriorityEmails.join('\n') || '- None'}

Write an HTML email body (not full HTML page, just the content section) that:
1. Has a clear header "Daily Email Report - ${new Date().toLocaleDateString()}"
2. Shows a summary table with the statistics above
3. Lists high priority emails with brief descriptions
4. Ends with a motivating closing sentence
5. Uses a clean, professional style with inline CSS

Keep it concise and scannable.`;

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }]
    });

    return response.content.find(b => b.type === 'text')?.text || generateFallbackSummary(stats);
  } catch (err) {
    console.error('Summary generation error:', err.message);
    return generateFallbackSummary(stats);
  }
}

// Generate WhatsApp-friendly text summary
async function generateWhatsAppSummary(processedEmails, actions) {
  const stats = {
    total: processedEmails.length,
    spamDeleted: actions.deleted || 0,
    highPriority: processedEmails.filter(e => e.analysis?.priority === 'high').length,
    eventsCreated: actions.eventsCreated || 0
  };

  const highPriority = processedEmails
    .filter(e => e.analysis?.priority === 'high')
    .slice(0, 3)
    .map(e => `• ${e.subject}: ${e.analysis?.summary}`);

  const prompt = `Write a brief WhatsApp message summary of email activity. Keep it under 200 words.
Use emojis appropriately. Be friendly and concise.

Stats: ${stats.total} emails processed, ${stats.spamDeleted} spam deleted, ${stats.highPriority} high priority, ${stats.eventsCreated} calendar events created.

High priority: ${highPriority.join(', ') || 'none'}

Start with "📬 Daily Email Report:" and end with a brief note about what needs attention today.`;

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }]
    });

    return response.content.find(b => b.type === 'text')?.text || generateFallbackWhatsApp(stats);
  } catch (err) {
    console.error('WhatsApp summary error:', err.message);
    return generateFallbackWhatsApp(stats);
  }
}

function generateFallbackSummary(stats) {
  return `
    <h2>Daily Email Report - ${new Date().toLocaleDateString()}</h2>
    <table style="border-collapse:collapse;width:100%">
      <tr><td style="padding:8px;border:1px solid #ddd">Total Processed</td><td style="padding:8px;border:1px solid #ddd">${stats.total}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd">Spam Deleted</td><td style="padding:8px;border:1px solid #ddd">${stats.spamDeleted}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd">Marked Important</td><td style="padding:8px;border:1px solid #ddd">${stats.markedImportant}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd">Events Created</td><td style="padding:8px;border:1px solid #ddd">${stats.eventsCreated}</td></tr>
    </table>
  `;
}

function generateFallbackWhatsApp(stats) {
  return `📬 Daily Email Report:\n✅ ${stats.total} emails processed\n🗑️ ${stats.spamDeleted} spam deleted\n⚠️ ${stats.highPriority} need your attention\n📅 ${stats.eventsCreated} events created`;
}

module.exports = { analyzeEmails, generateDailySummary, generateWhatsAppSummary };
