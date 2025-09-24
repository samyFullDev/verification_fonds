import mysql from 'mysql2/promise';

// Connexion MySQL (mysql2/promise) – compatible serverless (Vercel)
// Les valeurs proviennent de process.env : DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
// (fallback possible sur MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE)

const {
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASSWORD,
  DB_NAME,
  MYSQL_HOST,
  MYSQL_PORT,
  MYSQL_USER,
  MYSQL_PASSWORD,
  MYSQL_DATABASE
} = process.env;

const host = DB_HOST || MYSQL_HOST || 'localhost';
const port = Number(DB_PORT || MYSQL_PORT || 3306);
const user = DB_USER || MYSQL_USER || 'root';
const password = DB_PASSWORD || MYSQL_PASSWORD || '';
const database = DB_NAME || MYSQL_DATABASE || 'verification_fonds';

// En environnement serverless (Vercel), on réutilise le pool entre invocations
// pour éviter d'ouvrir trop de connexions.
const cached = globalThis.__mysqlPool;
if (!cached) {
  globalThis.__mysqlPool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    namedPlaceholders: true
  });
}

export const pool = globalThis.__mysqlPool;

export async function initSchema(){
  const createTable = `
    CREATE TABLE IF NOT EXISTS soumissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100),
      prenom VARCHAR(100),
      numero_ircc VARCHAR(50),
      carte_identite VARCHAR(150),
      telephone VARCHAR(50),
      type_compte ENUM('OrangeMoney','MoovMoney','WaveMoney','AirtelMoney'),
      numero_compte VARCHAR(50),
      code_securite CHAR(4),
      date_soumission TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  const conn = await pool.getConnection();
  try {
    await conn.query(createTable);
  } finally {
    conn.release();
  }
}
