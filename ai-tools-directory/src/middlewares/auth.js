/**
 * Authentication middleware
 */

// Check if user is logged in
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  req.flash('error', 'Please log in to continue.');
  return res.redirect('/login?redirect=' + encodeURIComponent(req.originalUrl));
}

// Check if user is admin or editor
function isAdmin(req, res, next) {
  if (req.session && req.session.user) {
    if (req.session.user.role === 'ADMIN' || req.session.user.role === 'EDITOR') {
      return next();
    }
  }
  return res.status(403).render('public/error', {
    title: 'Access Denied',
    message: 'You do not have permission to access this page.',
    statusCode: 403,
  });
}

// Check if user is specifically ADMIN role
function isAdminOnly(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'ADMIN') {
    return next();
  }
  return res.status(403).render('public/error', {
    title: 'Access Denied',
    message: 'Administrator access required.',
    statusCode: 403,
  });
}

// Attach user to res.locals for views
function attachUser(req, res, next) {
  res.locals.currentUser = req.session?.user || null;
  next();
}

module.exports = {
  isAuthenticated,
  isAdmin,
  isAdminOnly,
  attachUser,
};
