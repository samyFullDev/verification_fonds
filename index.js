import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { pool, initSchema } from './db.js';

// Charger .env.local en priorité si présent, sinon .env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envLocalPath = path.resolve(__dirname, '.env.local');
const envPath = fs.existsSync(envLocalPath) ? envLocalPath : path.resolve(__dirname, '.env');
dotenv.config({ path: envPath });

const app = express();
app.use(express.json());
app.use(cors()); // même origine conseillée, mais on autorise pour simplicité

// Init DB
initSchema().then(()=>{
  console.log('[DB] Schéma initialisé');
}).catch(err=>{
  console.error('[DB] Erreur init schéma', err);
});

// Utilitaires
const SORT_WHITELIST = new Set(['date_soumission','nom','prenom','numero_ircc','type_compte']);
function parseListQuery(q){
  const page = Math.max(1, parseInt(q.page||'1',10)||1);
  const pageSize = Math.min(1000, Math.max(1, parseInt(q.pageSize||'10',10)||10));
  const sortKey = SORT_WHITELIST.has(q.sortKey) ? q.sortKey : 'date_soumission';
  const sortDir = (q.sortDir==='asc'?'asc':'desc');
  const filter = {
    name: (q.q||'').trim().toLowerCase(),
    provider: (q.provider||'').trim(),
    from: (q.from||'').trim(),
    to: (q.to||'').trim()
  };
  return { page, pageSize, sortKey, sortDir, filter };
}

// POST /api/submissions : créer un enregistrement
app.post('/api/submissions', async (req, res) => {
  try {
    const {
      nom, prenom, numero_ircc, carte_identite, telephone,
      type_compte, numero_compte, code_securite
    } = req.body || {};

    if(!nom || !prenom || !numero_ircc || !carte_identite || !telephone || !type_compte || !numero_compte){
      return res.status(400).json({ ok:false, error:'Champs requis manquants' });
    }

    // Requête préparée (mysql2/promise avec placeholders nommés)
    const sql = `INSERT INTO soumissions
      (nom, prenom, numero_ircc, carte_identite, telephone, type_compte, numero_compte, code_securite)
      VALUES (:nom, :prenom, :numero_ircc, :carte_identite, :telephone, :type_compte, :numero_compte, :code_securite)`;

    await pool.query(sql, { nom, prenom, numero_ircc, carte_identite, telephone, type_compte, numero_compte, code_securite });
    res.json({ ok:true });
  } catch (e) {
    console.error('POST /api/submissions error', e);
    res.status(500).json({ ok:false, error:'Erreur serveur' });
  }
});

// GET /api/submissions : liste paginée/triée/filtrée
app.get('/api/submissions', async (req, res) => {
  try {
    const { page, pageSize, sortKey, sortDir, filter } = parseListQuery(req.query);

    const where = [];
    const params = {};

    if(filter.name){
      where.push('(LOWER(nom) LIKE :name OR LOWER(prenom) LIKE :name)');
      params.name = `%${filter.name}%`;
    }
    if(filter.provider){
      where.push('type_compte = :provider');
      params.provider = filter.provider;
    }
    if(filter.from){
      where.push('date_soumission >= :from');
      params.from = new Date(filter.from);
    }
    if(filter.to){
      const toDate = new Date(filter.to + 'T23:59:59');
      where.push('date_soumission <= :to');
      params.to = toDate;
    }

    const whereSql = where.length ? ('WHERE ' + where.join(' AND ')) : '';

    const [[{ cnt }]] = await pool.query(`SELECT COUNT(*) as cnt FROM soumissions ${whereSql}`, params);

    const offset = (page-1)*pageSize;
    const [rows] = await pool.query(
      `SELECT * FROM soumissions ${whereSql} ORDER BY ${sortKey} ${sortDir} LIMIT :limit OFFSET :offset`,
      { ...params, limit: pageSize, offset }
    );

    res.json({ ok: true, rows, total: cnt, page, pageSize, pages: Math.max(1, Math.ceil(cnt/pageSize)) });
  } catch (e) {
    console.error('GET /api/submissions error', e);
    res.status(500).json({ ok:false, error:'Erreur serveur' });
  }
});

// DELETE /api/submissions/:id
app.delete('/api/submissions/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await pool.query('DELETE FROM soumissions WHERE id = :id', { id });
    res.json({ ok:true });
  } catch (e) {
    console.error('DELETE /api/submissions/:id error', e);
    res.status(500).json({ ok:false, error:'Erreur serveur' });
  }
});

// Servir les fichiers statiques du site
const siteRoot = path.resolve(__dirname, '..');
app.use(express.static(siteRoot));

const PORT = Number(process.env.PORT||3000);
const HOST = process.env.HOST||'0.0.0.0';
app.listen(PORT, HOST, ()=>{
  console.log(`Server running on http://${HOST}:${PORT}`);
});
