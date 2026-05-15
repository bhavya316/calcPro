const sequelize = require('../config/database');
const SubscriptionPlan = require('./SubscriptionPlan');
const User = require('./User');
const Admin = require('./Admin');

SubscriptionPlan.hasMany(User, {
  foreignKey: 'subscriptionPlanId',
  as: 'users',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE'
});

User.belongsTo(SubscriptionPlan, {
  foreignKey: 'subscriptionPlanId',
  as: 'subscriptionPlan'
});

module.exports = {
  sequelize,
  SubscriptionPlan,
  User,
  Admin
};
