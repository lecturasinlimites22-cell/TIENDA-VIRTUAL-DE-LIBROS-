import 'dotenv/config';
import mysql from 'mysql2/promise';

// Se crea una función para aceptar conexiones simultáneas.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || process.env.DB_DATABASE || 'libreria',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

export default pool;
