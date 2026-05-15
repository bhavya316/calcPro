const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { Admin } = require('../models');

async function adminAuth(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Admin token is required.' });
    }

    const payload = jwt.verify(token, env.jwt.secret);
    const admin = await Admin.findByPk(payload.adminId, {
      attributes: ['id', 'name', 'email', 'role', 'isActive']
    });

    if (!admin || !admin.isActive) {
      return res.status(401).json({ message: 'Admin is not active.' });
    }

    req.admin = admin;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired admin token.' });
  }
}

module.exports = adminAuth;
