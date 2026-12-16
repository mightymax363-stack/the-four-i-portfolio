/**
 * The Four I - Digital Solutions Studio
 * Zero-dependency local Node.js server providing static hosting, custom 404s,
 * local lead persistence (/api/contact), and privacy-friendly analytics (/api/analytics).
 */

const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const { validateContactPayload, sendContactEmail } = require("./lib/contact-service");

const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const LEADS_FILE = path.join(DATA_DIR, "leads.json");
const ANALYTICS_FILE = path.join(DATA_DIR, "analytics.json");

const BLOCKED_PREFIXES = ["data", "api", "lib", ".git", ".env"];
const BLOCKED_FILES = new Set(["server.js", "package.json", "vercel.json", ".gitignore", ".env.example"]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 32768) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fsp.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJsonFile(filePath, data) {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

async function handleContactPost(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err.message === "Payload too large" ? 413 : 400;
    return sendJson(res, code, { ok: false, error: err.message });
  }

  const validation = validateContactPayload(body);
  if (validation.spam) {
    return sendJson(res, 200, { ok: true, id: "filtered", message: "Received." });
  }
  if (validation.error) {
    return sendJson(res, 400, { ok: false, error: validation.error });
  }

  const { lead } = validation;
  const leads = await readJsonFile(LEADS_FILE, []);
  leads.push(lead);
  await writeJsonFile(LEADS_FILE, leads);

  let emailed = false;
  try {
    const emailResult = await sendContactEmail(lead);
    emailed = emailResult.sent;
  } catch {
    emailed = false;
  }

  return sendJson(res, 201, {
    ok: true,
    id: lead.id,
    emailed,
    savedAt: lead.createdAt,
    message: `Brief logged (${lead.id}). Our studio team will respond shortly.`
  });
}

async function handleAnalyticsPost(req, res) {
  let body;
  try {
    body = await readJsonBody(req, 4096);
  } catch {
    return sendJson(res, 400, { ok: false });
  }

  const event = String(body.event || "page_view").slice(0, 40);
  const label = String(body.label || "/").slice(0, 120);
  const stats = await readJsonFile(ANALYTICS_FILE, { pageViews: {}, events: {} });

  if (event === "page_view") {
    stats.pageViews[label] = (stats.pageViews[label] || 0) + 1;
  } else {
    const key = `${event}:${label}`;
    stats.events[key] = (stats.events[key] || 0) + 1;
  }

  await writeJsonFile(ANALYTICS_FILE, stats);
  return sendJson(res, 200, { ok: true });
}

async function serveStatic(reqPath, res) {
  const cleanPath = reqPath === "/" ? "/index.html" : reqPath;
  const resolved = path.resolve(ROOT_DIR, "." + decodeURIComponent(cleanPath));
  const rel = path.relative(ROOT_DIR, resolved).replace(/\\/g, "/");

  if (
    rel.startsWith("..") ||
    path.isAbsolute(rel) ||
    BLOCKED_FILES.has(rel) ||
    BLOCKED_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(`${prefix}/`))
  ) {
    return serveNotFound(res);
  }

  try {
    const stat = await fsp.stat(resolved);
    if (!stat.isFile()) return serveNotFound(res);

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const isVolatile = ext === ".html" || path.basename(resolved) === "sw.js";
    const cacheControl = isVolatile ? "no-store, no-cache, must-revalidate" : "public, max-age=86400";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": cacheControl
    });
    fs.createReadStream(resolved).pipe(res);
  } catch {
    return serveNotFound(res);
  }
}

async function serveNotFound(res) {
  const notFoundPath = path.join(ROOT_DIR, "404.html");
  try {
    const html = await fsp.readFile(notFoundPath, "utf8");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, service: "the-four-i-studio", runtime: "local" });
  }
  if (req.method === "POST" && url.pathname === "/api/contact") {
    return handleContactPost(req, res);
  }
  if (req.method === "POST" && url.pathname === "/api/analytics") {
    return handleAnalyticsPost(req, res);
  }
  if (req.method === "GET" || req.method === "HEAD") {
    return serveStatic(url.pathname, res);
  }

  res.writeHead(405, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
});

server.listen(PORT, () => {
  console.log(`The Four I studio server running at http://localhost:${PORT}`);
});
