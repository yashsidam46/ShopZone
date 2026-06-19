# ShopZone

A self-contained ecommerce demo: product browsing, filters, cart, auth, checkout, and order history.

## Why this version won't break the way your MERN version did

| Old problem | Fix here |
|---|---|
| MongoDB not installed → falls back to in-memory DB → data wipes on every restart | No MongoDB at all. Data is stored in plain JSON files in `server/data/`, written to disk. Restarting the server never erases anything. |
| Frontend (port 5173) and backend (port 5000) running separately → `ERR_CONNECTION_REFUSED` if you forget to start one | One server. Express serves both the API (`/api/*`) and the frontend (everything else) from the same port. Just one process to run. |
| CORS issues between two origins | Not applicable — frontend and API are the same origin. |
| Re-seeding wipes existing data, or seeds into a DB instance the server isn't using | The seed script only runs if a data file is empty. It never overwrites existing data, and it runs automatically on first boot — no separate seed step required. |

## Setup

```bash
npm install      # only needed if node_modules isn't already included
npm start
```

Then open **http://localhost:5000** — that's it. One terminal, one command, one port.

The first time you run it, it auto-seeds:
- 5 categories, 8 products
- An admin account: **admin@shopzone.com / admin123**

## Project structure

```
shopzone/
├── package.json
├── server/
│   ├── server.js        # Express app — serves API + static frontend
│   ├── db.js             # JSON file read/write helpers
│   ├── seed.js            # Seeds data only if files are empty
│   ├── middleware/auth.js # JWT auth
│   ├── data/               # Your "database" — plain JSON files, persisted to disk
│   │   ├── products.json
│   │   ├── categories.json
│   │   ├── users.json
│   │   └── orders.json
│   └── routes/
│       ├── products.js
│       ├── categories.js
│       ├── auth.js
│       └── orders.js
└── public/                # Frontend — vanilla JS SPA, no build step
    ├── index.html
    ├── style.css
    └── app.js
```

## Features

- **Home** — hero, trust badges, featured products
- **Products** — search, category filter, price range, sort (newest / price / rating)
- **Product detail** — gallery, quantity selector, stock display
- **Cart** — persists in `localStorage`, quantity controls, order summary
- **Auth** — register/login with hashed passwords (bcrypt) + JWT, no real email verification (it's a demo)
- **Checkout** — shipping form, places a real order against the JSON "database"
- **Order history** — view your past orders
- Fully responsive (mobile nav, responsive grids)

## Extending it

- To add more products, either edit `server/data/products.json` directly (server picks up the next request automatically — no restart needed since each request reads fresh from disk) or extend `server/seed.js` and delete the data files to reseed.
- To move to a real database later, only `server/db.js` needs to change — every route calls `readData()` / `writeData()`, so swapping in MongoDB/Postgres later just means rewriting those two functions.
- To deploy, this is a single Node process — works as-is on Render, Railway, Fly.io, or a basic VPS. Just set the `PORT` env var if needed.
