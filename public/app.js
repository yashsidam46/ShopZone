/* =========================================================
   CONFIG & STATE
========================================================= */
const API = '/api';
const $app = document.getElementById('app');

const state = {
  categories: [],
  user: JSON.parse(localStorage.getItem('sz_user') || 'null'),
  token: localStorage.getItem('sz_token') || null,
  cart: JSON.parse(localStorage.getItem('sz_cart') || '[]'), // [{productId, quantity}]
};

/* =========================================================
   API HELPER
========================================================= */
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  const res = await fetch(`${API}${path}`, { ...options, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }

  if (!res.ok) {
    throw new Error((data && data.message) || `Request failed (${res.status})`);
  }
  return data;
}

/* =========================================================
   CART HELPERS
========================================================= */
function saveCart() {
  localStorage.setItem('sz_cart', JSON.stringify(state.cart));
  updateCartBadge();
}
function addToCart(productId, quantity = 1) {
  const existing = state.cart.find(i => i.productId === productId);
  if (existing) existing.quantity += quantity;
  else state.cart.push({ productId, quantity });
  saveCart();
  showToast('Added to cart');
}
function setCartQty(productId, quantity) {
  const item = state.cart.find(i => i.productId === productId);
  if (!item) return;
  item.quantity = quantity;
  if (item.quantity <= 0) state.cart = state.cart.filter(i => i.productId !== productId);
  saveCart();
}
function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.productId !== productId);
  saveCart();
}
function cartCount() {
  return state.cart.reduce((sum, i) => sum + i.quantity, 0);
}
function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  const count = cartCount();
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);
}

/* =========================================================
   AUTH HELPERS
========================================================= */
function setSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('sz_token', token);
  localStorage.setItem('sz_user', JSON.stringify(user));
  renderAuthArea();
}
function clearSession() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('sz_token');
  localStorage.removeItem('sz_user');
  renderAuthArea();
}
function renderAuthArea() {
  const desktop = document.getElementById('authArea');
  const mobile = document.getElementById('authAreaMobile');
  if (state.user) {
    const html = `
      <a href="#/orders" data-link>My Orders</a>
      <a href="#/" id="logoutBtn">Log Out (${escapeHtml(state.user.name.split(' ')[0])})</a>
    `;
    desktop.innerHTML = html;
    mobile.innerHTML = html;
  } else {
    const html = `<a href="#/login" data-link>Sign In</a> <a href="#/register" class="btn btn-primary btn-sm" data-link style="margin-left:10px;">Sign Up</a>`;
    desktop.innerHTML = html;
    mobile.innerHTML = html;
  }
  document.querySelectorAll('#logoutBtn').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      clearSession();
      navigate('/');
    });
  });
}

/* =========================================================
   TOAST
========================================================= */
let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2200);
}

/* =========================================================
   UTIL
========================================================= */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}
function formatPrice(n) {
  return '₹' + Number(n).toLocaleString('en-IN');
}
function starString(rating) {
  const full = Math.round(rating);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}
function categoryName(categoryId) {
  const cat = state.categories.find(c => c.id === categoryId);
  return cat ? cat.name : '';
}

/* =========================================================
   PRODUCT CARD (shared markup)
========================================================= */
function productCardHtml(p) {
  const discount = p.comparePrice > p.price
    ? Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100)
    : 0;
  return `
    <div class="product-card">
      <a href="#/product/${p.slug}" data-link>
        <div class="product-thumb">
          ${discount > 0 ? `<span class="product-discount">-${discount}%</span>` : ''}
          <img src="${p.images[0]}" alt="${escapeHtml(p.name)}" loading="lazy">
        </div>
      </a>
      <div class="product-body">
        <span class="product-cat">${escapeHtml(categoryName(p.categoryId))}</span>
        <a href="#/product/${p.slug}" data-link><h3 class="product-name">${escapeHtml(p.name)}</h3></a>
        <div class="product-rating"><span class="stars">${starString(p.rating)}</span> (${p.reviewCount})</div>
        <div class="product-price-row">
          <span class="product-price">${formatPrice(p.price)}</span>
          ${p.comparePrice > p.price ? `<span class="product-compare">${formatPrice(p.comparePrice)}</span>` : ''}
        </div>
        <button class="btn btn-primary btn-full btn-sm" onclick="addToCart(${p.id}); event.stopPropagation();">Add to Cart</button>
      </div>
    </div>
  `;
}

/* =========================================================
   ROUTER
========================================================= */
const routes = {
  '/': renderHome,
  '/products': renderProducts,
  '/cart': renderCart,
  '/checkout': renderCheckout,
  '/login': renderLogin,
  '/register': renderRegister,
  '/orders': renderOrders,
};

function parseHash() {
  const hash = window.location.hash.slice(1) || '/';
  const [path, queryString] = hash.split('?');
  const params = new URLSearchParams(queryString || '');
  return { path, params };
}

async function router() {
  const { path, params } = parseHash();
  window.scrollTo(0, 0);
  closeMobileNav();

  if (path.startsWith('/product/')) {
    return renderProductDetail(path.replace('/product/', ''));
  }

  const view = routes[path] || render404;
  return view(params);
}

function navigate(path) {
  window.location.hash = `#${path}`;
}

function closeMobileNav() {
  document.getElementById('mobileNav').classList.remove('open');
}

window.addEventListener('hashchange', router);

/* Intercept clicks on internal links (data-link) to use the router */
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-link]');
  if (link) {
    closeMobileNav();
  }
});

document.getElementById('mobileToggle').addEventListener('click', () => {
  document.getElementById('mobileNav').classList.toggle('open');
});

document.getElementById('searchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const q = e.target.value.trim();
    navigate(`/products?search=${encodeURIComponent(q)}`);
  }
});

/* =========================================================
   VIEW: HOME
========================================================= */
async function renderHome() {
  $app.innerHTML = `
    <section class="hero">
      <div class="hero-inner">
        <span class="hero-eyebrow">Shop the Best Deals</span>
        <h1>Quality products, unbeatable prices.</h1>
        <p>Discover amazing products across electronics, audio, wearables, and more. Free shipping on orders over ₹999.</p>
        <a href="#/products" class="btn btn-primary" data-link>Shop Now →</a>
      </div>
    </section>

    <div class="trust-strip">
      <div class="trust-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
        <div><h4>Free Shipping</h4><p>On orders over ₹999</p></div>
      </div>
      <div class="trust-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <div><h4>Secure Payment</h4><p>100% secure checkout</p></div>
      </div>
      <div class="trust-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>
        <div><h4>24/7 Support</h4><p>Dedicated support</p></div>
      </div>
      <div class="trust-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
        <div><h4>Easy Returns</h4><p>30-day return policy</p></div>
      </div>
    </div>

    <div class="page" style="padding-top:50px;">
      <div style="display:flex; justify-content:space-between; align-items:baseline;">
        <div>
          <h2 class="section-title">Featured Products</h2>
          <p class="section-sub">Hand-picked picks our customers love.</p>
        </div>
        <a href="#/products" data-link style="font-weight:700; color:var(--accent); font-size:14px;">View All →</a>
      </div>
      <div class="product-grid" id="featuredGrid">
        <div class="loading-state" style="grid-column:1/-1;"><div class="spinner"></div>Loading featured products...</div>
      </div>
    </div>
  `;

  try {
    const [featured, categories] = await Promise.all([
      api('/products/featured'),
      state.categories.length ? Promise.resolve(state.categories) : api('/categories'),
    ]);
    state.categories = categories;
    const grid = document.getElementById('featuredGrid');
    grid.innerHTML = featured.length
      ? featured.map(productCardHtml).join('')
      : `<div class="empty-state" style="grid-column:1/-1;">No featured products yet.</div>`;
  } catch (err) {
    document.getElementById('featuredGrid').innerHTML =
      `<div class="empty-state" style="grid-column:1/-1;">Couldn't load products — is the server running? (${escapeHtml(err.message)})</div>`;
  }
}

/* =========================================================
   VIEW: PRODUCTS (listing + filters)
========================================================= */
async function renderProducts(params) {
  const category = params.get('category') || 'all';
  const search = params.get('search') || '';
  const sort = params.get('sort') || 'newest';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';

  if (!state.categories.length) {
    try { state.categories = await api('/categories'); } catch (e) { /* ignore */ }
  }

  $app.innerHTML = `
    <div class="page" style="padding-top:32px;">
      <h2 class="section-title">All Products</h2>
      <p class="section-sub">${search ? `Search results for "${escapeHtml(search)}"` : 'Browse our full catalog'}</p>

      <div class="products-layout">
        <aside class="filters-card">
          <h3>Filters</h3>
          <div class="filter-group">
            <label>Category</label>
            <select id="filterCategory">
              <option value="all">All Categories</option>
              ${state.categories.map(c => `<option value="${c.slug}" ${c.slug === category ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="filter-group">
            <label>Price Range</label>
            <div class="price-range-row">
              <input type="text" id="filterMin" placeholder="Min" value="${escapeHtml(minPrice)}" inputmode="numeric">
              <input type="text" id="filterMax" placeholder="Max" value="${escapeHtml(maxPrice)}" inputmode="numeric">
            </div>
          </div>
          <div class="filter-group">
            <label>Sort By</label>
            <select id="filterSort">
              <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest</option>
              <option value="price-asc" ${sort === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
              <option value="price-desc" ${sort === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
              <option value="rating" ${sort === 'rating' ? 'selected' : ''}>Top Rated</option>
            </select>
          </div>
          <button class="btn btn-primary btn-full" id="applyFiltersBtn">Apply Filters</button>
        </aside>

        <div>
          <div class="results-bar">
            <span class="results-count" id="resultsCount">Loading...</span>
          </div>
          <div class="product-grid" id="productsGrid">
            <div class="loading-state" style="grid-column:1/-1;"><div class="spinner"></div>Loading products...</div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('applyFiltersBtn').addEventListener('click', () => {
    const qp = new URLSearchParams();
    const cat = document.getElementById('filterCategory').value;
    const min = document.getElementById('filterMin').value.trim();
    const max = document.getElementById('filterMax').value.trim();
    const srt = document.getElementById('filterSort').value;
    if (cat !== 'all') qp.set('category', cat);
    if (min) qp.set('minPrice', min);
    if (max) qp.set('maxPrice', max);
    if (srt !== 'newest') qp.set('sort', srt);
    if (search) qp.set('search', search);
    navigate(`/products?${qp.toString()}`);
  });

  try {
    const qp = new URLSearchParams();
    if (category !== 'all') qp.set('category', category);
    if (search) qp.set('search', search);
    if (sort) qp.set('sort', sort);
    if (minPrice) qp.set('minPrice', minPrice);
    if (maxPrice) qp.set('maxPrice', maxPrice);

    const products = await api(`/products?${qp.toString()}`);
    document.getElementById('resultsCount').textContent = `${products.length} product${products.length === 1 ? '' : 's'} found`;
    document.getElementById('productsGrid').innerHTML = products.length
      ? products.map(productCardHtml).join('')
      : `<div class="empty-state" style="grid-column:1/-1;">No products match your filters.</div>`;
  } catch (err) {
    document.getElementById('productsGrid').innerHTML =
      `<div class="empty-state" style="grid-column:1/-1;">Couldn't load products. (${escapeHtml(err.message)})</div>`;
    document.getElementById('resultsCount').textContent = '';
  }
}

/* =========================================================
   VIEW: PRODUCT DETAIL
========================================================= */
async function renderProductDetail(slug) {
  $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="loading-state"><div class="spinner"></div>Loading product...</div></div>`;

  let product;
  try {
    product = await api(`/products/${slug}`);
  } catch (err) {
    $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="empty-state">Product not found.</div></div>`;
    return;
  }

  if (!state.categories.length) {
    try { state.categories = await api('/categories'); } catch (e) { /* ignore */ }
  }

  const discountPct = product.comparePrice > product.price
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  $app.innerHTML = `
    <div class="page" style="padding-top:10px;">
      <p class="breadcrumb"><a href="#/" data-link>Home</a> / <a href="#/products" data-link>Products</a> / ${escapeHtml(product.name)}</p>

      <div class="detail-grid">
        <div class="detail-image"><img src="${product.images[0]}" alt="${escapeHtml(product.name)}"></div>
        <div>
          <span class="detail-cat">${escapeHtml(categoryName(product.categoryId))}</span>
          <h1 class="detail-title">${escapeHtml(product.name)}</h1>
          <div class="detail-rating"><span style="color:var(--gold);">${starString(product.rating)}</span> ${product.rating} (${product.reviewCount} reviews)</div>

          <div class="detail-price-row">
            <span class="detail-price">${formatPrice(product.price)}</span>
            ${product.comparePrice > product.price ? `<span class="detail-compare">${formatPrice(product.comparePrice)}</span><span class="detail-save">Save ${discountPct}%</span>` : ''}
          </div>

          <p class="detail-desc">${escapeHtml(product.description)}</p>

          <div class="detail-meta">
            <span><strong>Brand:</strong> ${escapeHtml(product.brand)}</span>
            <span><strong>SKU:</strong> ${escapeHtml(product.sku)}</span>
          </div>

          <div class="qty-row">
            <div class="qty-control">
              <button id="qtyMinus">−</button>
              <span id="qtyValue">1</span>
              <button id="qtyPlus">+</button>
            </div>
            <span class="stock-note">${product.inventory > 0 ? `In stock (${product.inventory} available)` : 'Out of stock'}</span>
          </div>

          <div class="detail-actions">
            <button class="btn btn-primary" id="addToCartBtn" ${product.inventory === 0 ? 'disabled' : ''}>Add to Cart</button>
            <a href="#/cart" class="btn btn-outline" data-link>View Cart</a>
          </div>
        </div>
      </div>
    </div>
  `;

  let qty = 1;
  const qtyValue = document.getElementById('qtyValue');
  document.getElementById('qtyMinus').addEventListener('click', () => {
    qty = Math.max(1, qty - 1);
    qtyValue.textContent = qty;
  });
  document.getElementById('qtyPlus').addEventListener('click', () => {
    qty = Math.min(product.inventory, qty + 1);
    qtyValue.textContent = qty;
  });
  document.getElementById('addToCartBtn').addEventListener('click', () => {
    addToCart(product.id, qty);
  });
}

/* =========================================================
   VIEW: CART
========================================================= */
async function renderCart() {
  if (state.cart.length === 0) {
    $app.innerHTML = `
      <div class="page" style="padding-top:32px;">
        <h2 class="section-title">Your Cart</h2>
        <div class="empty-state">
          Your cart is empty.<br><br>
          <a href="#/products" class="btn btn-primary" data-link>Browse Products</a>
        </div>
      </div>
    `;
    return;
  }

  $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="loading-state"><div class="spinner"></div>Loading your cart...</div></div>`;

  let products;
  try {
    products = await api('/products');
  } catch (err) {
    $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="empty-state">Couldn't load cart. (${escapeHtml(err.message)})</div></div>`;
    return;
  }

  const lineItems = state.cart
    .map(ci => ({ ...ci, product: products.find(p => p.id === ci.productId) }))
    .filter(li => li.product);

  const subtotal = lineItems.reduce((sum, li) => sum + li.product.price * li.quantity, 0);
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 99;
  const total = subtotal + shipping;

  $app.innerHTML = `
    <div class="page" style="padding-top:32px;">
      <h2 class="section-title">Your Cart</h2>
      <p class="section-sub">${cartCount()} item${cartCount() === 1 ? '' : 's'}</p>

      <div class="cart-layout">
        <div>
          ${lineItems.map(li => `
            <div class="cart-item">
              <img src="${li.product.images[0]}" alt="${escapeHtml(li.product.name)}">
              <div class="cart-item-info">
                <div class="cart-item-name">${escapeHtml(li.product.name)}</div>
                <div class="cart-item-price">${formatPrice(li.product.price)} each</div>
                <a href="#" class="cart-item-remove" data-remove="${li.product.id}">Remove</a>
              </div>
              <div class="cart-item-qty">
                <div class="qty-control">
                  <button data-qty-minus="${li.product.id}">−</button>
                  <span>${li.quantity}</span>
                  <button data-qty-plus="${li.product.id}" ${li.quantity >= li.product.inventory ? 'disabled' : ''}>+</button>
                </div>
              </div>
              <div style="font-weight:700; width:90px; text-align:right;">${formatPrice(li.product.price * li.quantity)}</div>
            </div>
          `).join('')}
        </div>

        <div class="summary-card">
          <h3>Order Summary</h3>
          <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
          <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
          <div class="summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div>
          <button class="btn btn-primary btn-full" id="checkoutBtn" style="margin-top:16px;">Proceed to Checkout</button>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-remove]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      removeFromCart(Number(el.dataset.remove));
      renderCart();
    });
  });
  document.querySelectorAll('[data-qty-minus]').forEach(el => {
    el.addEventListener('click', () => {
      const id = Number(el.dataset.qtyMinus);
      const item = state.cart.find(i => i.productId === id);
      setCartQty(id, item.quantity - 1);
      renderCart();
    });
  });
  document.querySelectorAll('[data-qty-plus]').forEach(el => {
    el.addEventListener('click', () => {
      const id = Number(el.dataset.qtyPlus);
      const item = state.cart.find(i => i.productId === id);
      setCartQty(id, item.quantity + 1);
      renderCart();
    });
  });
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!state.user) {
      showToast('Please sign in to check out');
      navigate('/login');
      return;
    }
    navigate('/checkout');
  });
}

/* =========================================================
   VIEW: CHECKOUT
========================================================= */
async function renderCheckout() {
  if (!state.user) { navigate('/login'); return; }
  if (state.cart.length === 0) { navigate('/cart'); return; }

  let products;
  try {
    products = await api('/products');
  } catch (err) {
    $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="empty-state">Couldn't load checkout. (${escapeHtml(err.message)})</div></div>`;
    return;
  }

  const lineItems = state.cart
    .map(ci => ({ ...ci, product: products.find(p => p.id === ci.productId) }))
    .filter(li => li.product);
  const subtotal = lineItems.reduce((sum, li) => sum + li.product.price * li.quantity, 0);
  const shipping = subtotal >= 999 ? 0 : 99;
  const total = subtotal + shipping;

  $app.innerHTML = `
    <div class="page" style="padding-top:32px; max-width:900px;">
      <h2 class="section-title">Checkout</h2>
      <p class="section-sub">This is a demo store — no real payment is processed.</p>

      <div class="checkout-grid">
        <div>
          <div class="checkout-section">
            <h3>Shipping Information</h3>
            <div class="field"><label>Full Name</label><input type="text" id="shipName" value="${escapeHtml(state.user.name)}"></div>
            <div class="field"><label>Address</label><input type="text" id="shipAddress" placeholder="123 Main Street"></div>
            <div class="field-row">
              <div class="field"><label>City</label><input type="text" id="shipCity"></div>
              <div class="field"><label>PIN Code</label><input type="text" id="shipPin"></div>
            </div>
            <div class="field"><label>Phone</label><input type="text" id="shipPhone"></div>
          </div>
          <div id="checkoutError" class="form-error hidden"></div>
          <button class="btn btn-primary btn-full" id="placeOrderBtn">Place Order — ${formatPrice(total)}</button>
        </div>

        <div class="summary-card">
          <h3>Order Summary</h3>
          ${lineItems.map(li => `
            <div class="summary-row"><span>${escapeHtml(li.product.name)} × ${li.quantity}</span><span>${formatPrice(li.product.price * li.quantity)}</span></div>
          `).join('')}
          <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
          <div class="summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('placeOrderBtn').addEventListener('click', async () => {
    const errEl = document.getElementById('checkoutError');
    errEl.classList.add('hidden');

    const shippingInfo = {
      name: document.getElementById('shipName').value.trim(),
      address: document.getElementById('shipAddress').value.trim(),
      city: document.getElementById('shipCity').value.trim(),
      pin: document.getElementById('shipPin').value.trim(),
      phone: document.getElementById('shipPhone').value.trim(),
    };

    if (!shippingInfo.name || !shippingInfo.address || !shippingInfo.city || !shippingInfo.pin || !shippingInfo.phone) {
      errEl.textContent = 'Please fill in all shipping fields.';
      errEl.classList.remove('hidden');
      return;
    }

    try {
      const items = lineItems.map(li => ({ productId: li.product.id, quantity: li.quantity }));
      await api('/orders', { method: 'POST', body: JSON.stringify({ items, shippingInfo }) });
      state.cart = [];
      saveCart();
      showToast('Order placed!');
      navigate('/orders');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

/* =========================================================
   VIEW: LOGIN
========================================================= */
function renderLogin() {
  $app.innerHTML = `
    <div class="form-card">
      <h2>Welcome back</h2>
      <p class="sub">Sign in to your ShopZone account.</p>
      <div id="loginError" class="form-error hidden"></div>
      <div class="field"><label>Email</label><input type="text" id="loginEmail" placeholder="you@example.com"></div>
      <div class="field"><label>Password</label><input type="password" id="loginPassword" placeholder="••••••••"></div>
      <button class="btn btn-primary btn-full" id="loginBtn">Sign In</button>
      <p class="form-foot">Don't have an account? <a href="#/register" data-link style="color:var(--accent); font-weight:600;">Sign up</a></p>
      <p class="form-foot" style="margin-top:8px;">Demo admin: admin@shopzone.com / admin123</p>
    </div>
  `;

  document.getElementById('loginBtn').addEventListener('click', async () => {
    const errEl = document.getElementById('loginError');
    errEl.classList.add('hidden');
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setSession(data.token, data.user);
      showToast(`Welcome back, ${data.user.name}!`);
      navigate('/');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

/* =========================================================
   VIEW: REGISTER
========================================================= */
function renderRegister() {
  $app.innerHTML = `
    <div class="form-card">
      <h2>Create your account</h2>
      <p class="sub">Join ShopZone in seconds.</p>
      <div id="registerError" class="form-error hidden"></div>
      <div class="field"><label>Full Name</label><input type="text" id="regName" placeholder="Jane Doe"></div>
      <div class="field"><label>Email</label><input type="text" id="regEmail" placeholder="you@example.com"></div>
      <div class="field"><label>Password</label><input type="password" id="regPassword" placeholder="At least 6 characters"></div>
      <button class="btn btn-primary btn-full" id="registerBtn">Create Account</button>
      <p class="form-foot">Already have an account? <a href="#/login" data-link style="color:var(--accent); font-weight:600;">Sign in</a></p>
    </div>
  `;

  document.getElementById('registerBtn').addEventListener('click', async () => {
    const errEl = document.getElementById('registerError');
    errEl.classList.add('hidden');
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;

    try {
      const data = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
      setSession(data.token, data.user);
      showToast(`Welcome, ${data.user.name}!`);
      navigate('/');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

/* =========================================================
   VIEW: ORDERS
========================================================= */
async function renderOrders() {
  if (!state.user) { navigate('/login'); return; }

  $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="loading-state"><div class="spinner"></div>Loading your orders...</div></div>`;

  try {
    const orders = await api('/orders');
    if (orders.length === 0) {
      $app.innerHTML = `
        <div class="page" style="padding-top:32px;">
          <h2 class="section-title">My Orders</h2>
          <div class="empty-state">No orders yet.<br><br><a href="#/products" class="btn btn-primary" data-link>Start Shopping</a></div>
        </div>
      `;
      return;
    }

    $app.innerHTML = `
      <div class="page" style="padding-top:32px; max-width:760px;">
        <h2 class="section-title">My Orders</h2>
        <p class="section-sub">${orders.length} order${orders.length === 1 ? '' : 's'}</p>
        ${orders.map(o => `
          <div class="order-card">
            <div class="order-head">
              <span class="order-id">Order #${o.id}</span>
              <span class="order-status">${escapeHtml(o.status)}</span>
            </div>
            <div class="order-date">${new Date(o.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div class="order-items-mini" style="margin-top:12px;">
              ${o.items.map(it => `<div class="order-item-mini"><span>${escapeHtml(it.name)} × ${it.quantity}</span><span>${formatPrice(it.price * it.quantity)}</span></div>`).join('')}
            </div>
            <div class="order-total">Total: ${formatPrice(o.total)}</div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (err) {
    $app.innerHTML = `<div class="page" style="padding-top:32px;"><div class="empty-state">Couldn't load orders. (${escapeHtml(err.message)})</div></div>`;
  }
}

/* =========================================================
   404
========================================================= */
function render404() {
  $app.innerHTML = `<div class="page" style="padding-top:60px;"><div class="empty-state">Page not found. <a href="#/" data-link style="color:var(--accent);">Go home</a></div></div>`;
}

/* =========================================================
   INIT
========================================================= */
renderAuthArea();
updateCartBadge();
router();
