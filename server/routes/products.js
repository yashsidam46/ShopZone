const express = require('express');
const router = express.Router();
const { readData } = require('../db');

// GET /api/products?category=&minPrice=&maxPrice=&sort=&search=
router.get('/', (req, res) => {
  let products = readData('products');
  const { category, minPrice, maxPrice, sort, search } = req.query;

  if (category && category !== 'all') {
    const categories = readData('categories');
    const cat = categories.find(c => c.slug === category);
    if (cat) products = products.filter(p => p.categoryId === cat.id);
  }

  if (minPrice) products = products.filter(p => p.price >= Number(minPrice));
  if (maxPrice) products = products.filter(p => p.price <= Number(maxPrice));

  if (search) {
    const q = search.toLowerCase();
    products = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  switch (sort) {
    case 'price-asc': products.sort((a, b) => a.price - b.price); break;
    case 'price-desc': products.sort((a, b) => b.price - a.price); break;
    case 'rating': products.sort((a, b) => b.rating - a.rating); break;
    case 'oldest': products.sort((a, b) => a.id - b.id); break;
    default: products.sort((a, b) => b.id - a.id); // newest
  }

  res.json(products);
});

// GET /api/products/featured
router.get('/featured', (req, res) => {
  const products = readData('products').filter(p => p.featured);
  res.json(products);
});

// GET /api/products/:slug
router.get('/:slug', (req, res) => {
  const products = readData('products');
  const product = products.find(p => p.slug === req.params.slug);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

module.exports = router;
