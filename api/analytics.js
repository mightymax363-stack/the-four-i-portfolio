/**
 * Vercel Serverless Function: POST /api/analytics
 * Accepts cookie-free page view and CTA click beacons cleanly.
 */

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  return res.status(200).json({ ok: true });
};
