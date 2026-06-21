/**
 * Admin routes - Protected by admin middleware
 */
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAdmin } = require('../middlewares/auth');

// All admin routes require admin/editor role
router.use(isAdmin);

// Dashboard
router.get('/', adminController.dashboard);

// Tools
router.get('/tools', adminController.toolsList);
router.get('/tools/create', adminController.toolCreate);
router.post('/tools', adminController.toolStore);
router.get('/tools/:id/edit', adminController.toolEdit);
router.post('/tools/:id', adminController.toolUpdate);
router.post('/tools/:id/delete', adminController.toolDelete);

// Categories
router.get('/categories', adminController.categoriesList);
router.get('/categories/create', adminController.categoryCreate);
router.post('/categories', adminController.categoryStore);
router.get('/categories/:id/edit', adminController.categoryEdit);
router.post('/categories/:id', adminController.categoryUpdate);
router.post('/categories/:id/delete', adminController.categoryDelete);

// Reviews
router.get('/reviews', adminController.reviewsList);
router.post('/reviews/:id/approve', adminController.reviewApprove);
router.post('/reviews/:id/reject', adminController.reviewReject);
router.post('/reviews/:id/delete', adminController.reviewDelete);

// Comparisons
router.get('/comparisons', adminController.comparisonsList);
router.get('/comparisons/create', adminController.comparisonCreate);
router.post('/comparisons', adminController.comparisonStore);
router.get('/comparisons/:id/edit', adminController.comparisonEdit);
router.post('/comparisons/:id', adminController.comparisonUpdate);
router.post('/comparisons/:id/delete', adminController.comparisonDelete);

// Blog
router.get('/blog', adminController.blogList);
router.get('/blog/create', adminController.blogCreate);
router.post('/blog', adminController.blogStore);
router.get('/blog/:id/edit', adminController.blogEdit);
router.post('/blog/:id', adminController.blogUpdate);
router.post('/blog/:id/delete', adminController.blogDelete);

// Ads
router.get('/ads', adminController.adsList);
router.get('/ads/create', adminController.adCreate);
router.post('/ads', adminController.adStore);
router.get('/ads/:id/edit', adminController.adEdit);
router.post('/ads/:id', adminController.adUpdate);
router.post('/ads/:id/delete', adminController.adDelete);

// Analytics
router.get('/analytics', adminController.analytics);

module.exports = router;
