/**
 * Shared contact brief validation and Resend email delivery helper
 * used by both local server.js and Vercel serverless api/contact.js.
 */

const crypto = require("node:crypto");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates and normalizes an incoming contact brief payload.
 * Returns { spam: true } when the hidden honeypot field is filled,
 * { error: string } on invalid input, or { lead } on success.
 */
function validateContactPayload(rawBody) {
  const body = rawBody && typeof rawBody === "object" ? rawBody : {};

  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return { spam: true };
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const service = String(body.service || "Website Development").trim();
  const packageName = String(body.packageName || "").trim();
  const callSlot = String(body.callSlot || "").trim();
  const message = String(body.message || "").trim();

  if (!name) {
    return { error: "Name is required." };
  }
  if (!EMAIL_RE.test(email)) {
    return { error: "Valid email address is required." };
  }
  if (message.length < 8) {
    return { error: "Please share at least 8 characters about your project." };
  }

  return {
    lead: {
      id: `FI-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      name,
      email,
      service,
      packageName,
      callSlot,
      message,
      createdAt: new Date().toISOString()
    }
  };
}

/**
 * Forwards a validated lead via Resend when RESEND_API_KEY is configured.
 * Returns { sent: boolean, configured: boolean }.
 */
async function sendContactEmail(lead) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, configured: false };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || "The Four I Studio <onboarding@resend.dev>",
      to: [process.env.STUDIO_INBOX || "thefouri404@gmail.com"],
      reply_to: lead.email,
      subject: `[The Four I Inquiry] ${lead.service} - ${lead.name}`,
      text: [
        `Reference: ${lead.id}`,
        `Name: ${lead.name}`,
        `Email: ${lead.email}`,
        `Service: ${lead.service}`,
        lead.packageName ? `Package: ${lead.packageName}` : null,
        lead.callSlot ? `Preferred Call Slot: ${lead.callSlot}` : null,
        "",
        "Project Brief:",
        lead.message
      ]
        .filter(Boolean)
        .join("\n")
    })
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    return {
      sent: false,
      configured: true,
      error: errBody.message || `Resend returned status ${response.status}`
    };
  }

  return { sent: true, configured: true };
}

module.exports = {
  validateContactPayload,
  sendContactEmail
};
