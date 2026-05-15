const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true
    },
    firebaseUid: {
      type: DataTypes.STRING(128),
      allowNull: false,
      unique: true
    },
    email: {
      type: DataTypes.STRING(180),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    displayName: {
      type: DataTypes.STRING(160),
      allowNull: true
    },
    photoUrl: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    phoneNumber: {
      type: DataTypes.STRING(40),
      allowNull: true
    },
    provider: {
      type: DataTypes.STRING(60),
      allowNull: false,
      defaultValue: 'google'
    },
    subscriptionPlanId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true
    },
    subscriptionStatus: {
      type: DataTypes.ENUM('none', 'trial', 'active', 'expired', 'cancelled'),
      allowNull: false,
      defaultValue: 'none'
    },
    subscriptionStartedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    subscriptionEndsAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    lastLoginAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    profile: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {}
    },
    history: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: []
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {}
    }
  },
  {
    tableName: 'users',
    indexes: [
      { fields: ['firebase_uid'], unique: true },
      { fields: ['email'], unique: true },
      { fields: ['subscription_status'] },
      { fields: ['subscription_plan_id'] },
      { fields: ['last_login_at'] }
    ]
  }
);

module.exports = User;
