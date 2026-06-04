# Inventra — Inventory & Sales Management System

Full-stack MVP built with React (Vite) + Express.js + PostgreSQL (Neon) + Knex.

## 🚀 Quick Start

### 1. Clone & install
```bash
# Install server dependencies
cd server && npm install

# Install client dependencies  
cd ../client && npm install
```

### 2. Configure environment

**Server** – create `server/.env`:
```
PORT=5000
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

**Client** – create `client/.env`:
```
VITE_API_URL=http://localhost:5000/api
```

### 3. Run migrations & seed
```bash
cd server
npm run migrate   # Creates all tables
npm run seed      # Adds demo data
```

Demo login: `admin@example.com` / `password123`

### 4. Start development servers
```bash
# Terminal 1 – Backend
cd server && npm run dev

# Terminal 2 – Frontend
cd client && npm run dev
```

Frontend → http://localhost:5173  
Backend  → http://localhost:5000

---

## 📁 Project Structure

```
inventory-system/
├── client/                  # React (Vite) frontend
│   ├── src/
│   │   ├── components/      # Layout, UI primitives, route guards
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # One file per page/route
│   │   └── services/        # Axios API instance
│   └── vite.config.js
│
└── server/                  # Express.js backend
    └── src/
        ├── controllers/     # Business logic
        ├── db/              # Knex connection, migrate.js, seed.js
        ├── middlewares/     # Auth & validation
        ├── routes/          # Route definitions
        └── index.js         # App entry point
```

---

## 🛣️ API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET  | `/api/auth/me` | Current user |
| GET  | `/api/dashboard` | Stats + charts |
| GET/POST/PUT/DELETE | `/api/products` | Product CRUD |
| GET  | `/api/inventory` | Stock levels |
| POST | `/api/inventory/adjust` | Stock adjustment |
| GET  | `/api/inventory/movements` | Movement log |
| GET/POST/PUT/DELETE | `/api/customers` | Customer CRUD |
| GET  | `/api/sales` | Sales list |
| GET  | `/api/sales/:id` | Sale detail |
| POST | `/api/sales` | Create sale |

---

## 🚢 Deployment

### Backend → Render
1. Push to GitHub
2. Create a new Web Service on Render
3. Set **Root Directory**: `server`
4. **Build command**: `npm install`
5. **Start command**: `npm start`
6. Add environment variables from `server/.env`

### Frontend → Vercel
1. Import repo on Vercel
2. Set **Root Directory**: `client`
3. Add env var: `VITE_API_URL=https://your-render-url.onrender.com/api`
4. Deploy
