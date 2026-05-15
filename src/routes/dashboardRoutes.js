const express = require('express');
const { createApiClient, getErrorMessage } = require('../lib/apiClient');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const api = createApiClient(req.session.adminToken);
    const [usersResponse, plansResponse] = await Promise.all([
      api.get('/users', { params: { limit: 5 } }),
      api.get('/subscription-plans', { params: { includeInactive: true } })
    ]);

    return res.render('dashboard', {
      title: 'Dashboard',
      users: usersResponse.data.users,
      stats: usersResponse.data.stats,
      plans: plansResponse.data.plans
    });
  } catch (error) {
    return res.status(500).render('error', {
      title: 'Dashboard Error',
      message: getErrorMessage(error)
    });
  }
});

module.exports = router;
