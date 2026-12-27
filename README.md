# INNOVATECH

> Online store for technology products — phones, laptops, gaming, audio and accessories.

![Status](https://img.shields.io/badge/status-in%20development-orange)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

INNOVATECH started as a school project built with plain HTML, CSS and JavaScript. It is being rebuilt, step by step, into a full-stack e-commerce application. This repository documents the whole process, from the original code to a production-ready store.

**Live demo:** https://innovatech-sv.netlify.app

---

## Features

- Catalog with **290 products** in **19 categories**, loaded from a single JSON source
- Client-side routing: home, category, product, cart, checkout, favorites and 404 pages
- Filters by brand, price range and offers, with sorting — all stored in the URL, so results can be shared
- Search with autocomplete, accent-insensitive matching and full keyboard support
- Shopping cart and favorites with global state, persisted in `localStorage`
- Demo checkout with form validation (no real payments or card data)
- Mobile-first responsive layout
- Accessibility: semantic HTML, skip link, visible focus, ARIA live regions, AA color contrast
- Code-split routes, lazy-loaded images, error boundary and loading / empty / error states

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | React 19, TypeScript |
| Routing | React Router |
| State | Zustand (with persistence) |
| Styles | CSS with design tokens (custom properties) |
| Tooling | Vite, Oxlint |
| Hosting | Netlify |

## Getting started

```bash
git clone https://github.com/ANDRES242008/innovatech.git
cd innovatech/frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Project structure

```
innovatech/
├── frontend/            # React application (current version)
│   ├── public/          # Product data (JSON) and images
│   └── src/
│       ├── lib/         # Pure functions: formatting, filters, validation
│       ├── hooks/       # Data hooks
│       ├── store/       # Global state: cart, favorites, notifications
│       ├── components/  # Reusable UI
│       └── pages/       # One component per route
├── legacy/              # v1.0: the cleaned-up HTML/CSS/JS version
└── netlify.toml         # Build and deploy configuration
```

## Design

UI wireframes and design system made in Figma before coding:
[View Figma file](https://www.figma.com/design/FNCgVHvDRfqQDyVQJFYH2M)

## Roadmap

The project is being rebuilt in five phases (~21 days each).

- [x] **Phase 1 — Cleanup:** fix encoding, broken links and images; single product data source; deploy
- [x] **Phase 2 — Frontend:** React + TypeScript, routing, filters, search, cart, responsive design, accessibility
- [ ] **Phase 3 — Backend:** Node.js + Express API, PostgreSQL + Prisma, user authentication
- [ ] **Phase 4 — Commerce:** checkout, Stripe payments (test mode), orders, admin dashboard
- [ ] **Phase 5 — Quality:** automated tests, CI/CD, performance, security, final release

Version history is tracked with Git tags:

| Tag | Version |
| --- | --- |
| `v0-escolar` | Original school project |
| `v1.0` | Cleaned-up vanilla HTML/CSS/JS |
| `v2.0` | React + TypeScript frontend |

## Disclaimer

This is a **portfolio / demo project**. No real sales are processed. Product names, brands and images belong to their respective owners and are used for demonstration purposes only.

## Author

**Andres Marroquin** — [@ANDRES242008](https://github.com/ANDRES242008)
