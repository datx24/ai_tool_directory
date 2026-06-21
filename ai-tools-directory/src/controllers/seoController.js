/**
 * SEO Controller - Sitemap.xml, robots.txt
 */
const prisma = require('../config/database');
const config = require('../config');

exports.robots = (req, res) => {
  const content = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /login
Disallow: /register
Disallow: /account
Disallow: /search

Sitemap: ${config.siteUrl}/sitemap.xml
`;
  res.type('text/plain').send(content);
};

exports.sitemap = async (req, res) => {
  try {
    const [tools, categories, comparisons, posts] = await Promise.all([
      prisma.aiTool.findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, updatedAt: true } }),
      prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
      prisma.comparison.findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, updatedAt: true } }),
      prisma.blogPost.findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, updatedAt: true } }),
    ]);

    const base = config.siteUrl;
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    // Static pages
    xml += url(base, '/', '1.0', 'daily');
    xml += url(base, '/tools', '0.9', 'daily');
    xml += url(base, '/categories', '0.8', 'weekly');
    xml += url(base, '/compare', '0.8', 'weekly');
    xml += url(base, '/blog', '0.8', 'daily');

    // Tool pages
    tools.forEach(t => { xml += url(base, `/tools/${t.slug}`, '0.8', 'weekly', t.updatedAt); });

    // Category pages
    categories.forEach(c => { xml += url(base, `/categories/${c.slug}`, '0.7', 'weekly', c.updatedAt); });

    // Comparison pages
    comparisons.forEach(c => { xml += url(base, `/compare/${c.slug}`, '0.7', 'weekly', c.updatedAt); });

    // Blog posts
    posts.forEach(p => { xml += url(base, `/blog/${p.slug}`, '0.7', 'weekly', p.updatedAt); });

    xml += '</urlset>';

    res.type('application/xml').send(xml);
  } catch (err) {
    res.status(500).send('Error generating sitemap');
  }
};

function url(base, path, priority, freq, lastmod) {
  let entry = `  <url>\n    <loc>${base}${path}</loc>\n`;
  if (lastmod) entry += `    <lastmod>${new Date(lastmod).toISOString().split('T')[0]}</lastmod>\n`;
  entry += `    <changefreq>${freq}</changefreq>\n`;
  entry += `    <priority>${priority}</priority>\n`;
  entry += `  </url>\n`;
  return entry;
}
