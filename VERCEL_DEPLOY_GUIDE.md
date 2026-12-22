# Vercel Deployment Guide — NAFTAL SERVICE

The project is now configured for Vercel (React/Vite frontend in `dist/` + bundled Node.js Express API in `api/index.js`).

## 1. Deploy via Vercel Dashboard (Recommended)
1. Push this repository to GitHub (or GitLab / Bitbucket) — make sure `api/index.js` is included in the commit.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel will automatically detect `vercel.json`:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Serverless Function**: `api/index.js` (rebuilt automatically by `scripts/build-vercel.mjs`)
4. Under **Environment Variables**, add:
   - `NAFTAL_AUTH_SECRET` = a random string of at least 32 characters (required so login tokens remain valid across serverless instances).
   - Leave `NAFTAL_DEV_OTP_ECHO` empty (or unset) in production.
5. Click **Deploy**.

## 2. Deploy via CLI
```bash
npm i -g vercel
vercel login
vercel env add NAFTAL_AUTH_SECRET
vercel --prod
```

## Important Notes
- **Data persistence on Vercel**: Without an external database, serverless storage uses `/tmp/naftal-service-data/naftal-store.json`, which resets on cold starts and is not shared across instances. It works out of the box for demos/testing; for permanent production data, connect a hosted MySQL database (Aiven, PlanetScale, Railway, TiDB) or another persistent backend.
- **PHP stack (`xampp-php82/`)**: Excluded via `.vercelignore` because Vercel runs the React + Node.js stack. Keep `xampp-php82/` for local XAMPP deployment.
