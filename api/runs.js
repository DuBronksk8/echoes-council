import { query } from './db.js';
import crypto from 'crypto';

function newId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

export default async function handler(req, res) {
  try {
    // GET: listar execuções (opcionalmente filtradas por debate_id)
    if (req.method === 'GET') {
      const { debate_id } = req.query || {};

      if (debate_id) {
        const result = await query(
          'SELECT * FROM runs WHERE debate_id = $1 ORDER BY created_at ASC',
          [debate_id]
        );
        return res.status(200).json({ ok: true, runs: result.rows });
      }

      const result = await query(
        'SELECT * FROM runs ORDER BY created_at DESC'
      );
      return res.status(200).json({ ok: true, runs: result.rows });
    }

    // POST: criar uma nova execução/etapa
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const id = body.id || newId('run');
      const { debate_id, stage, model, input, output, status } = body;

      if (!debate_id) {
        return res.status(400).json({ ok: false, error: 'Campo "debate_id" é obrigatório.' });
      }

      const result = await query(
        `INSERT INTO runs (id, debate_id, stage, model, input, output, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          id,
          debate_id,
          stage ?? 1,
          model ?? 'unknown',
          input ? JSON.stringify(input) : '{}',
          output ? JSON.stringify(output) : '{}',
          status ?? 'concluido',
        ]
      );

      await query(
        `INSERT INTO audit_log (id, debate_id, action, description)
         VALUES ($1, $2, $3, $4)`,
        [newId('log'), debate_id, 'CREATE_RUN', `Execução registada na etapa ${stage ?? 1}`]
      );

      return res.status(201).json({ ok: true, run: result.rows[0] });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ ok: false, error: `Método ${req.method} não permitido.` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
