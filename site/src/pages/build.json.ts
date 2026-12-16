import type { APIRoute } from 'astro';
import { buildTime } from '../lib/puzzles';
// Written at build time. The scheduled-publish workflow compares it with answers.json to know when a redeploy is due.
export const GET: APIRoute = () => new Response(JSON.stringify({ builtAt: buildTime() }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
