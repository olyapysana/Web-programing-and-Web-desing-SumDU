const API_BASE = 'api';
const CART_KEY = 'pe_cart_v1';

async function apiRequest(endpoint, { method = 'GET', data = null } = {}) {
  const options = {
    method,
    credentials: 'same-origin',
    headers: {},
  };

  if (data !== null) {
    options.headers['Content-Type'] = 'application/json; charset=utf-8';
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_BASE}/${endpoint}`, options);
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Сервер повернув некоректну відповідь.');
  }

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || `Помилка запиту (${response.status}).`);
  }

  return payload;
}

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function addToCart(productId, qty = 1) {
  const id = Number(productId);
  const delta = Math.max(1, Number(qty) || 1);
  const cart = getCart();
  const existing = cart.find((item) => Number(item.productId) === id);

  if (existing) {
    existing.qty += delta;
  } else {
    cart.push({ productId: id, qty: delta });
  }
  saveCart(cart);
  return cart;
}

function updateCartQty(productId, qty) {
  const id = Number(productId);
  const nextQty = Number(qty);
  const cart = getCart()
    .map((item) => (Number(item.productId) === id ? { ...item, qty: nextQty } : item))
    .filter((item) => item.qty > 0);
  saveCart(cart);
  return cart;
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
}

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} грн`;
}
