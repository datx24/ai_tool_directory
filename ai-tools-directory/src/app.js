/**
 * AI Tools Directory - Main Application Entry Point
 * Express.js MVC with EJS, Prisma, PostgreSQL
 */
require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const compression = require('compression');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const config = require('./config');
const { attachUser } = require('./middlewares/auth');
const seoMiddleware = require('./middlewares/seo');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();

// ─── Security ────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // Relaxed for inline styles/scripts in dev
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());

// ─── View Engine ─────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── Static Files ────────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'public'), {
  maxAge: config.env === 'production' ? '30d' : '0',
  etag: true,
}));

// ─── Body Parsing ────────────────────────────────────
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// ─── Session ─────────────────────────────────────────
app.use(session({
  secret: config.session.secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: config.env === 'production',
    httpOnly: true,
    maxAge: config.session.maxAge,
    sameSite: 'lax',
  },
}));

app.use(flash());

// ─── Global Middleware ───────────────────────────────
app.use(attachUser);
app.use(seoMiddleware);

// ─── Routes ──────────────────────────────────────────
app.use('/', publicRoutes);
app.use('/admin', adminRoutes);

// ─── Error Handling ──────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ────────────────────────────────────
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`\n🚀 AI Tools Directory running at ${config.siteUrl}`);
  console.log(`   Environment: ${config.env}`);
  console.log(`   Port: ${PORT}\n`);
});

module.exports = app;
