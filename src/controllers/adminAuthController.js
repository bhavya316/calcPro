const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { Admin } = require('../models');

function buildAdminPayload(admin) {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role
  };
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const admin = await Admin.findOne({ where: { email } });

    if (!admin || !admin.isActive) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash);

    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    await admin.update({ lastLoginAt: new Date() });

    const token = jwt.sign(
      {
        adminId: admin.id,
        email: admin.email,
        role: admin.role
      },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );

    return res.json({
      token,
      admin: buildAdminPayload(admin)
    });
  } catch (error) {
    return next(error);
  }
}

function me(req, res) {
  return res.json({ admin: buildAdminPayload(req.admin) });
}

module.exports = {
  login,
  me
};
