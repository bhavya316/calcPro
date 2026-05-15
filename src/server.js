const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');
const seedAdmin = require('./services/adminSeeder');

async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    await seedAdmin();

    app.listen(env.port, () => {
      console.log(`Calculator backend listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start backend:', error);
    process.exit(1);
  }
}

startServer();
