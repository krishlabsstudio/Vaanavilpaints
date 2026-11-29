# Vaanavil Paints website

React + Vite (Netlify) · FastAPI (Render) · MySQL-compatible database. Code was written but **not built, run or tested**.

## Local setup
```
cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
cp .env.example .env   # fill DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD (first start creates the admin), SMTP_* if OTP is ON
uvicorn app.main:app --reload --port 8000
cd ../frontend && npm install && npm run dev   # http://localhost:5173 ; admin at /admin
```
Tables are created and seeded (products, prices, colour ideas, Poolangulam page) on first start.

## Deploy
1. **Database**: create a MySQL-compatible DB; put the SQLAlchemy URL (`mysql+pymysql://…`) in `DATABASE_URL`.
2. **Render**: new Web Service from `render.yaml` (root `backend`). Set every variable marked `sync: false`. Free tier sleeps after inactivity (cold starts). Local `/uploads` is ephemeral on Render – configure Cloudinary for permanent images.
3. **Netlify**: base `frontend`, build `npm run build`, publish `dist`. Edit `netlify.toml` and replace `YOUR-RENDER-SERVICE` with your Render service name (it proxies `/api`, `/sitemap.xml`, `/robots.txt`, `/uploads`).
4. Admin → Settings & SEO: set the canonical base URL (your domain), then verify sitemap at `/sitemap.xml`.

## Search Console steps
Add property → paste the verification code in Admin → Settings → Global SEO (Google Search Console code) → Verify → submit `https://YOURDOMAIN/sitemap.xml` → watch Pages/Performance reports. Same for Bing Webmaster Tools. GA4: enter the `G-…` ID (optional). Google Business Profile is verified on Google's side (postcard/phone); nothing here connects it automatically.

## Known limitations
- SPA: meta tags/JSON-LD are set in the browser (Google renders JS, other crawlers/social previews may not). For true server-side rendering/prerendering add a prerender step later.
- Unknown URLs return HTTP 200 with a "not found" page; admin redirects are client-side (use `netlify.toml` for real 301s).
- Tamil UI exists for core navigation/pages only; articles/locations can be added in Tamil via admin. No machine translation used.
- Schema is created with `create_all` (no Alembic yet). In-memory rate limiting is per process.
