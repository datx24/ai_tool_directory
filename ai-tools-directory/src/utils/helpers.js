/**
 * General utility helpers
 */
const crypto = require('crypto');
const slugify = require('slugify');

/**
 * Generate a URL-friendly slug
 */
function createSlug(text) {
  return slugify(text, { lower: true, strict: true, trim: true });
}

/**
 * Hash an IP address for privacy-preserving analytics
 */
function hashIp(ip) {
  return crypto.createHash('sha256').update(ip + 'salt_ai_tools').digest('hex').substring(0, 16);
}

/**
 * Calculate pagination metadata
 */
function paginate(page, limit, total) {
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  const perPage = Math.min(Math.max(1, parseInt(limit, 10) || 12), 50);
  const totalPages = Math.ceil(total / perPage);
  const skip = (currentPage - 1) * perPage;

  return {
    currentPage,
    perPage,
    total,
    totalPages,
    skip,
    hasNext: currentPage < totalPages,
    hasPrev: currentPage > 1,
    nextPage: currentPage < totalPages ? currentPage + 1 : null,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
  };
}

/**
 * Format price for display
 */
function formatPrice(price, currency = 'USD') {
  if (!price || parseFloat(price) === 0) return 'Free';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * Format date for display
 */
function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Truncate text to a specified length
 */
function truncate(text, length = 150) {
  if (!text) return '';
  if (text.length <= length) return text;
  return text.substring(0, length).replace(/\s+\S*$/, '') + '...';
}

/**
 * Sanitize HTML content to prevent XSS
 */
function sanitizeHtml(html) {
  if (!html) return '';
  const { JSDOM } = require('jsdom');
  const DOMPurify = require('dompurify');
  const window = new JSDOM('').window;
  const purify = DOMPurify(window);
  return purify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'code', 'pre', 'img'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'class'],
  });
}

/**
 * Parse markdown to HTML using marked
 */
function parseMarkdown(text) {
  if (!text) return '';
  const { marked } = require('marked');
  const html = marked(text);
  return sanitizeHtml(html);
}

/**
 * Generate pricing type badge label
 */
function pricingLabel(type) {
  const labels = {
    FREE: 'Free',
    FREEMIUM: 'Freemium',
    PAID: 'Paid',
    FREE_TRIAL: 'Free Trial',
  };
  return labels[type] || type;
}

/**
 * Generate star rating HTML
 */
function starRating(rating) {
  const r = parseFloat(rating) || 0;
  const full = Math.floor(r);
  const half = r - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  let html = '';
  for (let i = 0; i < full; i++) html += '<i class="star star--full">★</i>';
  if (half) html += '<i class="star star--half">★</i>';
  for (let i = 0; i < empty; i++) html += '<i class="star star--empty">☆</i>';
  return html;
}

module.exports = {
  createSlug,
  hashIp,
  paginate,
  formatPrice,
  formatDate,
  truncate,
  sanitizeHtml,
  parseMarkdown,
  pricingLabel,
  starRating,
};
