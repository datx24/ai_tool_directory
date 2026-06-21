/**
 * Tool Service - Business logic for AI tools
 */
const prisma = require('../config/database');

class ToolService {
  /**
   * Get published tools with filters, search, sort, and pagination
   */
  async getTools({ page = 1, limit = 12, category, pricingType, search, sort = 'popular', minRating }) {
    const where = { status: 'PUBLISHED' };

    if (category) {
      where.category = { slug: category };
    }
    if (pricingType) {
      where.pricingType = pricingType;
    }
    if (minRating) {
      where.ratingAverage = { gte: parseFloat(minRating) };
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { shortDescription: { contains: search, mode: 'insensitive' } },
        { tags: { hasSome: [search.toLowerCase()] } },
      ];
    }

    // Sort options
    let orderBy;
    switch (sort) {
      case 'newest':
        orderBy = { createdAt: 'desc' };
        break;
      case 'rating':
        orderBy = { ratingAverage: 'desc' };
        break;
      case 'price_low':
        orderBy = { startingPrice: 'asc' };
        break;
      case 'price_high':
        orderBy = { startingPrice: 'desc' };
        break;
      case 'name':
        orderBy = { name: 'asc' };
        break;
      case 'popular':
      default:
        orderBy = [{ isFeatured: 'desc' }, { viewCount: 'desc' }];
        break;
    }

    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [tools, total] = await Promise.all([
      prisma.aiTool.findMany({
        where,
        include: { category: true },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.aiTool.count({ where }),
    ]);

    return { tools, total };
  }

  /**
   * Get a single tool by slug
   */
  async getToolBySlug(slug) {
    return prisma.aiTool.findUnique({
      where: { slug },
      include: {
        category: true,
        pricingPlans: { orderBy: { price: 'asc' } },
        reviews: {
          where: { status: 'APPROVED' },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
  }

  /**
   * Get tool by ID (for admin)
   */
  async getToolById(id) {
    return prisma.aiTool.findUnique({
      where: { id },
      include: {
        category: true,
        pricingPlans: { orderBy: { price: 'asc' } },
      },
    });
  }

  /**
   * Get featured tools
   */
  async getFeaturedTools(limit = 6) {
    return prisma.aiTool.findMany({
      where: { status: 'PUBLISHED', isFeatured: true },
      include: { category: true },
      orderBy: { viewCount: 'desc' },
      take: limit,
    });
  }

  /**
   * Get latest tools
   */
  async getLatestTools(limit = 6) {
    return prisma.aiTool.findMany({
      where: { status: 'PUBLISHED' },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get alternative tools (same category, exclude current)
   */
  async getAlternatives(tool, limit = 4) {
    return prisma.aiTool.findMany({
      where: {
        status: 'PUBLISHED',
        categoryId: tool.categoryId,
        id: { not: tool.id },
      },
      include: { category: true },
      orderBy: { ratingAverage: 'desc' },
      take: limit,
    });
  }

  /**
   * Increment view count
   */
  async incrementViews(toolId) {
    return prisma.aiTool.update({
      where: { id: toolId },
      data: { viewCount: { increment: 1 } },
    });
  }

  /**
   * Create tool with pricing plans (transaction)
   */
  async createTool(data, pricingPlans = []) {
    return prisma.$transaction(async (tx) => {
      const tool = await tx.aiTool.create({ data });

      if (pricingPlans.length > 0) {
        await tx.pricingPlan.createMany({
          data: pricingPlans.map(plan => ({ ...plan, toolId: tool.id })),
        });
      }

      return tx.aiTool.findUnique({
        where: { id: tool.id },
        include: { category: true, pricingPlans: true },
      });
    });
  }

  /**
   * Update tool
   */
  async updateTool(id, data) {
    return prisma.aiTool.update({
      where: { id },
      data,
      include: { category: true, pricingPlans: true },
    });
  }

  /**
   * Delete tool
   */
  async deleteTool(id) {
    return prisma.aiTool.delete({ where: { id } });
  }

  /**
   * Update rating average after new review
   */
  async recalculateRating(toolId) {
    const result = await prisma.review.aggregate({
      where: { toolId, status: 'APPROVED' },
      _avg: { rating: true },
      _count: true,
    });

    return prisma.aiTool.update({
      where: { id: toolId },
      data: {
        ratingAverage: result._avg.rating || 0,
        ratingCount: result._count,
      },
    });
  }

  /**
   * Get all tools for admin
   */
  async getAllToolsAdmin({ page = 1, limit = 20, search, status }) {
    const where = {};
    if (status) where.status = status;
    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [tools, total] = await Promise.all([
      prisma.aiTool.findMany({
        where,
        include: { category: true },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.aiTool.count({ where }),
    ]);

    return { tools, total };
  }

  /**
   * Search tools for comparison selector
   */
  async searchTools(query, limit = 10) {
    return prisma.aiTool.findMany({
      where: {
        status: 'PUBLISHED',
        name: { contains: query, mode: 'insensitive' },
      },
      select: { id: true, name: true, slug: true, logoUrl: true },
      take: limit,
    });
  }
}

module.exports = new ToolService();
