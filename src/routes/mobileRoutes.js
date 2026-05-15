const express = require('express');
const mobileAuth = require('../middleware/mobileAuth');
const mobileAuthController = require('../controllers/mobileAuthController');
const subscriptionPlanController = require('../controllers/subscriptionPlanController');

const router = express.Router();

router.post('/auth/google', mobileAuthController.googleSignIn);
router.get('/me', mobileAuth, mobileAuthController.getMe);
router.post('/me/history', mobileAuth, mobileAuthController.appendHistory);
router.get('/plans', subscriptionPlanController.listActivePlans);

module.exports = router;
