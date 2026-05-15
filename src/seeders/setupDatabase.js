const mysql = require('mysql2/promise');
const env = require('../config/env');
const { sequelize } = require('../models');
const seedAdmin = require('../services/adminSeeder');

async function ensureDatabaseExists() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await connection.end();
  }
}

async function main() {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    await sequelize.sync();
    const admin = await seedAdmin();
    console.log(`Database ready. Seeded admin: ${admin.email}`);
  } catch (error) {
    console.error('Failed to set up database:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
