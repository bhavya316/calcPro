const { SubscriptionPlan, User } = require('../models');
const { verifyFirebaseIdToken } = require('../config/firebase');

function extractIdToken(req) {
  const header = req.get('authorization') || '';

  if (header.startsWith('Bearer ')) {
    return header.slice(7);
  }

  return req.body.idToken;
}

async function googleSignIn(req, res, next) {
  try {
    const idToken = extractIdToken(req);

    if (!idToken) {
      return res.status(400).json({ message: 'Firebase ID token is required.' });
    }

    const decodedToken = await verifyFirebaseIdToken(idToken);
    const provider = decodedToken.firebase?.sign_in_provider || 'google.com';

    const [user, created] = await User.findOrCreate({
      where: { firebaseUid: decodedToken.uid },
      defaults: {
        firebaseUid: decodedToken.uid,
        email: decodedToken.email,
        displayName: decodedToken.name,
        photoUrl: decodedToken.picture,
        phoneNumber: decodedToken.phone_number,
        provider,
        lastLoginAt: new Date(),
        metadata: {
          emailVerified: decodedToken.email_verified === true
        }
      }
    });

    if (!created) {
      await user.update({
        email: decodedToken.email || user.email,
        displayName: decodedToken.name || user.displayName,
        photoUrl: decodedToken.picture || user.photoUrl,
        phoneNumber: decodedToken.phone_number || user.phoneNumber,
        provider,
        lastLoginAt: new Date(),
        metadata: {
          ...user.metadata,
          emailVerified: decodedToken.email_verified === true
        }
      });
    }

    const freshUser = await User.findByPk(user.id, {
      include: [
        {
          model: SubscriptionPlan,
          as: 'subscriptionPlan'
        }
      ]
    });

    return res.status(created ? 201 : 200).json({ user: freshUser });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [
        {
          model: SubscriptionPlan,
          as: 'subscriptionPlan'
        }
      ]
    });

    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}

async function appendHistory(req, res, next) {
  try {
    const entry = {
      type: req.body.type || 'event',
      payload: req.body.payload || {},
      createdAt: new Date().toISOString()
    };
    const currentHistory = Array.isArray(req.user.history) ? req.user.history : [];

    await req.user.update({
      history: [entry, ...currentHistory].slice(0, 500)
    });

    return res.status(201).json({ history: req.user.history });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  googleSignIn,
  getMe,
  appendHistory
};
