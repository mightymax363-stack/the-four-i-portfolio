# The Four I — Digital Solutions Studio

**Tagline:** Chaos Meets Passion  
**Built by:** 4 Passionate College Students — `lingeshwar.T` (Engineering), `yogeshwaran.G` (AI Systems), `pranesh.S` (Growth), and `mohith.S` (Product)

## Folder Structure

```text
the four i/
├── index.html            # Main studio landing page
├── about.html            # Studio story & principles
├── services.html         # 5 core services + starter packages
├── founders.html         # Co-founder profiles
├── contact.html          # Project brief form, call slot picker & direct contact
├── 404.html              # Custom error page
├── api/
│   ├── contact.js        # Vercel serverless contact form handler
│   ├── analytics.js      # Vercel serverless analytics beacon handler
│   └── health.js         # Vercel serverless health check
├── lib/
│   └── contact-service.js # Shared validation & Resend email helper
├── server.js             # Local Node.js dev server (saves leads locally in data/)
├── vercel.json           # Vercel headers & rewrites
├── package.json          # Project metadata & Node >= 18 engine
├── .env.example          # Environment variable template
├── .gitignore            # Git ignore rules
├── .vercelignore         # Excludes local-only files from Vercel static upload
├── sw.js                 # Static asset cache service worker
├── sitemap.xml           # Search engine sitemap
├── robots.txt            # Search crawler rules
└── assets/
    ├── css/
    │   └── style.css
    ├── js/
    │   └── script.js
    └── images/
        ├── logo.svg
        └── the-four-i-logo.jpg
```

## Deploy to Vercel (Recommended)

1. Push this folder to GitHub (or deploy directly with `npx vercel` from `E:\the four i`).
2. In **Vercel -> Project Settings -> Environment Variables**, add:
   - `RESEND_API_KEY` — your free API key from https://resend.com
   - `RESEND_FROM` *(optional)* — e.g. `The Four I Studio <onboarding@resend.dev>`
   - `STUDIO_INBOX` *(optional)* — defaults to `thefouri404@gmail.com`
3. Deploy — Vercel serves the static site via CDN and runs `/api/contact`, `/api/analytics`, and `/api/health` automatically as serverless functions.
   - *(Optional)* Enable **Vercel Web Analytics** in your Vercel project dashboard for full traffic insights.

## Run Locally

```bash
npm run local
```

Open http://localhost:8080. Local form submissions save to `data/leads.json` and analytics counts save to `data/analytics.json`.

## Contact
- **Phone / WhatsApp:** +91 9080996671
- **Email:** thefouri404@gmail.com
