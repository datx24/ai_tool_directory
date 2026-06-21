/**
 * Category Controller
 */
const categoryService = require('../services/categoryService');
const toolService = require('../services/toolService');
const SeoHelper = require('../utils/seo');
const { paginate } = require('../utils/helpers');

exports.show = async (req, res, next) => {
  try {
    const category = await categoryService.getCategoryBySlug(req.params.slug);
    if (!category) {
      return res.status(404).render('public/error', { title: 'Category Not Found', message: 'This category does not exist.', statusCode: 404 });
    }

    const { page, sort } = req.query;
    const limit = 12;
    const { tools, total } = await toolService.getTools({ page, limit, category: category.slug, sort });
    const pagination = paginate(page, limit, total);

    res.locals.seo = SeoHelper.meta({
      title: category.metaTitle || `Best ${category.name} Tools`,
      description: category.metaDescription || `Discover the best ${category.name} tools. Compare features, pricing, and reviews.`,
      canonical: `/categories/${category.slug}`,
    });
    res.locals.jsonLd = [SeoHelper.collectionSchema(category, tools)];

    res.render('public/category', { category, tools, pagination, sort: sort || 'popular' });
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories();
    res.locals.seo = SeoHelper.meta({
      title: 'AI Tool Categories',
      description: 'Browse AI tools by category: chatbots, image generators, video generators, coding assistants, and more.',
      canonical: '/categories',
    });
    res.render('public/categories', { categories });
  } catch (err) { next(err); }
};
