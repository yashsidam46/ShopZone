const express = require('express');
const cors = require('cors');
const path = require('path');

const { seedIfEmpty } = require('./seed');

const PORT = process.env.PORT || 5000;
const app = express();

app.use(cors());
app.use(express.json());

// Seed data files only if they're empty — never overwrites existing data
seedIfEmpty();

// API routes
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/orders', require('./routes/orders'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Serve the frontend (built as static files — same origin as the API, so no CORS issues)
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
app.use(express.static(PUBLIC_DIR));

// SPA fallback — anything not matched above (and not /api/*) returns index.html
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 ShopZone running at http://localhost:${PORT}`);
  console.log(`📦 Data stored in server/data/*.json (persists across restarts)`);
  console.log(`👤 Admin login: admin@shopzone.com / admin123\n`);
});
