# INNOVATECH

> Online store for technology products — phones, laptops, gaming, audio and accessories.

![Status](https://img.shields.io/badge/status-in%20development-orange)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)

INNOVATECH started as a school project built with plain HTML, CSS and JavaScript. It is being rebuilt, step by step, into a full-stack e-commerce application. This repository documents the whole process, from the original code to a production-ready store.

**Live demo:** https://innovatech-sv.netlify.app · **API docs:** https://innovatech-sv.netlify.app/api/docs

Demo accounts (password `Demo1234`):

- Customer: `demo@innovatech.test`
- Admin dashboard, read-only: `admin-demo@innovatech.test`

Stripe test card, when Stripe is enabled: `4242 4242 4242 4242`, any future date, any CVC. Otherwise the store uses a simulated payment page. No real payments are ever taken.

The API runs on a free instance that sleeps when idle, so the first request can take up to a minute.

---

## Features

**Store**

- Catalog with **290 products** in **19 categories**
- Filters by brand, price range and offers, with sorting — all stored in the URL, so results can be shared
- Search with autocomplete, accent-insensitive matching and full keyboard support
- Shopping cart and favorites; the cart is saved to the user's account and merged on login
- Verified-purchase reviews with star ratings
- Mobile-first responsive layout and accessibility (semantic HTML, visible focus, ARIA live regions, AA contrast)

**Accounts**

- Sign up, log in and log out; profile, password change and saved addresses
- Sessions in an `httpOnly` cookie signed with JWT; passwords hashed with bcrypt

**Checkout and orders**

- Stripe Checkout in test mode, confirmed by a signed webhook, with a simulated payment fallback
- Stock is reserved atomically: concurrent buyers cannot oversell the last unit
- Idempotent order creation: double clicks and retries produce a single order
- Unpaid orders expire and release their stock; order history with status tracking
- Shipping cost by department, 13% VAT breakdown, confirmation email with Resend

**Admin dashboard**

- Sales chart, best sellers, low-stock list
- Order management as a state machine, with refunds on cancellation
- Product management with signed image uploads to Cloudinary
- Public demo admin is read-only and never sees customers' personal data

**API**

- REST API with search, filtering, sorting and pagination done in the database
- Every input validated with Zod; consistent JSON errors with per-field messages
- Interactive OpenAPI (Swagger) documentation
- PostgreSQL schema managed with Prisma migrations and an idempotent seed script

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | React 19, TypeScript, React Router, Zustand |
| Styles | CSS with design tokens (custom properties) |
| API | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL, Prisma |
| Payments and services | Stripe (test mode), Resend, Cloudinary — all optional |
| Auth | JWT in httpOnly cookies, bcrypt |
| Tooling | Vite, Oxlint, tsx, esbuild |
| Hosting | Netlify (frontend), Render (API), Neon (database) |

## Getting started

You need Node.js 22+ and a PostgreSQL database (a free [Neon](https://neon.com) project works).

```bash
git clone https://github.com/ANDRES242008/innovatech.git
cd innovatech

# 1. API
cd backend
npm install
cp .env.example .env        # fill in DATABASE_URL and JWT_SECRET
npm run db:desplegar        # create the tables
npm run db:seed             # load products and the demo accounts
npm run db:demo             # optional: sample orders for the dashboard
npm run dev                 # http://localhost:3000

# 2. Frontend (in another terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

## Project structure

```
innovatech/
├── frontend/            # React application
│   ├── public/images/   # Product images
│   └── src/
│       ├── lib/         # API client, formatting, filters, validation
│       ├── hooks/       # Data hooks
│       ├── store/       # Global state: session, cart, favorites, notifications
│       ├── components/  # Reusable UI
│       └── pages/       # One component per route
├── backend/             # REST API
│   ├── prisma/          # Schema, migrations and seed data
│   └── src/
│       ├── rutas/       # One file per resource
│       ├── middlewares/ # Authentication and error handling
│       └── lib/         # Sessions, passwords, validation
├── legacy/              # v1.0: the cleaned-up HTML/CSS/JS version
├── netlify.toml         # Frontend build + API proxy
└── render.yaml          # API deployment
```

## Design

UI wireframes and design system made in Figma before coding:
[View Figma file](https://www.figma.com/design/FNCgVHvDRfqQDyVQJFYH2M)

## Roadmap

The project is being rebuilt in five phases (~21 days each).

- [x] **Phase 1 — Cleanup:** fix encoding, broken links and images; single product data source; deploy
- [x] **Phase 2 — Frontend:** React + TypeScript, routing, filters, search, cart, responsive design, accessibility
- [x] **Phase 3 — Backend:** Node.js + Express API, PostgreSQL + Prisma, user authentication
- [x] **Phase 4 — Commerce:** checkout, Stripe payments (test mode), orders, reviews, admin dashboard
- [ ] **Phase 5 — Quality:** automated tests, CI/CD, performance, security, final release

Version history is tracked with Git tags:

| Tag | Version |
| --- | --- |
| `v0-escolar` | Original school project |
| `v1.0` | Cleaned-up vanilla HTML/CSS/JS |
| `v3.0` | React + TypeScript frontend, REST API, database, accounts, payments, orders and admin dashboard |

## Disclaimer

This is a **portfolio / demo project**. No real sales are processed. Product names, brands and images belong to their respective owners and are used for demonstration purposes only.

## Author

**Andres Marroquin** — [@ANDRES242008](https://github.com/ANDRES242008)
