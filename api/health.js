import { query } from './db.js';

export default async function handler(req, res) {
  try {
    const result = await query('SELECT NOW() AS now');
    res.status(200).json({ ok: true, db_time: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}
