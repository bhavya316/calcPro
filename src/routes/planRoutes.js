const express = require('express');
const { createApiClient, getErrorMessage } = require('../lib/apiClient');

const router = express.Router();

function buildPlanPayload(body) {
  return {
    name: body.name,
    code: body.code,
    description: body.description,
    price: body.price,
    currency: body.currency,
    interval: body.interval,
    durationDays: body.durationDays,
    features: body.features || '',
    isActive: body.isActive === 'on',
    sortOrder: body.sortOrder || 0
  };
}

router.get('/', async (req, res) => {
  try {
    const api = createApiClient(req.session.adminToken);
    const response = await api.get('/subscription-plans', {
      params: { includeInactive: true }
    });

    return res.render('plans/index', {
      title: 'Subscription Plans',
      plans: response.data.plans,
      formError: null
    });
  } catch (error) {
    return res.status(500).render('error', {
      title: 'Plans Error',
      message: getErrorMessage(error)
    });
  }
});

router.get('/new', (req, res) => {
  res.render('plans/form', {
    title: 'New Plan',
    action: '/plans',
    plan: {
      name: '',
      code: '',
      description: '',
      price: '0.00',
      currency: 'INR',
      interval: 'monthly',
      durationDays: '',
      features: [],
      isActive: true,
      sortOrder: 0
    },
    formError: null
  });
});

router.post('/', async (req, res) => {
  const plan = buildPlanPayload(req.body);

  try {
    const api = createApiClient(req.session.adminToken);
    await api.post('/subscription-plans', plan);
    return res.redirect('/plans');
  } catch (error) {
    return res.status(400).render('plans/form', {
      title: 'New Plan',
      action: '/plans',
      plan: {
        ...plan,
        features: String(plan.features || '')
          .split(/\r?\n/)
          .filter(Boolean)
      },
      formError: getErrorMessage(error)
    });
  }
});

router.get('/:id/edit', async (req, res) => {
  try {
    const api = createApiClient(req.session.adminToken);
    const response = await api.get(`/subscription-plans/${req.params.id}`);

    return res.render('plans/form', {
      title: 'Edit Plan',
      action: `/plans/${req.params.id}?_method=PUT`,
      plan: response.data.plan,
      formError: null
    });
  } catch (error) {
    return res.status(404).render('error', {
      title: 'Plan Error',
      message: getErrorMessage(error)
    });
  }
});

router.put('/:id', async (req, res) => {
  const plan = buildPlanPayload(req.body);

  try {
    const api = createApiClient(req.session.adminToken);
    await api.put(`/subscription-plans/${req.params.id}`, plan);
    return res.redirect('/plans');
  } catch (error) {
    return res.status(400).render('plans/form', {
      title: 'Edit Plan',
      action: `/plans/${req.params.id}?_method=PUT`,
      plan: {
        id: req.params.id,
        ...plan,
        features: String(plan.features || '')
          .split(/\r?\n/)
          .filter(Boolean)
      },
      formError: getErrorMessage(error)
    });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const api = createApiClient(req.session.adminToken);
    await api.delete(`/subscription-plans/${req.params.id}`);
    return res.redirect('/plans');
  } catch (error) {
    return res.status(400).render('error', {
      title: 'Delete Plan Error',
      message: getErrorMessage(error)
    });
  }
});

module.exports = router;
