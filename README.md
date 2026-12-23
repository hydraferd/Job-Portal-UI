# Job Portal UI (Angular 18 + Netlify)

Standalone Angular 18 + Angular Material frontend for the **Job Portal** backend.

## Features
- **Dashboard**: Overall tracking KPIs and company-wise openings & match ratios.
- **New Today & Jobs**: Filterable job lists (`All`, `Matched`, `Below threshold`, `Matched India MNCs`), **Profile vs Resume ATS** scores, skill match/missing chips, **Saved Jobs** bookmarks, and India-filtered LinkedIn referral links.
- **USA GCCs in India & Global / India MNCs**: Dedicated regional hubs with clickable KPI chips, instant auto-filters, and `Experience (Low to High)` sorting.
- **Profile & Profile Keywords**: Manage target roles, skills, locations, freshness window, and inspect per-skill job coverage & missing suggestions.
- **Resume & ATS Dashboard**: Upload Overleaf `.tex` or `.pdf` resumes, inspect ATS KPIs & charts (`Matched`, `Strong Fits 75%+`, `USA GCCs`, `Matched India MNCs`, `All Recent`), stage missing keywords into exact Overleaf categories, and download `FIRSTNAME_LASTNAME_DEVELOPER.tex` or compiled `.pdf` (auto-deleted after download).
- **Scheduler & Logs**: Trigger manual discovery runs (`5` companies concurrently) and inspect concise failure-only error logs.
- **Light & Dark Mode**: Persistent toolbar toggle (`jp-theme` in `localStorage`).

## API Environments
- **Local development** (`src/environments/environment.ts` + `proxy.conf.json`): configured for `https://job-portal-backend-poec.onrender.com`.
- **Production** (`src/environments/environment.prod.ts`): configured for `https://job-portal-backend-poec.onrender.com`.

## Local Development

```bash
npm install
npm start
```

Open `http://localhost:4200`.

## Deploy to Netlify

1. Push this folder to your UI GitHub repository.
2. Connect the repository in Netlify (`netlify.toml` is preconfigured):
   - **Build command**: `npm run build`
   - **Publish directory**: `dist/job-portal-ui`
