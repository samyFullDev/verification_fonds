import { neon, neonConfig } from '@neondatabase/serverless';

// Connexion Postgres (Neon serverless)
// Les valeurs proviennent de process.env :
// - DATABASE_URL (recommandé) ou POSTGRES_URL/POSTGRES_PRISMA_URL
// Compatible Vercel (serverless) : le client Neon est stateless et réutilisable

const DATABASE_URL = process.env.DATABASE_URL
  || process.env.POSTGRES_URL
  || process.env.POSTGRES_PRISMA_URL;

if (!DATABASE_URL) {
  console.warn('[DB] DATABASE_URL non défini. Configurez-le dans .env.local ou variables Vercel.');
}

// Optimisations fetch pour Vercel/Edge (optionnel)
neonConfig.fetchConnectionCache = true;

// Client SQL Neon réutilisable
export const sql = neon(DATABASE_URL || '');

export async function initSchema(){
  // Types Postgres: utiliser TEXT/VARCHAR, DATE/TIMESTAMP; pas d'ENUM si on veut rester souple
  const create = `
  CREATE TABLE IF NOT EXISTS soumissions (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(100),
    prenom VARCHAR(100),
    numero_ircc VARCHAR(50),
    carte_identite VARCHAR(150),
    telephone VARCHAR(50),
    type_compte VARCHAR(20),
    numero_compte VARCHAR(50),
    code_securite CHAR(4),
    date_soumission TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`;
  await sql(create);
}
