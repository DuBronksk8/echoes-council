import { query } from './db.js';
import crypto from 'crypto';

function newId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

export default async function handler(req, res) {
  try {
    // GET: listar todas as versões do cânone
    if (req.method === 'GET') {
      const result = await query('SELECT * FROM canon_versions');
      return res.status(200).json({ ok: true, versions: result.rows });
    }

    // POST: publicar uma nova versão do cânone
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const id = body.id || newId('canon');
      const { debate_id, version, title, content, status } = body;

      const result = await query(
        `INSERT INTO canon_versions (id, debate_id, version, title, content, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          id,
          debate_id ?? null,
          version ?? '1.0',
          title ?? 'Sem título',
          content ? (typeof content === 'string' ? content : JSON.stringify(content)) : '',
          status ?? 'publicado',
        ]
      );

      return res.status(201).json({ ok: true, canon: result.rows[0] });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ ok: false, error: `Método ${req.method} não permitido.` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
