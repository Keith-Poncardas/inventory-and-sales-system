const path = require('path');
const knex = require('knex');
// Always load .env from server/ root regardless of CWD
// __dirname = server/src/db  →  ../../.env = server/.env
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const db = knex({
  client: 'pg',
  connection: {
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  },
  pool: { min: 0, max: 10 },
});

module.exports = db;
