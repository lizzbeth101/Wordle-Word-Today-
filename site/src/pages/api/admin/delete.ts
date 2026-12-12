import type { APIRoute } from 'astro';
import { isAdmin } from '../../../lib/auth';
import { getDB } from '../../../lib/puzzles';
export const POST: APIRoute = async (ctx) => {
  const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (!(await isAdmin(ctx))) return j({ error: 'Not signed in.' }, 401);
  const { date } = (await ctx.request.json().catch(() => ({}))) as { date?: string };
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return j({ error: 'Bad date.' }, 400);
  await getDB(ctx).prepare('DELETE FROM puzzles WHERE date = ?').bind(date).run();
  return j({ ok: true });
};
