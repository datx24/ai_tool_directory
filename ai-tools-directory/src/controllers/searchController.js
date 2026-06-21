/**
 * Search Controller
 */
const toolService = require('../services/toolService');
const blogService = require('../services/blogService');
const analyticsService = require('../services/analyticsService');
const SeoHelper = require('../utils/seo');

exports.search = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.render('public/search', { q: '', tools: [], posts: [], totalTools: 0, totalPosts: 0 });
    }

    const [toolResults, postResults] = await Promise.all([
      toolService.getTools({ search: q, limit: 20 }),
      blogService.getPublishedPosts({ page: 1, limit: 10 }),
    ]);

    // Filter blog posts by query match in title
    const matchingPosts = postResults.posts.filter(p =>
      p.title.toLowerCase().includes(q.toLowerCase()) ||
      (p.excerpt && p.excerpt.toLowerCase().includes(q.toLowerCase()))
    );

    // Log search query
    analyticsService.logSearchQuery({ query: q, results: toolResults.total + matchingPosts.length, ip: req.ip }).catch(() => {});

    res.locals.seo = SeoHelper.meta({
      title: `Search: ${q}`,
      description: `Search results for "${q}" in AI Tools Directory.`,
      canonical: `/search?q=${encodeURIComponent(q)}`,
      noindex: true,
    });

    res.render('public/search', { q, tools: toolResults.tools, posts: matchingPosts, totalTools: toolResults.total, totalPosts: matchingPosts.length });
  } catch (err) { next(err); }
};
