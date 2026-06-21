# AI Tools Directory (Go)

Full-stack AI Tools Directory rewritten in **Golang** with **Gin**, **GORM**, and **PostgreSQL**.

## Tech Stack

| Component     | Technology                              |
|---------------|----------------------------------------|
| Language      | Go 1.22+                              |
| HTTP Framework| [Gin](https://github.com/gin-gonic/gin) |
| ORM           | [GORM](https://gorm.io)               |
| Database      | PostgreSQL                             |
| Templates     | Go `html/template`                     |
| Sessions      | [gin-contrib/sessions](https://github.com/gin-contrib/sessions) (cookie store) |
| Auth          | bcrypt (golang.org/x/crypto)           |
| Markdown      | blackfriday/v2                         |

## Project Structure

```
.
├── cmd/server/
│   ├── main.go              # Entry point
│   ├── templates/            # HTML templates
│   │   ├── public/           # Public page templates
│   │   └── admin/            # Admin page templates
│   └── public/               # Static files (CSS, images)
├── internal/
│   ├── config/               # App config + DB init
│   ├── handlers/             # HTTP handlers (controllers)
│   ├── middleware/            # Auth middleware
│   ├── models/               # GORM models
│   ├── routes/               # Route registration
│   ├── services/             # Business logic
│   └── utils/                # Helpers (slug, SEO, pagination)
├── .env                      # Environment variables
├── go.mod                    # Go modules
├── Makefile                  # Build/dev commands
└── README.md
```

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# 2. Install dependencies
go mod tidy

# 3. Run (auto-migrates database)
go run cmd/server/main.go

# Or use Makefile
make dev
```

The server will start at `http://localhost:3000`.

## Features

- **Public**: Homepage, tool listing/detail, categories, comparisons, blog, search
- **Auth**: Login, register, session-based authentication
- **Reviews**: User reviews with admin approval workflow
- **Admin**: Full CRUD for tools, categories, comparisons, blog posts, ads
- **SEO**: robots.txt, sitemap.xml, JSON-LD structured data, meta tags
- **Analytics**: Page views, affiliate click tracking, search logging
- **Ads**: Banner ad management with impression/click tracking

## Migration from Node.js

| Node.js (original)        | Go (this version)           |
|---------------------------|-----------------------------|
| Express.js                | Gin                         |
| Prisma ORM                | GORM                        |
| EJS templates             | Go html/template            |
| bcryptjs                  | golang.org/x/crypto/bcrypt  |
| express-session           | gin-contrib/sessions        |
| marked (Markdown)         | blackfriday/v2              |
| slugify                   | gosimple/slug               |
| DOMPurify + jsdom         | bluemonday (HTML sanitizer) |

## Admin Access

Default admin credentials (from `.env`):
- Email: `admin@aitools.dev`
- Password: `Admin123!@#`
