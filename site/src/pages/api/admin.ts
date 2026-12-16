import type { APIRoute } from 'astro';
import { passwordOk, loadAnswers, saveAnswers, clashes, validatePuzzle } from '../../lib/admin';
import { DIFFICULTIES, todayIn } from '../../lib/puzzles';
import { env } from '../../lib/admin';
export const prerender = false;
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async (ctx) => {
  let b: any; try { b = await ctx.request.json(); } catch { return j({ error: 'Bad request.' }, 400); }
  if (!env(ctx).ADMIN_PASSWORD) return j({ error: 'ADMIN_PASSWORD is not set in Cloudflare Pages yet.' }, 500);
  if (!passwordOk(ctx, b.password)) { await new Promise((r) => setTimeout(r, 600)); return j({ error: 'Wrong password.' }, 401); }
  try {
    const tz = env(ctx).SITE_TZ || 'America/New_York';
    if (b.op === 'ping') return j({ ok: true });
    const { list, sha } = await loadAnswers(ctx);
    if (b.op === 'list') return j({ ok: true, list: list.slice().sort((a, c) => (a.date < c.date ? 1 : -1)), today: todayIn(tz), now: new Date().toISOString() });

    if (b.op === 'upsert') {
      const orig = typeof b.originalDate === 'string' && b.originalDate ? b.originalDate : undefined;
      const prev = orig ? list.find((x) => x.date === orig) : undefined;
      const pz = { ...(b.puzzle || {}) };
      // Go-live: 'now' = immediately, 'schedule' = at publish_at (sent as an ISO UTC time), 'keep' = unchanged
      if (b.mode === 'now') pz.publish_at = new Date().toISOString();
      else if (b.mode === 'schedule') { if (!pz.publish_at) return j({ error: 'Pick a date and time to schedule.' }, 400); }
      else pz.publish_at = prev?.publish_at ?? '';
      const v = validatePuzzle(pz);
      if (!v.ok) return j({ error: v.error }, 400);
      const err = clashes(list, v.value, orig); if (err) return j({ error: err }, 409);
      if (orig && !list.some((x) => x.date === orig)) return j({ error: 'The entry you were editing no longer exists.' }, 404);
      const next = orig ? list.map((x) => (x.date === orig ? v.value : x)) : [...list, v.value];
      await saveAnswers(ctx, next, sha, `Admin: ${b.mode === 'schedule' ? 'schedule' : orig ? 'update' : 'publish'} puzzle #${v.value.puzzle} (${v.value.date})${b.mode === 'schedule' ? ' for ' + v.value.publish_at : ''}`);
      return j({ ok: true });
    }
    if (b.op === 'delete') {
      if (!list.some((x) => x.date === b.date)) return j({ error: 'No entry for that date.' }, 404);
      await saveAnswers(ctx, list.filter((x) => x.date !== b.date), sha, `Admin: delete entry ${b.date}`);
      return j({ ok: true });
    }
    if (b.op === 'import') {                                       // lines: YYYY-MM-DD, puzzle#, ANSWER, Difficulty
      let cur = list.slice(); let added = 0; const problems: string[] = [];
      String(b.text || '').split(/\r?\n/).forEach((line, i) => {
        if (!line.trim() || /^date\b/i.test(line.trim())) return;
        const [date, puzzle, answer, difficulty] = line.split(',').map((s) => s.trim());
        const diff = DIFFICULTIES.find((d) => d.toLowerCase() === (difficulty || 'Medium').toLowerCase()) ?? difficulty;
        const v = validatePuzzle({ date, puzzle, answer, difficulty: diff });
        if (!v.ok) return void problems.push(`Line ${i + 1}: ${v.error}`);
        const err = clashes(cur, v.value); if (err) return void problems.push(`Line ${i + 1}: ${err}`);
        cur.push(v.value); added++;
      });
      if (added) await saveAnswers(ctx, cur, sha, `Admin: import ${added} past answer(s)`);
      return j({ ok: true, added, problems: problems.slice(0, 20), more: Math.max(0, problems.length - 20) });
    }
    return j({ error: 'Unknown action.' }, 400);
  } catch (e: any) { return j({ error: e?.message || 'Something went wrong.' }, 500); }
};
