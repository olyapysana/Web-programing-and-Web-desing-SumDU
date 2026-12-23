const API_BASE = 'api'; // Базовий шлях до серверних кінцевих точок API
const CART_KEY = 'pe_cart_v1'; // Ключ зберігання стану кошика в localStorage

async function apiRequest(endpoint, { method = 'GET', data = null } = {}) { // Уніфікований Fetch-клієнт із передачею cookie сесії та обробкою JSON-відповідей
  const options = {
    method,
    credentials: 'same-origin',
    headers: {},
  };

  if (data !== null) { // Серіалізація тіла запиту у формат JSON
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

  if (!response.ok || payload.success === false) { // Нормалізація HTTP- та прикладних помилок API
    throw new Error(payload.message || `Помилка запиту (${response.status}).`);
  }

  return payload;
}

function getCart() { // Зчитування поточного стану кошика з локального сховища браузера
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) { // Збереження масиву позицій кошика в localStorage
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function addToCart(productId, qty = 1) { // Додавання товару до кошика або інкремент його кількості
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

function updateCartQty(productId, qty) { // Оновлення кількості позиції з автоматичним видаленням нульових і від'ємних значень
  const id = Number(productId);
  const nextQty = Number(qty);
  const cart = getCart()
    .map((item) => (Number(item.productId) === id ? { ...item, qty: nextQty } : item))
    .filter((item) => item.qty > 0);
  saveCart(cart);
  return cart;
}

function clearCart() { // Повне очищення локального стану кошика
  localStorage.removeItem(CART_KEY);
}

function formatPrice(value) { // Форматування числової вартості у гривнях за локаллю uk-UA
  return `${Number(value || 0).toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} грн`;
}
