/**
 * Review Service - Business logic for reviews
 */
const prisma = require('../config/database');
const toolService = require('./toolService');
const { sanitizeHtml } = require('../utils/helpers');

class ReviewService {
  /**
   * Get approved reviews for a tool
   */
  async getToolReviews(toolId, { page = 1, limit = 10 }) {
    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { toolId, status: 'APPROVED' },
        include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.review.count({ where: { toolId, status: 'APPROVED' } }),
    ]);

    return { reviews, total };
  }

  /**
   * Submit a new review (pending by default)
   */
  async submitReview({ toolId, userId, rating, title, content, pros, cons }) {
    // Check for duplicate review
    const existing = await prisma.review.findFirst({
      where: { toolId, userId },
    });
    if (existing) {
      throw new Error('You have already reviewed this tool.');
    }

    const review = await prisma.review.create({
      data: {
        toolId,
        userId,
        rating: Math.min(5, Math.max(1, parseInt(rating))),
        title: sanitizeHtml(title),
        content: sanitizeHtml(content),
        pros: Array.isArray(pros) ? pros.filter(Boolean).map(sanitizeHtml) : [],
        cons: Array.isArray(cons) ? cons.filter(Boolean).map(sanitizeHtml) : [],
        status: 'PENDING',
      },
    });

    return review;
  }

  /**
   * Get all reviews for admin
   */
  async getAllReviews({ page = 1, limit = 20, status }) {
    const where = {};
    if (status) where.status = status;

    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          tool: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    return { reviews, total };
  }

  /**
   * Approve a review and recalculate tool rating
   */
  async approveReview(id) {
    const review = await prisma.review.update({
      where: { id },
      data: { status: 'APPROVED' },
    });

    // Recalculate the tool's average rating
    await toolService.recalculateRating(review.toolId);
    return review;
  }

  /**
   * Reject a review
   */
  async rejectReview(id) {
    const review = await prisma.review.update({
      where: { id },
      data: { status: 'REJECTED' },
    });
    await toolService.recalculateRating(review.toolId);
    return review;
  }

  /**
   * Delete a review
   */
  async deleteReview(id) {
    const review = await prisma.review.delete({ where: { id } });
    await toolService.recalculateRating(review.toolId);
    return review;
  }

  /**
   * Get latest approved reviews
   */
  async getLatestReviews(limit = 5) {
    return prisma.review.findMany({
      where: { status: 'APPROVED' },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        tool: { select: { id: true, name: true, slug: true, logoUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get pending reviews count
   */
  async getPendingCount() {
    return prisma.review.count({ where: { status: 'PENDING' } });
  }
}

module.exports = new ReviewService();
