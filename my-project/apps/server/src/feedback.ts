// Playtest feedback from the site. Stored as plain text for the operator to read; nothing is shown back to players.
import { ApiError } from './bets';
import { pool } from './db';

const text = (v: unknown, name: string, max: number, min = 0): string | null => {
  if (v === undefined || v === null || v === '') {
    if (min > 0) throw new ApiError(400, `${name} is required`);
    return null;
  }
  if (typeof v !== 'string') throw new ApiError(400, `${name} must be text`);
  const s = v.trim();
  if (s.length < min) throw new ApiError(400, `${name} must be at least ${min} characters`);
  if (s.length > max) throw new ApiError(400, `${name} must be at most ${max} characters`);
  return s || null;
};

export async function saveFeedback(body: { message?: unknown; contact?: unknown; address?: unknown; page?: unknown }) {
  const message = text(body.message, 'message', 2000, 5)!;
  const contact = text(body.contact, 'contact', 200);
  const address = text(body.address, 'address', 200);
  const page = text(body.page, 'page', 40);
  await pool.query('insert into feedback (message, contact, address, page) values ($1, $2, $3, $4)', [message, contact, address, page]);
  return { ok: true };
}
