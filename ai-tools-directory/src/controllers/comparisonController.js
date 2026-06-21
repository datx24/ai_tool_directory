/**
 * Comparison Controller
 */
const comparisonService = require('../services/comparisonService');
const SeoHelper = require('../utils/seo');

exports.show = async (req, res, next) => {
  try {
    const comparison = await comparisonService.getComparisonBySlug(req.params.slug);
    if (!comparison || comparison.status !== 'PUBLISHED') {
      return res.status(404).render('public/error', { title: 'Comparison Not Found', message: 'This comparison does not exist.', statusCode: 404 });
    }

    const tools = comparison.tools.map(ct => ct.tool);

    res.locals.seo = SeoHelper.meta({
      title: comparison.metaTitle || comparison.title,
      description: comparison.metaDescription || comparison.description,
      canonical: `/compare/${comparison.slug}`,
    });
    res.locals.jsonLd = [SeoHelper.comparisonSchema(comparison, tools)];

    res.render('public/comparison', { comparison, tools });
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const comparisons = await comparisonService.getPublishedComparisons(20);
    res.locals.seo = SeoHelper.meta({
      title: 'AI Tool Comparisons',
      description: 'Compare the best AI tools side by side. Features, pricing, pros and cons.',
      canonical: '/compare',
    });
    res.render('public/comparisons', { comparisons });
  } catch (err) { next(err); }
};
