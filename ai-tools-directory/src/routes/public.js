/**
 * Public routes
 */
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

const homeController = require('../controllers/homeController');
const toolController = require('../controllers/toolController');
const categoryController = require('../controllers/categoryController');
const comparisonController = require('../controllers/comparisonController');
const blogController = require('../controllers/blogController');
const reviewController = require('../controllers/reviewController');
const authController = require('../controllers/authController');
const searchController = require('../controllers/searchController');
const seoController = require('../controllers/seoController');
const { isAuthenticated } = require('../middlewares/auth');

// Rate limiters
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many attempts. Try again later.' });
const searchLimiter = rateLimit({ windowMs: 60 * 1000, max: 30, message: 'Too many searches. Slow down.' });
const reviewLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: 'Too many reviews. Try again later.' });

// SEO
router.get('/robots.txt', seoController.robots);
router.get('/sitemap.xml', seoController.sitemap);

// Home
router.get('/', homeController.index);

// Auth
router.get('/login', authController.showLogin);
router.post('/login', loginLimiter, authController.login);
router.get('/register', authController.showRegister);
router.post('/register', loginLimiter, authController.register);
router.get('/logout', authController.logout);

// Tools
router.get('/tools', toolController.index);
router.get('/tools/:slug', toolController.show);

// Categories
router.get('/categories', categoryController.list);
router.get('/categories/:slug', categoryController.show);

// Comparisons
router.get('/compare', comparisonController.list);
router.get('/compare/:slug', comparisonController.show);

// Blog
router.get('/blog', blogController.index);
router.get('/blog/:slug', blogController.show);

// Search
router.get('/search', searchLimiter, searchController.search);

// Reviews (auth required)
router.get('/tools/:slug/review', isAuthenticated, reviewController.showForm);
router.post('/tools/:slug/review', isAuthenticated, reviewLimiter, reviewController.submit);

// Affiliate redirect
router.get('/go/:slug', toolController.affiliateRedirect);

module.exports = router;
