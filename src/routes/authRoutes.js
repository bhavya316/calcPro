const express = require('express');
const { createApiClient, getErrorMessage } = require('../lib/apiClient');
const { redirectIfAuthed } = require('../middleware/auth');

const router = express.Router();

router.get('/login', redirectIfAuthed, (req, res) => {
  res.render('login', {
    title: 'Admin Login',
    formError: null
  });
});

router.post('/login', redirectIfAuthed, async (req, res) => {
  try {
    const api = createApiClient();
    const response = await api.post('/auth/login', {
      email: req.body.email,
      password: req.body.password
    });

    req.session.adminToken = response.data.token;
    req.session.admin = response.data.admin;

    return res.redirect('/');
  } catch (error) {
    return res.status(401).render('login', {
      title: 'Admin Login',
      formError: getErrorMessage(error)
    });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;
