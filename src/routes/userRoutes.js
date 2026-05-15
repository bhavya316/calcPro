const express = require('express');
const adminAuth = require('../middleware/adminAuth');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/', adminAuth, userController.listUsers);
router.get('/:id', adminAuth, userController.getUser);

module.exports = router;
