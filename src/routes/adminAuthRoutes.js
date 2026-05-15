const express = require('express');
const adminAuth = require('../middleware/adminAuth');
const adminAuthController = require('../controllers/adminAuthController');

const router = express.Router();

router.post('/login', adminAuthController.login);
router.get('/me', adminAuth, adminAuthController.me);

module.exports = router;
