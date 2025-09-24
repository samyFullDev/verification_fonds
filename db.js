import mysql from 'mysql2/promise';

const {
  MYSQL_HOST = 'localhost',
  MYSQL_PORT = 3306,
  MYSQL_USER = 'root',
  MYSQL_PASSWORD = '',
  MYSQL_DATABASE = 'verification_fonds'
} = process.env;

export const pool = mysql.createPool({
  host: MYSQL_HOST,
  port: Number(MYSQL_PORT),
  user: MYSQL_USER,
  password: MYSQL_PASSWORD,
  database: MYSQL_DATABASE,
  connectionLimit: 10,
  namedPlaceholders: true
});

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
