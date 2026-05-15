const { sequelize } = require('../models');
const seedAdmin = require('../services/adminSeeder');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    const admin = await seedAdmin();
    console.log(`Seeded admin: ${admin.email}`);
  } catch (error) {
    console.error('Failed to seed admin:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
