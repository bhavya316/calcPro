const { SubscriptionPlan } = require('../models');

function normalizePlanPayload(payload) {
  const features =
    typeof payload.features === 'string'
      ? payload.features
          .split(/\r?\n/)
          .map((feature) => feature.trim())
          .filter(Boolean)
      : payload.features;

  return {
    name: payload.name,
    code: typeof payload.code === 'string' ? payload.code.trim().toLowerCase() : payload.code,
    description: payload.description || null,
    price: payload.price,
    currency: (payload.currency || 'INR').toUpperCase(),
    interval: payload.interval || 'monthly',
    durationDays: payload.durationDays === '' ? null : payload.durationDays,
    features: Array.isArray(features) ? features : [],
    isActive:
      payload.isActive === undefined
        ? true
        : payload.isActive === true || payload.isActive === 'true' || payload.isActive === 'on',
    sortOrder: payload.sortOrder || 0,
    metadata: payload.metadata || {}
  };
}

async function listPlans(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const where = includeInactive ? {} : { isActive: true };
    const plans = await SubscriptionPlan.findAll({
      where,
      order: [
        ['sortOrder', 'ASC'],
        ['createdAt', 'DESC']
      ]
    });

    return res.json({ plans });
  } catch (error) {
    return next(error);
  }
}

async function listActivePlans(req, res, next) {
  try {
    const plans = await SubscriptionPlan.findAll({
      where: { isActive: true },
      order: [
        ['sortOrder', 'ASC'],
        ['createdAt', 'DESC']
      ]
    });

    return res.json({ plans });
  } catch (error) {
    return next(error);
  }
}

async function getPlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.findByPk(req.params.id);

    if (!plan) {
      return res.status(404).json({ message: 'Subscription plan not found.' });
    }

    return res.json({ plan });
  } catch (error) {
    return next(error);
  }
}

async function createPlan(req, res, next) {
  try {
    const payload = normalizePlanPayload(req.body);

    if (!payload.name || !payload.code || payload.price === undefined) {
      return res.status(400).json({ message: 'Name, code and price are required.' });
    }

    const plan = await SubscriptionPlan.create(payload);
    return res.status(201).json({ plan });
  } catch (error) {
    return next(error);
  }
}

async function updatePlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.findByPk(req.params.id);

    if (!plan) {
      return res.status(404).json({ message: 'Subscription plan not found.' });
    }

    await plan.update(normalizePlanPayload(req.body));
    return res.json({ plan });
  } catch (error) {
    return next(error);
  }
}

async function deletePlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.findByPk(req.params.id);

    if (!plan) {
      return res.status(404).json({ message: 'Subscription plan not found.' });
    }

    await plan.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listPlans,
  listActivePlans,
  getPlan,
  createPlan,
  updatePlan,
  deletePlan
};
