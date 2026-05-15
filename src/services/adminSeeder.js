const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { Admin } = require('../models');

async function seedAdmin() {
  const existingAdmin = await Admin.findOne({
    where: { email: env.adminSeed.email }
  });

  const passwordHash = await bcrypt.hash(env.adminSeed.password, 12);

  if (existingAdmin) {
    await existingAdmin.update({
      name: existingAdmin.name || env.adminSeed.name,
      passwordHash,
      isActive: true
    });
    return existingAdmin;
  }

  return Admin.create({
    name: env.adminSeed.name,
    email: env.adminSeed.email,
    passwordHash,
    role: 'super_admin',
    isActive: true
  });
}

module.exports = seedAdmin;
