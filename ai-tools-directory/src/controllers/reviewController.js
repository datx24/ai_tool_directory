/**
 * Review Controller
 */
const reviewService = require('../services/reviewService');
const toolService = require('../services/toolService');
const { sanitizeHtml } = require('../utils/helpers');

// GET /tools/:slug/review - Show review form
exports.showForm = async (req, res, next) => {
  try {
    const tool = await toolService.getToolBySlug(req.params.slug);
    if (!tool || tool.status !== 'PUBLISHED') {
      return res.status(404).render('public/error', { title: 'Tool Not Found', message: 'This tool does not exist.', statusCode: 404 });
    }
    res.render('public/reviewForm', { tool });
  } catch (err) { next(err); }
};

// POST /tools/:slug/review - Submit review
exports.submit = async (req, res, next) => {
  try {
    const tool = await toolService.getToolBySlug(req.params.slug);
    if (!tool || tool.status !== 'PUBLISHED') {
      return res.status(404).render('public/error', { title: 'Tool Not Found', message: 'This tool does not exist.', statusCode: 404 });
    }

    const { rating, title, content, pros, cons } = req.body;

    // Validation
    if (!rating || !title || !content) {
      req.flash('error', 'Please fill in all required fields.');
      return res.redirect(`/tools/${tool.slug}/review`);
    }

    const prosArray = (pros || '').split('\n').filter(Boolean);
    const consArray = (cons || '').split('\n').filter(Boolean);

    await reviewService.submitReview({
      toolId: tool.id,
      userId: req.session.user.id,
      rating: parseInt(rating),
      title: sanitizeHtml(title),
      content: sanitizeHtml(content),
      pros: prosArray,
      cons: consArray,
    });

    req.flash('success', 'Your review has been submitted and is pending approval.');
    res.redirect(`/tools/${tool.slug}`);
  } catch (err) {
    if (err.message.includes('already reviewed')) {
      req.flash('error', err.message);
      return res.redirect(`/tools/${req.params.slug}`);
    }
    next(err);
  }
};
