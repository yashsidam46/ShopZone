const express = require('express');
const router = express.Router();
const { readData, writeData, nextId } = require('../db');
const { requireAuth } = require('../middleware/auth');

// POST /api/orders — place an order (requires auth)
router.post('/', requireAuth, (req, res) => {
  const { items, shippingInfo } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Order must include at least one item' });
  }

  const products = readData('products');
  let total = 0;
  const orderItems = [];

  for (const item of items) {
    const product = products.find(p => p.id === item.productId);
    if (!product) {
      return res.status(400).json({ message: `Product ${item.productId} not found` });
    }
    const qty = Math.max(1, Number(item.quantity) || 1);
    total += product.price * qty;
    orderItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: qty,
      image: product.images[0],
    });
  }

  const orders = readData('orders');
  const order = {
    id: nextId(orders),
    userId: req.user.id,
    items: orderItems,
    total,
    status: 'placed',
    shippingInfo: shippingInfo || {},
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  writeData('orders', orders);

  res.status(201).json(order);
});

// GET /api/orders — get the logged-in user's orders
router.get('/', requireAuth, (req, res) => {
  const orders = readData('orders').filter(o => o.userId === req.user.id);
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

module.exports = router;
