/**
 * Auth Controller - Login, Register, Logout
 */
const authService = require('../services/authService');
const SeoHelper = require('../utils/seo');

exports.showLogin = (req, res) => {
  res.locals.seo = SeoHelper.meta({ title: 'Log In', canonical: '/login', noindex: true });
  res.render('public/login', { redirect: req.query.redirect || '/' });
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      req.flash('error', 'Please provide email and password.');
      return res.redirect('/login');
    }
    const user = await authService.login({ email, password });
    req.session.user = user;
    req.flash('success', 'Welcome back!');
    res.redirect(req.body.redirect || '/');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/login');
  }
};

exports.showRegister = (req, res) => {
  res.locals.seo = SeoHelper.meta({ title: 'Sign Up', canonical: '/register', noindex: true });
  res.render('public/register');
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    if (!name || !email || !password) {
      req.flash('error', 'Please fill in all fields.');
      return res.redirect('/register');
    }
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect('/register');
    }
    if (password.length < 8) {
      req.flash('error', 'Password must be at least 8 characters.');
      return res.redirect('/register');
    }
    const user = await authService.register({ name, email, password });
    req.session.user = user;
    req.flash('success', 'Account created successfully!');
    res.redirect('/');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/register');
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => { res.redirect('/'); });
};
