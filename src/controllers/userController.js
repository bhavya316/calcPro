const { Op } = require('sequelize');
const { User, SubscriptionPlan } = require('../models');

function buildUserWhere(query) {
  const where = {};

  if (query.q) {
    const like = `%${query.q.trim()}%`;
    where[Op.or] = [
      { email: { [Op.like]: like } },
      { displayName: { [Op.like]: like } },
      { firebaseUid: { [Op.like]: like } }
    ];
  }

  if (query.subscription === 'subscribed') {
    where.subscriptionStatus = { [Op.in]: ['trial', 'active'] };
  } else if (query.subscription === 'unsubscribed') {
    where.subscriptionStatus = 'none';
  } else if (query.subscription && query.subscription !== 'all') {
    where.subscriptionStatus = query.subscription;
  }

  if (query.planId) {
    where.subscriptionPlanId = query.planId;
  }

  return where;
}

async function listUsers(req, res, next) {
  try {
    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Math.max(Number(req.query.limit || 20), 1), 100);
    const offset = (page - 1) * limit;
    const where = buildUserWhere(req.query);

    const [result, totalUsers, subscribedUsers] = await Promise.all([
      User.findAndCountAll({
        where,
        include: [
          {
            model: SubscriptionPlan,
            as: 'subscriptionPlan',
            attributes: ['id', 'name', 'code', 'price', 'currency', 'interval']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit,
        offset
      }),
      User.count(),
      User.count({
        where: {
          subscriptionStatus: { [Op.in]: ['trial', 'active'] }
        }
      })
    ]);

    return res.json({
      users: result.rows,
      pagination: {
        total: result.count,
        page,
        limit,
        pages: Math.ceil(result.count / limit) || 1
      },
      stats: {
        totalUsers,
        subscribedUsers,
        unsubscribedUsers: totalUsers - subscribedUsers
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function getUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [
        {
          model: SubscriptionPlan,
          as: 'subscriptionPlan'
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listUsers,
  getUser
};
