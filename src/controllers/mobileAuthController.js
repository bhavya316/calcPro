const { Op, col, fn, where } = require('sequelize');
const { SubscriptionPlan, User } = require('../models');
const { verifyFirebaseIdToken } = require('../config/firebase');
const razorpayService = require('../services/razorpayService');

function extractIdToken(req) {
  const header = req.get('authorization') || '';

  if (header.startsWith('Bearer ')) {
    return header.slice(7);
  }

  return req.body.idToken;
}

async function findActivePlanByCode(planCode) {
  const normalizedPlanCode = typeof planCode === 'string' ? planCode.trim().toLowerCase() : '';
  if (!normalizedPlanCode) return null;

  return SubscriptionPlan.findOne({
    where: {
      [Op.and]: [
        where(fn('LOWER', col('code')), normalizedPlanCode),
        { isActive: true }
      ]
    }
  });
}

function getPlanDurationDays(plan) {
  if (plan.durationDays) return Number(plan.durationDays);
  if (plan.interval === 'yearly') return 365;
  if (plan.interval === 'lifetime') return 36500;
  return 30;
}

async function updateUserSubscription({ user, plan, source, endsAt, metadata }) {
  await user.update({
    subscriptionPlanId: plan.id,
    subscriptionStatus: 'active',
    subscriptionStartedAt: new Date(),
    subscriptionEndsAt: endsAt,
    metadata: {
      ...(user.metadata || {}),
      lastPurchaseSource: source || 'unknown',
      lastPurchasedAt: new Date().toISOString(),
      ...metadata
    }
  });

  return User.findByPk(user.id, {
    include: [{ model: SubscriptionPlan, as: 'subscriptionPlan' }]
  });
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

/**
 * POST /api/mobile/me/subscribe
 *
 * Records a subscription purchase against the authenticated user.
 *
 * Body:
 *   planCode      {string}  - The plan's unique code (e.g. "monthly", "yearly")
 *   endsAt        {string}  - ISO-8601 date when the subscription expires
 *   source        {string}  - Purchase source, e.g. "google_play", "app_store", "mock_debug"
 *
 * The endpoint looks up the plan by code, then sets:
 *   subscriptionPlanId, subscriptionStatus = 'active',
 *   subscriptionStartedAt, subscriptionEndsAt
 */
async function subscribe(req, res, next) {
  try {
    const { planCode, endsAt, source } = req.body;
    const normalizedPlanCode = typeof planCode === 'string' ? planCode.trim().toLowerCase() : '';

    if (!normalizedPlanCode) {
      return res.status(400).json({ message: 'planCode is required.' });
    }

    if (!endsAt) {
      return res.status(400).json({ message: 'endsAt is required.' });
    }

    const endsAtDate = new Date(endsAt);
    if (isNaN(endsAtDate.getTime())) {
      return res.status(400).json({ message: 'endsAt must be a valid ISO-8601 date string.' });
    }

    // Look up the plan by normalized code so app labels/case variants still sync.
    const plan = await findActivePlanByCode(normalizedPlanCode);
    if (!plan) {
      return res.status(404).json({ message: `No active plan found with code "${normalizedPlanCode}".` });
    }

    const freshUser = await updateUserSubscription({
      user: req.user,
      plan,
      source,
      endsAt: endsAtDate
    });

    return res.status(200).json({ user: freshUser });
  } catch (error) {
    return next(error);
  }
}

async function initiateSubscriptionPayment(req, res, next) {
  try {
    const { planCode } = req.body;
    const plan = await findActivePlanByCode(planCode);

    if (!plan) {
      return res.status(404).json({ message: `No active plan found with code "${planCode}".` });
    }

    const price = Number(plan.price);
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ message: 'Plan price must be greater than zero.' });
    }

    const amountInPaise = Math.round(price * 100);
    const razorpayOrder = await razorpayService.createOrder({
      amountInPaise,
      currency: plan.currency || 'INR',
      receipt: `calc_sub_${req.user.id}_${Date.now()}`,
      notes: {
        userId: String(req.user.id),
        planId: String(plan.id),
        planCode: plan.code,
        type: 'calculator_subscription'
      }
    });

    return res.status(200).json({
      order: {
        razorpayOrderId: razorpayOrder.id,
        amount: price,
        amountInPaise,
        currency: plan.currency || 'INR',
        keyId: razorpayService.keyId,
        planCode: plan.code,
        planName: plan.name,
        durationDays: getPlanDurationDays(plan)
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function verifySubscriptionPayment(req, res, next) {
  try {
    const {
      planCode,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature
    } = req.body;

    if (!planCode || !razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
      return res.status(400).json({ message: 'Missing required payment fields.' });
    }

    const verified = razorpayService.verifySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    });

    if (!verified) {
      return res.status(400).json({ message: 'Payment signature verification failed.' });
    }

    const lastPaymentId = req.user.metadata?.lastRazorpayPaymentId;
    if (lastPaymentId === razorpayPaymentId && req.user.subscriptionStatus === 'active') {
      const freshUser = await User.findByPk(req.user.id, {
        include: [{ model: SubscriptionPlan, as: 'subscriptionPlan' }]
      });
      return res.status(200).json({ user: freshUser, payment: { alreadyProcessed: true } });
    }

    const plan = await findActivePlanByCode(planCode);
    if (!plan) {
      return res.status(404).json({ message: `No active plan found with code "${planCode}".` });
    }

    let payment = {};
    try {
      payment = await razorpayService.fetchPayment(razorpayPaymentId);
    } catch (error) {
      payment = {
        method: 'razorpay',
        status: 'signature_verified',
        fetchError: error.message
      };
    }

    if (payment.order_id && payment.order_id !== razorpayOrderId) {
      return res.status(400).json({ message: 'Payment order mismatch.' });
    }

    const endsAt = new Date();
    endsAt.setDate(endsAt.getDate() + getPlanDurationDays(plan));

    const freshUser = await updateUserSubscription({
      user: req.user,
      plan,
      source: 'razorpay',
      endsAt,
      metadata: {
        lastRazorpayOrderId: razorpayOrderId,
        lastRazorpayPaymentId: razorpayPaymentId,
        lastPaymentMethod: payment.method || 'razorpay',
        lastPaymentStatus: payment.status || 'authorized',
        lastPaymentAmount: payment.amount ? Number(payment.amount) / 100 : Number(plan.price),
        lastPaymentCurrency: payment.currency || plan.currency || 'INR',
        lastPaymentFetchError: payment.fetchError || null
      }
    });

    return res.status(200).json({
      user: freshUser,
      payment: {
        razorpayPaymentId,
        razorpayOrderId,
        method: payment.method || 'razorpay',
        status: payment.status || 'authorized'
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/mobile/me/unsubscribe
 *
 * Marks the authenticated user's subscription as cancelled.
 */
async function unsubscribe(req, res, next) {
  try {
    await req.user.update({
      subscriptionStatus: 'cancelled',
      metadata: {
        ...(req.user.metadata || {}),
        cancelledAt: new Date().toISOString()
      }
    });

    return res.status(200).json({ message: 'Subscription cancelled.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  googleSignIn,
  getMe,
  appendHistory,
  subscribe,
  initiateSubscriptionPayment,
  verifySubscriptionPayment,
  unsubscribe
};
