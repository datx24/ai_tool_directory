/**
 * Auth Service - User authentication and management
 */
const prisma = require('../config/database');
const bcrypt = require('bcryptjs');

class AuthService {
  async register({ name, email, password }) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new Error('An account with this email already exists.');
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: 'USER' },
    });
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  async login({ email, password }) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error('Invalid email or password.');
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new Error('Invalid email or password.');
    return { id: user.id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl };
  }

  async getUserById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, avatarUrl: true, createdAt: true },
    });
  }

  async getAllUsers({ page = 1, limit = 20 }) {
    const skip = (Math.max(1, parseInt(page)) - 1) * limit;
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, createdAt: true },
        orderBy: { createdAt: 'desc' }, skip, take: limit,
      }),
      prisma.user.count(),
    ]);
    return { users, total };
  }
}

module.exports = new AuthService();
