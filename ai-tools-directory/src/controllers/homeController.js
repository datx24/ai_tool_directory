/**
 * Home Controller - Homepage
 */
const toolService = require('../services/toolService');
const categoryService = require('../services/categoryService');
const comparisonService = require('../services/comparisonService');
const blogService = require('../services/blogService');
const reviewService = require('../services/reviewService');
const adService = require('../services/adService');
const SeoHelper = require('../utils/seo');

exports.index = async (req, res, next) => {
  try {
    const [categories, featuredTools, latestTools, comparisons, latestReviews, latestPosts, heroAds] = await Promise.all([
      categoryService.getAllCategories(),
      toolService.getFeaturedTools(6),
      toolService.getLatestTools(6),
      comparisonService.getPublishedComparisons(4),
      reviewService.getLatestReviews(4),
      blogService.getLatestPosts(4),
      adService.getActiveAds('HOMEPAGE_TOP'),
    ]);

    res.locals.seo = SeoHelper.meta({
      title: 'Find the Best AI Tools for Your Workflow',
      description: 'Discover, compare, and review the best AI tools. ChatGPT, Midjourney, Claude, Runway & more. Find the perfect AI tool for your needs.',
      canonical: '/',
    });

    res.locals.jsonLd = [SeoHelper.websiteSchema()];

    res.render('public/home', {
      categories, featuredTools, latestTools, comparisons, latestReviews, latestPosts, heroAds,
    });
  } catch (err) { next(err); }
};
