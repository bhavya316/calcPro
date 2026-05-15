const express = require('express');
const adminAuth = require('../middleware/adminAuth');
const subscriptionPlanController = require('../controllers/subscriptionPlanController');

const router = express.Router();

router.use(adminAuth);
router.get('/', subscriptionPlanController.listPlans);
router.get('/:id', subscriptionPlanController.getPlan);
router.post('/', subscriptionPlanController.createPlan);
router.put('/:id', subscriptionPlanController.updatePlan);
router.delete('/:id', subscriptionPlanController.deletePlan);

module.exports = router;
