/**
 * SEO helper utilities for generating meta tags, JSON-LD, and structured data
 */
const config = require('../config');

class SeoHelper {
  /**
   * Generate meta tags object for a page
   */
  static meta({ title, description, canonical, noindex = false, ogImage, ogType = 'website' }) {
    const siteUrl = config.siteUrl;
    const fullTitle = title ? `${title} | ${config.siteName}` : config.siteName;
    const fullCanonical = canonical ? `${siteUrl}${canonical}` : siteUrl;

    return {
      title: fullTitle,
      description: description || 'Find the best AI tools for your workflow. Compare features, pricing, and reviews.',
      canonical: fullCanonical,
      noindex,
      og: {
        title: fullTitle,
        description: description || '',
        url: fullCanonical,
        image: ogImage || `${siteUrl}/images/og-default.png`,
        type: ogType,
        siteName: config.siteName,
      },
      twitter: {
        card: 'summary_large_image',
        title: fullTitle,
        description: description || '',
        image: ogImage || `${siteUrl}/images/og-default.png`,
      },
    };
  }

  /**
   * JSON-LD: WebSite + SearchAction for homepage
   */
  static websiteSchema() {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: config.siteName,
      url: config.siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${config.siteUrl}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    };
  }

  /**
   * JSON-LD: SoftwareApplication for tool detail page
   */
  static toolSchema(tool) {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: tool.name,
      description: tool.shortDescription || tool.fullDescription,
      url: `${config.siteUrl}/tools/${tool.slug}`,
      applicationCategory: 'AI Tool',
      operatingSystem: 'Web',
    };

    if (tool.logoUrl) {
      schema.image = tool.logoUrl;
    }

    if (tool.ratingAverage > 0) {
      schema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: parseFloat(tool.ratingAverage),
        ratingCount: tool.ratingCount,
        bestRating: 5,
        worstRating: 1,
      };
    }

    if (tool.startingPrice) {
      schema.offers = {
        '@type': 'Offer',
        price: parseFloat(tool.startingPrice),
        priceCurrency: tool.currency || 'USD',
      };
    }

    return schema;
  }

  /**
   * JSON-LD: Review schema
   */
  static reviewSchema(review, tool) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Review',
      itemReviewed: {
        '@type': 'SoftwareApplication',
        name: tool.name,
      },
      author: {
        '@type': 'Person',
        name: review.user?.name || 'Anonymous',
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: review.rating,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: review.content,
      datePublished: review.createdAt,
    };
  }

  /**
   * JSON-LD: Article for blog posts
   */
  static articleSchema(post) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.excerpt || post.metaDescription,
      url: `${config.siteUrl}/blog/${post.slug}`,
      image: post.coverImage || `${config.siteUrl}/images/og-default.png`,
      datePublished: post.publishedAt || post.createdAt,
      dateModified: post.updatedAt,
      author: {
        '@type': 'Person',
        name: post.author?.name || config.siteName,
      },
      publisher: {
        '@type': 'Organization',
        name: config.siteName,
        url: config.siteUrl,
      },
    };
  }

  /**
   * JSON-LD: CollectionPage for category pages
   */
  static collectionSchema(category, tools) {
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: category.name,
      description: category.description || category.metaDescription,
      url: `${config.siteUrl}/categories/${category.slug}`,
      numberOfItems: tools.length,
      itemListElement: tools.slice(0, 10).map((tool, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'SoftwareApplication',
          name: tool.name,
          url: `${config.siteUrl}/tools/${tool.slug}`,
        },
      })),
    };
  }

  /**
   * JSON-LD: ItemList for comparison pages
   */
  static comparisonSchema(comparison, tools) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: comparison.title,
      description: comparison.description || comparison.metaDescription,
      url: `${config.siteUrl}/compare/${comparison.slug}`,
      datePublished: comparison.createdAt,
      dateModified: comparison.updatedAt,
      about: tools.map(t => ({
        '@type': 'SoftwareApplication',
        name: t.name,
        url: `${config.siteUrl}/tools/${t.slug}`,
      })),
    };
  }

  /**
   * Generate breadcrumb JSON-LD
   */
  static breadcrumbSchema(items) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        item: item.url ? `${config.siteUrl}${item.url}` : undefined,
      })),
    };
  }
}

module.exports = SeoHelper;
