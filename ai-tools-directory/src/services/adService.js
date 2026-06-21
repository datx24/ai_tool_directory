/**
 * Ad Service - Banner ads and tracking
 */
const prisma = require('../config/database');
const { hashIp } = require('../utils/helpers');

class AdService {
  async getActiveAds(placement) {
    const now = new Date();
    return prisma.adBanner.findMany({
      where: { placement, isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async logImpression(adId, pageUrl, ip) {
    return prisma.adImpression.create({
      data: { adId, pageUrl, ipHash: hashIp(ip) },
    });
  }

  async logClick(adId, pageUrl, ip) {
    return prisma.adClick.create({
      data: { adId, pageUrl, ipHash: hashIp(ip) },
    });
  }

  async getAllAds({ page = 1, limit = 20 }) {
    const skip = (Math.max(1, parseInt(page)) - 1) * limit;
    const [ads, total] = await Promise.all([
      prisma.adBanner.findMany({ orderBy: { updatedAt: 'desc' }, skip, take: limit }),
      prisma.adBanner.count(),
    ]);
    return { ads, total };
  }

  async getAdById(id) { return prisma.adBanner.findUnique({ where: { id } }); }
  async createAd(data) { return prisma.adBanner.create({ data }); }
  async updateAd(id, data) { return prisma.adBanner.update({ where: { id }, data }); }
  async deleteAd(id) { return prisma.adBanner.delete({ where: { id } }); }
}

module.exports = new AdService();
