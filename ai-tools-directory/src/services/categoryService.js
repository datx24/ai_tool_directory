/**
 * Category Service - Business logic for categories
 */
const prisma = require('../config/database');

class CategoryService {
  /**
   * Get all categories with tool counts
   */
  async getAllCategories() {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { tools: { where: { status: 'PUBLISHED' } } },
        },
      },
    });

    return categories.map(cat => ({
      ...cat,
      toolCount: cat._count.tools,
    }));
  }

  /**
   * Get category by slug with published tools
   */
  async getCategoryBySlug(slug) {
    return prisma.category.findUnique({
      where: { slug },
    });
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id) {
    return prisma.category.findUnique({ where: { id } });
  }

  /**
   * Create category
   */
  async createCategory(data) {
    return prisma.category.create({ data });
  }

  /**
   * Update category
   */
  async updateCategory(id, data) {
    return prisma.category.update({ where: { id }, data });
  }

  /**
   * Delete category (only if no tools)
   */
  async deleteCategory(id) {
    const toolCount = await prisma.aiTool.count({ where: { categoryId: id } });
    if (toolCount > 0) {
      throw new Error('Cannot delete category with existing tools. Move or delete tools first.');
    }
    return prisma.category.delete({ where: { id } });
  }
}

module.exports = new CategoryService();
