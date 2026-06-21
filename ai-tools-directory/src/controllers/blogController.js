/**
 * Blog Controller
 */
const blogService = require('../services/blogService');
const SeoHelper = require('../utils/seo');
const { paginate } = require('../utils/helpers');

exports.index = async (req, res, next) => {
  try {
    const { page } = req.query;
    const limit = 10;
    const { posts, total } = await blogService.getPublishedPosts({ page, limit });
    const pagination = paginate(page, limit, total);

    res.locals.seo = SeoHelper.meta({
      title: 'AI Tools Blog',
      description: 'Latest articles, guides, and reviews about AI tools and technology.',
      canonical: '/blog',
    });

    res.render('public/blog', { posts, pagination });
  } catch (err) { next(err); }
};

exports.show = async (req, res, next) => {
  try {
    const post = await blogService.getPostBySlug(req.params.slug);
    if (!post || post.status !== 'PUBLISHED') {
      return res.status(404).render('public/error', { title: 'Post Not Found', message: 'This blog post does not exist.', statusCode: 404 });
    }

    const relatedPosts = await blogService.getRelatedPosts(post, 3);

    res.locals.seo = SeoHelper.meta({
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      canonical: `/blog/${post.slug}`,
      ogImage: post.coverImage,
      ogType: 'article',
    });
    res.locals.jsonLd = [SeoHelper.articleSchema(post)];

    res.render('public/blogDetail', { post, relatedPosts });
  } catch (err) { next(err); }
};
