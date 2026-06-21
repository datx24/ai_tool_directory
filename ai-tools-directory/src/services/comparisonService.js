/**
 * Comparison Service - Business logic for tool comparisons
 */
const prisma = require('../config/database');

class ComparisonService {
  /**
   * Get published comparisons
   */
  async getPublishedComparisons(limit = 10) {
    return prisma.comparison.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        tools: {
          include: { tool: { include: { category: true } } },
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get comparison by slug
   */
  async getComparisonBySlug(slug) {
    return prisma.comparison.findUnique({
      where: { slug },
      include: {
        tools: {
          include: {
            tool: {
              include: {
                category: true,
                pricingPlans: { orderBy: { price: 'asc' } },
              },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  /**
   * Get comparison by ID (admin)
   */
  async getComparisonById(id) {
    return prisma.comparison.findUnique({
      where: { id },
      include: {
        tools: {
          include: { tool: { select: { id: true, name: true, slug: true } } },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  /**
   * Get all comparisons for admin
   */
  async getAllComparisons({ page = 1, limit = 20 }) {
    const skip = (Math.max(1, parseInt(page)) - 1) * limit;

    const [comparisons, total] = await Promise.all([
      prisma.comparison.findMany({
        include: {
          tools: {
            include: { tool: { select: { id: true, name: true } } },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.comparison.count(),
    ]);

    return { comparisons, total };
  }

  /**
   * Create comparison with tools (transaction)
   */
  async createComparison(data, toolIds = []) {
    return prisma.$transaction(async (tx) => {
      const comparison = await tx.comparison.create({ data });

      if (toolIds.length > 0) {
        await tx.comparisonTool.createMany({
          data: toolIds.map((toolId, i) => ({
            comparisonId: comparison.id,
            toolId,
            sortOrder: i,
          })),
        });
      }

      return tx.comparison.findUnique({
        where: { id: comparison.id },
        include: { tools: { include: { tool: true } } },
      });
    });
  }

  /**
   * Update comparison
   */
  async updateComparison(id, data, toolIds) {
    return prisma.$transaction(async (tx) => {
      await tx.comparison.update({ where: { id }, data });

      if (toolIds) {
        await tx.comparisonTool.deleteMany({ where: { comparisonId: id } });
        if (toolIds.length > 0) {
          await tx.comparisonTool.createMany({
            data: toolIds.map((toolId, i) => ({
              comparisonId: id,
              toolId,
              sortOrder: i,
            })),
          });
        }
      }

      return tx.comparison.findUnique({
        where: { id },
        include: { tools: { include: { tool: true } } },
      });
    });
  }

  /**
   * Delete comparison
   */
  async deleteComparison(id) {
    return prisma.comparison.delete({ where: { id } });
  }
}

module.exports = new ComparisonService();
