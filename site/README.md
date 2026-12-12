# Wordle Word Today — Astro + Cloudflare Pages + D1

Server-rendered Astro on Cloudflare Pages. All puzzle data lives in D1, so **Publish in /admin is live instantly — no rebuild**.

## One-time setup
```bash
npm install
npx wrangler d1 create wordle-db          # copy the database_id into wrangler.toml
npm run db:init                           # creates tables (remote)
npm run db:seed                           # seeds the answer pool + the 7 answers from the old homepage
```
Then in Cloudflare: Pages -> Create project -> connect your GitHub repo.
- Build command: `npm run build`   Output directory: `dist`
- Settings -> Bindings -> D1 database: variable `DB` -> `wordle-db`
- Settings -> Variables and Secrets -> add secret `ADMIN_PASSWORD` (your admin password)
- Optional variable `SITE_TZ` (default `America/New_York`): the timezone that decides when "today" rolls over.

## Local development
```bash
cp .dev.vars.example .dev.vars            # set ADMIN_PASSWORD
npm run db:init:local && npm run db:seed:local
npm run build && npm run preview          # http://localhost:8788
```

## How it works
- Today / Yesterday = the two newest puzzles dated on or before "today" (site timezone). Publishing a new day rolls the old Today into Yesterday automatically. Future-dated puzzles stay hidden (and 404) until their date.
- Archive, per-answer, per-word, per-month, this-week, unused-words and sitemap are generated from D1 on request.
- Unused words = `word_pool` (original Wordle answer list) minus every published answer. Publishing adds the answer to the pool if missing.
- /admin also has edit/delete for past days and a bulk import (`YYYY-MM-DD, puzzle#, ANSWER, Difficulty`).
- About/Contact/Privacy/Terms/Starting Words text lives in `src/data/pages/*.json`, converted directly from your Word files.
