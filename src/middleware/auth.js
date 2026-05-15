function requireAuth(req, res, next) {
  if (!req.session.adminToken) {
    return res.redirect('/login');
  }

  return next();
}

function redirectIfAuthed(req, res, next) {
  if (req.session.adminToken) {
    return res.redirect('/');
  }

  return next();
}

function attachLocals(req, res, next) {
  res.locals.admin = req.session.admin || null;
  res.locals.currentPath = req.path;
  res.locals.formError = null;
  return next();
}

module.exports = {
  requireAuth,
  redirectIfAuthed,
  attachLocals
};
