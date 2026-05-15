const express = require('express');
const { createApiClient, getErrorMessage } = require('../lib/apiClient');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const api = createApiClient(req.session.adminToken);
    const [usersResponse, plansResponse] = await Promise.all([
      api.get('/users', {
        params: {
          q: req.query.q,
          subscription: req.query.subscription || 'all',
          planId: req.query.planId,
          page: req.query.page || 1,
          limit: 20
        }
      }),
      api.get('/subscription-plans', { params: { includeInactive: true } })
    ]);

    return res.render('users/index', {
      title: 'Users',
      users: usersResponse.data.users,
      pagination: usersResponse.data.pagination,
      stats: usersResponse.data.stats,
      plans: plansResponse.data.plans,
      filters: {
        q: req.query.q || '',
        subscription: req.query.subscription || 'all',
        planId: req.query.planId || ''
      }
    });
  } catch (error) {
    return res.status(500).render('error', {
      title: 'Users Error',
      message: getErrorMessage(error)
    });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const api = createApiClient(req.session.adminToken);
    const response = await api.get(`/users/${req.params.id}`);

    return res.render('users/show', {
      title: response.data.user.email,
      user: response.data.user
    });
  } catch (error) {
    return res.status(404).render('error', {
      title: 'User Error',
      message: getErrorMessage(error)
    });
  }
});

module.exports = router;
