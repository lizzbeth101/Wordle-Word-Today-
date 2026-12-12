import type { APIRoute } from 'astro';
import { getDB, siteToday, getRows, answerUrl, wordUrl, monthUrl, SITE } from '../lib/puzzles';
export const GET: APIRoute = async (ctx) => {
  const db = getDB(ctx), t = siteToday(ctx);
  const rows = await getRows(db, t);
  const urls = new Set<string>(['/', '/yesterday', '/archive', '/starting-words', '/unlimited', '/faq', '/about', '/contact', '/privacy', '/terms', '/wordle-answers-this-week', '/unused-wordle-words']);
  rows.forEach((r) => { urls.add(answerUrl(r.date)); urls.add(wordUrl(r.answer)); urls.add(monthUrl(r.date)); });
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls].map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' } });
};
