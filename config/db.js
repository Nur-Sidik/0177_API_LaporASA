const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'laporasa_db',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql',
    timezone: '+07:00',
    dialectOptions: {
      dateStrings: true,
      typeCast: true,
    },
    logging: false,
    define: {
      freezeTableName: true,
      underscored: true,
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

async function connectDatabase() {
  await sequelize.authenticate();
  console.log(`[DB] Terhubung ke MySQL (${process.env.DB_NAME || 'laporasa_db'})`);
  await sequelize.sync();
  console.log('[DB] Seluruh tabel Sequelize tersinkronisasi.');
}

module.exports = { sequelize, connectDatabase };