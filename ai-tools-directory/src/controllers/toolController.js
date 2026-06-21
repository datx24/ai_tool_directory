/**
 * Tool Controller - Tool listing, detail, and affiliate redirect
 */
const toolService = require('../services/toolService');
const categoryService = require('../services/categoryService');
const reviewService = require('../services/reviewService');
const analyticsService = require('../services/analyticsService');
const adService = require('../services/adService');
const SeoHelper = require('../utils/seo');
const { paginate } = require('../utils/helpers');

// GET /tools - Tool listing
exports.index = async (req, res, next) => {
  try {
    const { page, category, pricing_type, sort, q, min_rating } = req.query;
    const limit = 12;
    const { tools, total } = await toolService.getTools({
      page, limit, category, pricingType: pricing_type, search: q, sort, minRating: min_rating,
    });
    const categories = await categoryService.getAllCategories();
    const pagination = paginate(page, limit, total);

    res.locals.seo = SeoHelper.meta({
      title: 'Browse All AI Tools',
      description: 'Explore our comprehensive directory of AI tools. Filter by category, pricing, and rating to find the perfect tool.',
      canonical: '/tools',
    });

    res.render('public/tools', {
      tools, categories, pagination, filters: { category, pricing_type, sort, q, min_rating },
    });
  } catch (err) { next(err); }
};

// GET /tools/:slug - Tool detail
exports.show = async (req, res, next) => {
  try {
    const tool = await toolService.getToolBySlug(req.params.slug);
    if (!tool || tool.status !== 'PUBLISHED') {
      return res.status(404).render('public/error', { title: 'Tool Not Found', message: 'This tool does not exist.', statusCode: 404 });
    }

    const [alternatives, sidebarAds] = await Promise.all([
      toolService.getAlternatives(tool, 4),
      adService.getActiveAds('TOOL_DETAIL'),
    ]);

    // Track page view
    analyticsService.logPageView({ pageType: 'tool', pageId: tool.id, pageUrl: req.originalUrl, ip: req.ip }).catch(() => {});
    toolService.incrementViews(tool.id).catch(() => {});

    res.locals.seo = SeoHelper.meta({
      title: tool.metaTitle || `${tool.name} - AI Tool Review, Pricing & Alternatives`,
      description: tool.metaDescription || tool.shortDescription,
      canonical: `/tools/${tool.slug}`,
      ogImage: tool.logoUrl,
    });

    const schemas = [SeoHelper.toolSchema(tool)];
    if (tool.reviews?.length) {
      tool.reviews.forEach(r => schemas.push(SeoHelper.reviewSchema(r, tool)));
    }
    schemas.push(SeoHelper.breadcrumbSchema([
      { name: 'Home', url: '/' }, { name: 'Tools', url: '/tools' },
      { name: tool.category?.name, url: `/categories/${tool.category?.slug}` },
      { name: tool.name },
    ]));
    res.locals.jsonLd = schemas;

    res.render('public/toolDetail', { tool, alternatives, sidebarAds });
  } catch (err) { next(err); }
};

// GET /go/:slug - Affiliate redirect with tracking
exports.affiliateRedirect = async (req, res, next) => {
  try {
    const tool = await toolService.getToolBySlug(req.params.slug);
    if (!tool || !tool.affiliateUrl) {
      return res.redirect(tool?.websiteUrl || '/tools');
    }

    analyticsService.logAffiliateClick({
      toolId: tool.id,
      userId: req.session?.user?.id || null,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      referrer: req.headers.referer,
    }).catch(() => {});

    res.redirect(tool.affiliateUrl);
  } catch (err) { next(err); }
};
