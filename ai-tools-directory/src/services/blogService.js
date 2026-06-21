/**
 * Blog Service - Business logic for blog posts
 */
const prisma = require('../config/database');
const { parseMarkdown } = require('../utils/helpers');

class BlogService {
  /**
   * Get published blog posts with pagination
   */
  async getPublishedPosts({ page = 1, limit = 10 }) {
    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [posts, total] = await Promise.all([
      prisma.blogPost.findMany({
        where: { status: 'PUBLISHED' },
        include: { author: { select: { id: true, name: true, avatarUrl: true } } },
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.blogPost.count({ where: { status: 'PUBLISHED' } }),
    ]);

    return { posts, total };
  }

  /**
   * Get blog post by slug
   */
  async getPostBySlug(slug) {
    const post = await prisma.blogPost.findUnique({
      where: { slug },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });

    if (post && post.content) {
      post.htmlContent = parseMarkdown(post.content);
    }

    return post;
  }

  /**
   * Get post by ID (admin)
   */
  async getPostById(id) {
    return prisma.blogPost.findUnique({
      where: { id },
      include: { author: { select: { id: true, name: true } } },
    });
  }

  /**
   * Get latest published posts
   */
  async getLatestPosts(limit = 5) {
    return prisma.blogPost.findMany({
      where: { status: 'PUBLISHED' },
      include: { author: { select: { id: true, name: true } } },
      orderBy: { publishedAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get all posts for admin
   */
  async getAllPosts({ page = 1, limit = 20, status }) {
    const where = {};
    if (status) where.status = status;

    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [posts, total] = await Promise.all([
      prisma.blogPost.findMany({
        where,
        include: { author: { select: { id: true, name: true } } },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.blogPost.count({ where }),
    ]);

    return { posts, total };
  }

  /**
   * Create blog post
   */
  async createPost(data) {
    if (data.status === 'PUBLISHED' && !data.publishedAt) {
      data.publishedAt = new Date();
    }
    return prisma.blogPost.create({ data });
  }

  /**
   * Update blog post
   */
  async updatePost(id, data) {
    if (data.status === 'PUBLISHED') {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing.publishedAt) {
        data.publishedAt = new Date();
      }
    }
    return prisma.blogPost.update({ where: { id }, data });
  }

  /**
   * Delete blog post
   */
  async deletePost(id) {
    return prisma.blogPost.delete({ where: { id } });
  }

  /**
   * Get related posts (same category concept via tags in title)
   */
  async getRelatedPosts(currentPost, limit = 3) {
    return prisma.blogPost.findMany({
      where: {
        status: 'PUBLISHED',
        id: { not: currentPost.id },
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
    });
  }
}

module.exports = new BlogService();
