# Wordle Word Today — Astro + Cloudflare Pages (no database)

All answers live in ONE file: `src/data/answers.json`. Every page (Today, Yesterday, Archive, This Week,
per-answer, per-word, per-month, Unused Words, sitemap) is generated from it at build time.

## Publishing
`/admin` (password only) edits `answers.json` by committing it to your GitHub repo. Cloudflare Pages sees the
commit and redeploys (about 1-2 minutes). Today/Yesterday/Archive roll automatically on each deploy:
"Today" = newest entry dated on or before the build date (site timezone); Yesterday = the one before it.
Entries dated in the future stay hidden until the first deploy on/after that date.
You can also edit `answers.json` by hand and push — same result.

## Deploy
1. Push this project to GitHub. In Cloudflare: Workers & Pages -> Create -> Pages -> connect the repo.
   Build command `npm run build`, output directory `dist`.
2. Settings -> Variables and Secrets (Production):
   - `ADMIN_PASSWORD`  your admin password (secret)
   - `GITHUB_TOKEN`    fine-grained token, only this repo, permission "Contents: Read and write" (secret)
   - `GITHUB_REPO`     `owner/repo`
   - `GITHUB_BRANCH`   branch Cloudflare deploys (default `main`)
   - `SITE_TZ`         optional, default `America/New_York`: decides when "today" rolls over
3. Optional: a daily Cloudflare Pages "Deploy hook" triggered by a cron service so scheduled (future-dated) entries go live on their date even if you don't publish that day.

## Local
```bash
npm install
npm run dev        # static pages work immediately; for /admin copy .env.example to .env and fill it in
npm run build
```
Only `/api/admin` and `/admin/preview` run on demand; everything else is static HTML.
Unlimited uses `public/words.json` (random word, never reads answers.json). The same file is the pool for the Unused Words page.

## Scheduling (GMT+3)
In /admin choose "Publish immediately" or "Schedule for a specific time (GMT+3)". Each entry stores `publish_at` (UTC) in answers.json.
An entry is hidden everywhere (pages, archive, sitemap) until its time has passed at build time.
To make scheduled entries appear on time, copy `.github/workflows/scheduled-publish.yml` to the repo root and set:
- GitHub repo variable `SITE_URL` (e.g. https://wordleword.today); optional variable `ANSWERS_PATH` if not `site/src/data/answers.json`
- GitHub repo secret `CF_DEPLOY_HOOK` = a Cloudflare Pages deploy hook URL (Pages -> Settings -> Builds -> Deploy hooks)
The workflow runs every 5 minutes and only triggers a deploy when a scheduled time has passed since the live site was built (it reads /build.json).
