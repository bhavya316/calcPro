const { User } = require('../models');
const { verifyFirebaseIdToken } = require('../config/firebase');

async function mobileAuth(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Firebase ID token is required.' });
    }

    const decodedToken = await verifyFirebaseIdToken(token);
    const user = await User.findOne({ where: { firebaseUid: decodedToken.uid } });

    if (!user) {
      return res.status(401).json({ message: 'User has not signed in yet.' });
    }

    req.firebaseUser = decodedToken;
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid Firebase ID token.' });
  }
}

module.exports = mobileAuth;
