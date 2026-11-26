import { neon } from '@neondatabase/serverless';

const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const nicknamePattern = /^[\p{L}\p{M}\p{N} _-]{2,20}$/u;
const bodyLimit = 2048;

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function readRun(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json') || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(body + decoder.decode());
    const nickname = typeof data?.nickname === 'string' ? data.nickname.normalize('NFC').trim() : '';
    if (!nicknamePattern.test(nickname) || typeof data?.runId !== 'string' || !uuid.test(data.runId)
        || !Number.isInteger(data.score) || data.score < 1 || data.score > 1000000) return null;
    return { runId: data.runId, nickname, score: data.score };
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export default {
  async fetch(request) {
    if (!['GET', 'POST'].includes(request.method)) {
      return json({ error: 'Metode tidak didukung.' }, 405, { Allow: 'GET, POST' });
    }
    if (!process.env.DATABASE_URL) return json({ error: 'Papan skor online belum diaktifkan.' }, 503);

    const run = request.method === 'POST' ? await readRun(request) : null;
    if (request.method === 'POST' && !run) return json({ error: 'Data skor tidak valid.' }, 400);

    try {
      const sql = neon(process.env.DATABASE_URL);
      if (run) {
        await sql`INSERT INTO leaderboard_runs (run_id, nickname, score)
          VALUES (${run.runId}, ${run.nickname}, ${run.score}) ON CONFLICT (run_id) DO NOTHING`;
        return json({ saved: true }, 201);
      }
      const entries = await sql`SELECT nickname, score FROM leaderboard_runs
        ORDER BY score DESC, created_at ASC, run_id ASC LIMIT 10`;
      return json({ entries });
    } catch {
      return json({ error: 'Papan skor sedang tidak tersedia.' }, 503);
    }
  },
};
