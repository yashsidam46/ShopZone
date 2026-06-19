const bcrypt = require('bcryptjs');
const { readData, writeData } = require('./db');

const categories = [
  { id: 1, name: 'Electronics', slug: 'electronics', image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400' },
  { id: 2, name: 'Audio', slug: 'audio', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400' },
  { id: 3, name: 'Wearables', slug: 'wearables', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400' },
  { id: 4, name: 'Home Office', slug: 'home-office', image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=400' },
  { id: 5, name: 'Accessories', slug: 'accessories', image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400' },
];

const products = [
  {
    id: 1, name: '4K Ultra Webcam', slug: '4k-webcam',
    description: 'Ultra HD 4K webcam with auto-focus and a noise-canceling microphone. Perfect for video calls and streaming.',
    price: 3499, comparePrice: 5999,
    images: ['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600'],
    categoryId: 1, brand: 'ClearView', sku: 'ELEC-003', inventory: 40,
    rating: 4.1, reviewCount: 34, tags: ['webcam', '4k', 'streaming'], featured: true,
  },
  {
    id: 2, name: 'Wireless Mechanical Keyboard', slug: 'wireless-mechanical-keyboard',
    description: 'Hot-swappable mechanical keyboard with tactile brown switches and per-key RGB lighting.',
    price: 4999, comparePrice: 6499,
    images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600'],
    categoryId: 4, brand: 'KeyForge', sku: 'HOME-011', inventory: 25,
    rating: 4.6, reviewCount: 112, tags: ['keyboard', 'mechanical', 'rgb'], featured: true,
  },
  {
    id: 3, name: 'Noise-Cancelling Headphones', slug: 'noise-cancelling-headphones',
    description: 'Over-ear wireless headphones with active noise cancellation and 30-hour battery life.',
    price: 7999, comparePrice: 11999,
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'],
    categoryId: 2, brand: 'EchoWave', sku: 'AUD-002', inventory: 18,
    rating: 4.7, reviewCount: 256, tags: ['headphones', 'anc', 'wireless'], featured: true,
  },
  {
    id: 4, name: 'Smart Fitness Watch', slug: 'smart-fitness-watch',
    description: 'Track heart rate, sleep, and workouts with a 7-day battery and an always-on AMOLED display.',
    price: 5499, comparePrice: 7999,
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'],
    categoryId: 3, brand: 'PulseFit', sku: 'WEAR-005', inventory: 30,
    rating: 4.4, reviewCount: 89, tags: ['watch', 'fitness', 'wearable'], featured: true,
  },
  {
    id: 5, name: 'Portable Bluetooth Speaker', slug: 'portable-bluetooth-speaker',
    description: 'Waterproof 360° speaker with deep bass and 20 hours of playtime on a single charge.',
    price: 2299, comparePrice: 3199,
    images: ['https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600'],
    categoryId: 2, brand: 'EchoWave', sku: 'AUD-009', inventory: 50,
    rating: 4.3, reviewCount: 67, tags: ['speaker', 'bluetooth', 'portable'], featured: false,
  },
  {
    id: 6, name: 'Ergonomic Office Chair', slug: 'ergonomic-office-chair',
    description: 'Breathable mesh back, adjustable lumbar support, and 4D armrests for all-day comfort.',
    price: 12999, comparePrice: 16999,
    images: ['https://images.unsplash.com/photo-1505843490578-d3c1f5ec9b5b?w=600'],
    categoryId: 4, brand: 'SitWell', sku: 'HOME-002', inventory: 12,
    rating: 4.5, reviewCount: 41, tags: ['chair', 'office', 'ergonomic'], featured: false,
  },
  {
    id: 7, name: 'USB-C Multiport Hub', slug: 'usb-c-multiport-hub',
    description: '7-in-1 hub with HDMI, 100W power delivery, SD card reader, and three USB-A ports.',
    price: 1799, comparePrice: 2499,
    images: ['https://images.unsplash.com/photo-1591290619762-d8e8a8e0e8f7?w=600'],
    categoryId: 5, brand: 'LinkPro', sku: 'ACC-014', inventory: 60,
    rating: 4.2, reviewCount: 53, tags: ['hub', 'usb-c', 'accessory'], featured: false,
  },
  {
    id: 8, name: 'Wireless Charging Pad', slug: 'wireless-charging-pad',
    description: '15W fast wireless charger compatible with all Qi-enabled phones, with a non-slip surface.',
    price: 1299, comparePrice: 1899,
    images: ['https://images.unsplash.com/photo-1591290619762-7b9c9a4b9b8b?w=600'],
    categoryId: 5, brand: 'LinkPro', sku: 'ACC-021', inventory: 75,
    rating: 4.0, reviewCount: 38, tags: ['charger', 'wireless', 'accessory'], featured: false,
  },
];

function seedIfEmpty() {
  const existingProducts = readData('products');
  const existingCategories = readData('categories');
  const existingUsers = readData('users');

  if (existingCategories.length === 0) {
    writeData('categories', categories);
    console.log(`Seeded ${categories.length} categories`);
  }

  if (existingProducts.length === 0) {
    writeData('products', products);
    console.log(`Seeded ${products.length} products`);
  }

  if (existingUsers.length === 0) {
    const passwordHash = bcrypt.hashSync('admin123', 10);
    writeData('users', [
      { id: 1, name: 'Admin', email: 'admin@shopzone.com', passwordHash, role: 'admin' },
    ]);
    console.log('Seeded admin user: admin@shopzone.com / admin123');
  }

  const existingOrders = readData('orders');
  if (!fileHasOrders()) writeData('orders', existingOrders);

  function fileHasOrders() {
    return true; // orders.json just needs to exist as []; nothing to seed
  }
}

module.exports = { seedIfEmpty };
