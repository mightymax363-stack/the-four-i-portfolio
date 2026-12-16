/**
 * Vercel Serverless Function: POST /api/contact
 * Validates brief submission, filters honeypot spam, and forwards via Resend.
 */

const { validateContactPayload, sendContactEmail } = require("../lib/contact-service");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid JSON body." });
  }

  const validation = validateContactPayload(body);
  if (validation.spam) {
    return res.status(200).json({ ok: true, id: "filtered", message: "Received." });
  }
  if (validation.error) {
    return res.status(400).json({ ok: false, error: validation.error });
  }

  const { lead } = validation;

  try {
    const emailResult = await sendContactEmail(lead);
    if (emailResult.configured && !emailResult.sent) {
      return res.status(502).json({
        ok: false,
        error: emailResult.error || "Email delivery service temporarily unavailable. Please use WhatsApp or direct email below."
      });
    }

    return res.status(201).json({
      ok: true,
      id: lead.id,
      emailed: emailResult.sent,
      savedAt: lead.createdAt,
      message: emailResult.sent
        ? `Brief delivered (${lead.id})! We will reply shortly.`
        : `Brief received (${lead.id})! Use WhatsApp or Email below for instant response.`
    });
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Could not reach email service. Please connect via WhatsApp or Email below."
    });
  }
};
