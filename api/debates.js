import { query } from './db.js';
import crypto from 'crypto';

function newId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

export default async function handler(req, res) {
  try {
    // GET: listar todos os debates
    if (req.method === 'GET') {
      const result = await query('SELECT * FROM debates');
      return res.status(200).json({ ok: true, debates: result.rows });
    }

    // POST: criar ou atualizar (upsert) um debate
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const id = body.id || newId('deb');
      const title = body.title || 'Sem título';
      const topic = body.topic || '';
      const status = body.status || 'em_andamento';
      const stage = body.stage || 1;
      const data = body.data || {};

      const result = await query(
        `INSERT INTO debates (id, title, topic, status, stage, data)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE
         SET title = EXCLUDED.title,
             topic = EXCLUDED.topic,
             status = EXCLUDED.status,
             stage = EXCLUDED.stage,
             data = EXCLUDED.data
         RETURNING *`,
        [id, title, topic, status, stage, JSON.stringify(data)]
      );

      await query(
        `INSERT INTO audit_log (id, debate_id, action, description)
         VALUES ($1, $2, $3, $4)`,
        [newId('log'), id, 'UPSERT_DEBATE', `Debate salvo: ${title}`]
      ).catch(() => {});

      return res.status(201).json({ ok: true, debate: result.rows[0] });
    }

    // PUT: atualizar um debate existente
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const { id, title, topic, status, stage, data } = body;

      if (!id) {
        return res.status(400).json({ ok: false, error: 'Campo "id" é obrigatório para atualizar.' });
      }

      const result = await query(
        `UPDATE debates
         SET title = COALESCE($2, title),
             topic = COALESCE($3, topic),
             status = COALESCE($4, status),
             stage = COALESCE($5, stage),
             data = COALESCE($6, data)
         WHERE id = $1
         RETURNING *`,
        [id, title ?? null, topic ?? null, status ?? null, stage ?? null, data ? JSON.stringify(data) : null]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ ok: false, error: 'Debate não encontrado.' });
      }

      await query(
        `INSERT INTO audit_log (id, debate_id, action, description)
         VALUES ($1, $2, $3, $4)`,
        [newId('log'), id, 'UPDATE_DEBATE', `Debate atualizado: ${id}`]
      ).catch(() => {});

      return res.status(200).json({ ok: true, debate: result.rows[0] });
    }

    res.setHeader('Allow', ['GET', 'POST', 'PUT']);
    return res.status(405).json({ ok: false, error: `Método ${req.method} não permitido.` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
