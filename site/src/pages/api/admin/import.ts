import type { APIRoute } from 'astro';
import { isAdmin } from '../../../lib/auth';
import { getDB, validatePuzzle, savePuzzle, DIFFICULTIES } from '../../../lib/puzzles';
// Bulk-add history. One row per line:  YYYY-MM-DD, puzzle#, ANSWER, Difficulty
export const POST: APIRoute = async (ctx) => {
  const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (!(await isAdmin(ctx))) return j({ error: 'Not signed in.' }, 401);
  const { text } = (await ctx.request.json().catch(() => ({}))) as { text?: string };
  if (!text) return j({ error: 'Nothing to import.' }, 400);
  const db = getDB(ctx); let added = 0; const problems: string[] = [];
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim() || /^date\b/i.test(line.trim())) continue;
    const [date, puzzle, answer, difficulty] = line.split(',').map((s) => s.trim());
    const diff = DIFFICULTIES.find((d) => d.toLowerCase() === (difficulty || 'Medium').toLowerCase()) ?? difficulty;
    const v = validatePuzzle({ date, puzzle, answer, difficulty: diff });
    if (!v.ok) { problems.push(`Line ${i + 1}: ${v.error}`); continue; }
    const err = await savePuzzle(db, v.value);
    if (err) problems.push(`Line ${i + 1}: ${err}`); else added++;
  }
  return j({ ok: true, added, problems: problems.slice(0, 20), moreProblems: Math.max(0, problems.length - 20) });
};
