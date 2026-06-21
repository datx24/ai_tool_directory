/**
 * Admin Controller - Dashboard, CRUD for all entities
 */
const toolService = require('../services/toolService');
const categoryService = require('../services/categoryService');
const reviewService = require('../services/reviewService');
const comparisonService = require('../services/comparisonService');
const blogService = require('../services/blogService');
const adService = require('../services/adService');
const analyticsService = require('../services/analyticsService');
const { createSlug } = require('../utils/helpers');

// ─── Dashboard ───────────────────────────────────────
exports.dashboard = async (req, res, next) => {
  try {
    const stats = await analyticsService.getDashboardStats();
    res.render('admin/dashboard', { stats });
  } catch (err) { next(err); }
};

// ─── Tools CRUD ──────────────────────────────────────
exports.toolsList = async (req, res, next) => {
  try {
    const { page, search, status } = req.query;
    const { tools, total } = await toolService.getAllToolsAdmin({ page, limit: 20, search, status });
    res.render('admin/tools', { tools, total, filters: { search, status }, page: parseInt(page) || 1 });
  } catch (err) { next(err); }
};

exports.toolCreate = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories();
    res.render('admin/toolForm', { tool: null, categories, editing: false });
  } catch (err) { next(err); }
};

exports.toolStore = async (req, res, next) => {
  try {
    const data = parseToolData(req.body);
    const plans = parsePricingPlans(req.body);
    await toolService.createTool(data, plans);
    req.flash('success', 'Tool created successfully!');
    res.redirect('/admin/tools');
  } catch (err) { next(err); }
};

exports.toolEdit = async (req, res, next) => {
  try {
    const tool = await toolService.getToolById(req.params.id);
    if (!tool) return res.redirect('/admin/tools');
    const categories = await categoryService.getAllCategories();
    res.render('admin/toolForm', { tool, categories, editing: true });
  } catch (err) { next(err); }
};

exports.toolUpdate = async (req, res, next) => {
  try {
    const data = parseToolData(req.body);
    await toolService.updateTool(req.params.id, data);
    req.flash('success', 'Tool updated successfully!');
    res.redirect('/admin/tools');
  } catch (err) { next(err); }
};

exports.toolDelete = async (req, res, next) => {
  try {
    await toolService.deleteTool(req.params.id);
    req.flash('success', 'Tool deleted.');
    res.redirect('/admin/tools');
  } catch (err) { next(err); }
};

// ─── Categories CRUD ─────────────────────────────────
exports.categoriesList = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories();
    res.render('admin/categories', { categories });
  } catch (err) { next(err); }
};

exports.categoryCreate = (req, res) => {
  res.render('admin/categoryForm', { category: null, editing: false });
};

exports.categoryStore = async (req, res, next) => {
  try {
    const { name, description, icon, metaTitle, metaDescription, sortOrder } = req.body;
    await categoryService.createCategory({
      name, slug: createSlug(name), description, icon,
      metaTitle, metaDescription, sortOrder: parseInt(sortOrder) || 0,
    });
    req.flash('success', 'Category created!');
    res.redirect('/admin/categories');
  } catch (err) { next(err); }
};

exports.categoryEdit = async (req, res, next) => {
  try {
    const category = await categoryService.getCategoryById(req.params.id);
    if (!category) return res.redirect('/admin/categories');
    res.render('admin/categoryForm', { category, editing: true });
  } catch (err) { next(err); }
};

exports.categoryUpdate = async (req, res, next) => {
  try {
    const { name, description, icon, metaTitle, metaDescription, sortOrder } = req.body;
    await categoryService.updateCategory(req.params.id, {
      name, slug: createSlug(name), description, icon,
      metaTitle, metaDescription, sortOrder: parseInt(sortOrder) || 0,
    });
    req.flash('success', 'Category updated!');
    res.redirect('/admin/categories');
  } catch (err) { next(err); }
};

exports.categoryDelete = async (req, res, next) => {
  try {
    await categoryService.deleteCategory(req.params.id);
    req.flash('success', 'Category deleted.');
    res.redirect('/admin/categories');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/admin/categories');
  }
};

// ─── Reviews ─────────────────────────────────────────
exports.reviewsList = async (req, res, next) => {
  try {
    const { page, status } = req.query;
    const { reviews, total } = await reviewService.getAllReviews({ page, limit: 20, status });
    res.render('admin/reviews', { reviews, total, filters: { status }, page: parseInt(page) || 1 });
  } catch (err) { next(err); }
};

exports.reviewApprove = async (req, res, next) => {
  try {
    await reviewService.approveReview(req.params.id);
    req.flash('success', 'Review approved.');
    res.redirect('/admin/reviews');
  } catch (err) { next(err); }
};

exports.reviewReject = async (req, res, next) => {
  try {
    await reviewService.rejectReview(req.params.id);
    req.flash('success', 'Review rejected.');
    res.redirect('/admin/reviews');
  } catch (err) { next(err); }
};

exports.reviewDelete = async (req, res, next) => {
  try {
    await reviewService.deleteReview(req.params.id);
    req.flash('success', 'Review deleted.');
    res.redirect('/admin/reviews');
  } catch (err) { next(err); }
};

// ─── Comparisons CRUD ────────────────────────────────
exports.comparisonsList = async (req, res, next) => {
  try {
    const { page } = req.query;
    const { comparisons, total } = await comparisonService.getAllComparisons({ page });
    res.render('admin/comparisons', { comparisons, total, page: parseInt(page) || 1 });
  } catch (err) { next(err); }
};

exports.comparisonCreate = async (req, res, next) => {
  try {
    const { tools } = await toolService.getAllToolsAdmin({ limit: 100 });
    res.render('admin/comparisonForm', { comparison: null, allTools: tools, editing: false });
  } catch (err) { next(err); }
};

exports.comparisonStore = async (req, res, next) => {
  try {
    const { title, description, conclusion, metaTitle, metaDescription, status, toolIds } = req.body;
    const ids = Array.isArray(toolIds) ? toolIds : toolIds ? [toolIds] : [];
    await comparisonService.createComparison({
      title, slug: createSlug(title), description, conclusion, metaTitle, metaDescription, status: status || 'DRAFT',
    }, ids);
    req.flash('success', 'Comparison created!');
    res.redirect('/admin/comparisons');
  } catch (err) { next(err); }
};

exports.comparisonEdit = async (req, res, next) => {
  try {
    const comparison = await comparisonService.getComparisonById(req.params.id);
    if (!comparison) return res.redirect('/admin/comparisons');
    const { tools } = await toolService.getAllToolsAdmin({ limit: 100 });
    res.render('admin/comparisonForm', { comparison, allTools: tools, editing: true });
  } catch (err) { next(err); }
};

exports.comparisonUpdate = async (req, res, next) => {
  try {
    const { title, description, conclusion, metaTitle, metaDescription, status, toolIds } = req.body;
    const ids = Array.isArray(toolIds) ? toolIds : toolIds ? [toolIds] : [];
    await comparisonService.updateComparison(req.params.id, {
      title, slug: createSlug(title), description, conclusion, metaTitle, metaDescription, status: status || 'DRAFT',
    }, ids);
    req.flash('success', 'Comparison updated!');
    res.redirect('/admin/comparisons');
  } catch (err) { next(err); }
};

exports.comparisonDelete = async (req, res, next) => {
  try {
    await comparisonService.deleteComparison(req.params.id);
    req.flash('success', 'Comparison deleted.');
    res.redirect('/admin/comparisons');
  } catch (err) { next(err); }
};

// ─── Blog CRUD ───────────────────────────────────────
exports.blogList = async (req, res, next) => {
  try {
    const { page, status } = req.query;
    const { posts, total } = await blogService.getAllPosts({ page, limit: 20, status });
    res.render('admin/blog', { posts, total, filters: { status }, page: parseInt(page) || 1 });
  } catch (err) { next(err); }
};

exports.blogCreate = (req, res) => {
  res.render('admin/blogForm', { post: null, editing: false });
};

exports.blogStore = async (req, res, next) => {
  try {
    const { title, excerpt, content, coverImage, metaTitle, metaDescription, status } = req.body;
    await blogService.createPost({
      title, slug: createSlug(title), excerpt, content, coverImage,
      authorId: req.session.user.id, metaTitle, metaDescription, status: status || 'DRAFT',
    });
    req.flash('success', 'Blog post created!');
    res.redirect('/admin/blog');
  } catch (err) { next(err); }
};

exports.blogEdit = async (req, res, next) => {
  try {
    const post = await blogService.getPostById(req.params.id);
    if (!post) return res.redirect('/admin/blog');
    res.render('admin/blogForm', { post, editing: true });
  } catch (err) { next(err); }
};

exports.blogUpdate = async (req, res, next) => {
  try {
    const { title, excerpt, content, coverImage, metaTitle, metaDescription, status } = req.body;
    await blogService.updatePost(req.params.id, {
      title, slug: createSlug(title), excerpt, content, coverImage, metaTitle, metaDescription, status: status || 'DRAFT',
    });
    req.flash('success', 'Blog post updated!');
    res.redirect('/admin/blog');
  } catch (err) { next(err); }
};

exports.blogDelete = async (req, res, next) => {
  try {
    await blogService.deletePost(req.params.id);
    req.flash('success', 'Blog post deleted.');
    res.redirect('/admin/blog');
  } catch (err) { next(err); }
};

// ─── Ads CRUD ────────────────────────────────────────
exports.adsList = async (req, res, next) => {
  try {
    const { page } = req.query;
    const { ads, total } = await adService.getAllAds({ page });
    res.render('admin/ads', { ads, total, page: parseInt(page) || 1 });
  } catch (err) { next(err); }
};

exports.adCreate = (req, res) => {
  res.render('admin/adForm', { ad: null, editing: false });
};

exports.adStore = async (req, res, next) => {
  try {
    const { title, imageUrl, targetUrl, placement, startsAt, endsAt, isActive } = req.body;
    await adService.createAd({
      title, imageUrl, targetUrl, placement,
      startsAt: new Date(startsAt), endsAt: new Date(endsAt),
      isActive: isActive === 'on',
    });
    req.flash('success', 'Ad banner created!');
    res.redirect('/admin/ads');
  } catch (err) { next(err); }
};

exports.adEdit = async (req, res, next) => {
  try {
    const ad = await adService.getAdById(req.params.id);
    if (!ad) return res.redirect('/admin/ads');
    res.render('admin/adForm', { ad, editing: true });
  } catch (err) { next(err); }
};

exports.adUpdate = async (req, res, next) => {
  try {
    const { title, imageUrl, targetUrl, placement, startsAt, endsAt, isActive } = req.body;
    await adService.updateAd(req.params.id, {
      title, imageUrl, targetUrl, placement,
      startsAt: new Date(startsAt), endsAt: new Date(endsAt),
      isActive: isActive === 'on',
    });
    req.flash('success', 'Ad banner updated!');
    res.redirect('/admin/ads');
  } catch (err) { next(err); }
};

exports.adDelete = async (req, res, next) => {
  try {
    await adService.deleteAd(req.params.id);
    req.flash('success', 'Ad deleted.');
    res.redirect('/admin/ads');
  } catch (err) { next(err); }
};

// ─── Analytics ───────────────────────────────────────
exports.analytics = async (req, res, next) => {
  try {
    const [stats, searches] = await Promise.all([
      analyticsService.getToolAnalytics({ page: 1, limit: 50 }),
      analyticsService.getSearchAnalytics({ limit: 30 }),
    ]);
    res.render('admin/analytics', { toolStats: stats.tools, searches });
  } catch (err) { next(err); }
};

// ─── Helpers ─────────────────────────────────────────
function parseToolData(body) {
  return {
    name: body.name,
    slug: createSlug(body.name),
    shortDescription: body.shortDescription,
    fullDescription: body.fullDescription,
    logoUrl: body.logoUrl || null,
    websiteUrl: body.websiteUrl || null,
    affiliateUrl: body.affiliateUrl || null,
    pricingType: body.pricingType || 'FREE',
    startingPrice: body.startingPrice ? parseFloat(body.startingPrice) : null,
    currency: body.currency || 'USD',
    billingCycle: body.billingCycle || null,
    categoryId: body.categoryId,
    tags: body.tags ? body.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [],
    pros: body.pros ? body.pros.split('\n').filter(Boolean) : [],
    cons: body.cons ? body.cons.split('\n').filter(Boolean) : [],
    useCases: body.useCases ? body.useCases.split('\n').filter(Boolean) : [],
    isFeatured: body.isFeatured === 'on',
    isSponsored: body.isSponsored === 'on',
    status: body.status || 'DRAFT',
    metaTitle: body.metaTitle || null,
    metaDescription: body.metaDescription || null,
  };
}

function parsePricingPlans(body) {
  if (!body.planNames) return [];
  const names = Array.isArray(body.planNames) ? body.planNames : [body.planNames];
  const prices = Array.isArray(body.planPrices) ? body.planPrices : [body.planPrices];
  const features = Array.isArray(body.planFeatures) ? body.planFeatures : [body.planFeatures];

  return names.map((name, i) => ({
    name,
    price: parseFloat(prices[i]) || 0,
    currency: body.currency || 'USD',
    billingCycle: body.billingCycle || 'monthly',
    features: features[i] ? features[i].split('\n').filter(Boolean) : [],
    isPopular: false,
  })).filter(p => p.name);
}
