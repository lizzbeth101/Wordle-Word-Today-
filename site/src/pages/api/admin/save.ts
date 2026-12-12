import type { APIRoute } from 'astro';
import { isAdmin } from '../../../lib/auth';
import { getDB, validatePuzzle, savePuzzle } from '../../../lib/puzzles';
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
export const POST: APIRoute = async (ctx) => {
  if (!(await isAdmin(ctx))) return json({ error: 'Not signed in.' }, 401);
  let body: any; try { body = await ctx.request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const v = validatePuzzle(body);
  if (!v.ok) return json({ error: v.error }, 400);
  const err = await savePuzzle(getDB(ctx), v.value, typeof body.originalDate === 'string' && body.originalDate ? body.originalDate : undefined);
  if (err) return json({ error: err }, 409);
  return json({ ok: true, date: v.value.date, answer: v.value.answer });
};
