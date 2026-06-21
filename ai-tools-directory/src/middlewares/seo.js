/**
 * SEO middleware - attaches SEO helpers and site config to all views
 */
const config = require('../config');
const SeoHelper = require('../utils/seo');
const helpers = require('../utils/helpers');

function seoMiddleware(req, res, next) {
  // Default SEO meta
  res.locals.seo = SeoHelper.meta({
    title: null,
    description: 'Find the best AI tools for your workflow. Compare features, pricing, and reviews of top AI tools.',
    canonical: req.path,
  });

  // Site config
  res.locals.site = {
    name: config.siteName,
    url: config.siteUrl,
    adsenseClientId: config.adsense.clientId,
    adsenseSlotId: config.adsense.slotId,
    gaTrackingId: config.ga.trackingId,
  };

  // Template helpers
  res.locals.helpers = {
    formatPrice: helpers.formatPrice,
    formatDate: helpers.formatDate,
    truncate: helpers.truncate,
    pricingLabel: helpers.pricingLabel,
    starRating: helpers.starRating,
  };

  // JSON-LD array for structured data
  res.locals.jsonLd = [];

  // Flash messages
  res.locals.flash = {
    success: req.flash ? req.flash('success') : [],
    error: req.flash ? req.flash('error') : [],
    info: req.flash ? req.flash('info') : [],
  };

  next();
}

module.exports = seoMiddleware;
