/**
 * Analytics Service - Tracking page views, affiliate clicks, search queries
 */
const prisma = require('../config/database');
const { hashIp } = require('../utils/helpers');

class AnalyticsService {
  async logPageView({ pageType, pageId, pageUrl, ip }) {
    return prisma.pageView.create({
      data: { pageType, pageId, pageUrl, ipHash: ip ? hashIp(ip) : null },
    });
  }

  async logAffiliateClick({ toolId, userId, ip, userAgent, referrer }) {
    // Also increment tool click count
    await prisma.aiTool.update({ where: { id: toolId }, data: { clickCount: { increment: 1 } } });
    return prisma.affiliateClick.create({
      data: { toolId, userId, ipHash: hashIp(ip), userAgent, referrer },
    });
  }

  async logSearchQuery({ query, results, ip }) {
    return prisma.searchQuery.create({
      data: { query, results, ipHash: ip ? hashIp(ip) : null },
    });
  }

  async getDashboardStats() {
    const [totalTools, pendingReviews, totalClicks, activeAds, topByClicks, topByViews] = await Promise.all([
      prisma.aiTool.count({ where: { status: 'PUBLISHED' } }),
      prisma.review.count({ where: { status: 'PENDING' } }),
      prisma.affiliateClick.count(),
      prisma.adBanner.count({ where: { isActive: true } }),
      prisma.aiTool.findMany({ where: { status: 'PUBLISHED' }, orderBy: { clickCount: 'desc' }, take: 5, select: { id: true, name: true, slug: true, clickCount: true } }),
      prisma.aiTool.findMany({ where: { status: 'PUBLISHED' }, orderBy: { viewCount: 'desc' }, take: 5, select: { id: true, name: true, slug: true, viewCount: true } }),
    ]);
    return { totalTools, pendingReviews, totalClicks, activeAds, topByClicks, topByViews };
  }

  async getToolAnalytics({ page = 1, limit = 20 }) {
    const skip = (Math.max(1, parseInt(page)) - 1) * limit;
    const [tools, total] = await Promise.all([
      prisma.aiTool.findMany({
        select: { id: true, name: true, slug: true, viewCount: true, clickCount: true },
        orderBy: { viewCount: 'desc' }, skip, take: limit,
      }),
      prisma.aiTool.count(),
    ]);
    return { tools, total };
  }

  async getSearchAnalytics({ limit = 50 }) {
    return prisma.searchQuery.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
  }
}

module.exports = new AnalyticsService();
