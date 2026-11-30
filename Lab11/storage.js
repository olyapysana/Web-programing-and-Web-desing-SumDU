const STORAGE_KEYS = {
  CATEGORIES: "portable_electronics_categories",
  PRODUCTS: "portable_electronics_products",
  USERS: "portable_electronics_users",
  CURRENT_USER: "portable_electronics_current_user",
  CART: "portable_electronics_cart"
};

/* ---------- Завантаження даних із JSON (jQuery) ---------- */

async function initializeDatabase() {
  const hasCategories = localStorage.getItem(STORAGE_KEYS.CATEGORIES) !== null;
  const hasProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS) !== null;
  const hasUsers = localStorage.getItem(STORAGE_KEYS.USERS) !== null;

  if (hasCategories && hasProducts && hasUsers) {
    return {
      categories: getCategories(),
      products: getProducts(),
      users: getUsers()
    };
  }

  try {
    // Читаємо database.json за допомогою jQuery
    const data = await $.getJSON("database.json");

    if (!hasCategories) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(data.categories || []));
    }
    if (!hasProducts) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(data.products || []));
    }
    if (!hasUsers) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(data.users || []));
    }
  } catch (error) {
    console.error("Помилка ініціалізації даних:", error);
  }

  return {
    categories: getCategories(),
    products: getProducts(),
    users: getUsers()
  };
}

/* ---------- Категорії, товари, користувачі ---------- */

function getCategories() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || "[]");
}

function saveCategories(categories) {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

function getProducts() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || "[]");
}

function saveProducts(products) {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

/* ---------- Поточний користувач ---------- */

function getCurrentUser() {
  const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  return raw ? JSON.parse(raw) : null;
}

function setCurrentUser(user) {
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
}

function logoutCurrentUser() {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

function resetDatabaseToDefault() {
  localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
  localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
  localStorage.removeItem(STORAGE_KEYS.USERS);
  return initializeDatabase();
}

/* ---------- Кошик (окремий для кожного користувача) ---------- */

function getCartKey() {
  const user = getCurrentUser();
  const suffix = user?.id ?? user?.login ?? user?.email ?? "guest";
  return `${STORAGE_KEYS.CART}_${suffix}`;
}

function getCart() {
  const raw = localStorage.getItem(getCartKey());
  return raw ? JSON.parse(raw) : [];
}

function saveCart(cart) {
  localStorage.setItem(getCartKey(), JSON.stringify(cart));
}

function addToCart(productId, qty = 1) {
  const id = Number(productId);
  const addQty = Math.max(1, Number(qty) || 1);
  const product = getProducts().find((p) => Number(p.id) === id);
  if (!product) return { ok: false, message: "Товар не знайдено." };

  const stock = Number(product.stock ?? 0);
  if (stock <= 0) return { ok: false, message: "Товару немає в наявності." };

  const cart = getCart();
  const item = cart.find((c) => Number(c.productId) === id);
  const nextQty = Math.min(stock, (item?.qty || 0) + addQty);

  if (item && nextQty === item.qty) {
    return { ok: false, message: `Максимум у кошику: ${stock} шт.` };
  }

  if (item) item.qty = nextQty;
  else cart.push({ productId: id, qty: nextQty });

  saveCart(cart);
  return { ok: true, cart };
}

function updateCartItemQty(productId, qty) {
  const id = Number(productId);
  const nextQty = Number(qty);
  if (nextQty <= 0) {
    return removeFromCart(id);
  }

  const product = getProducts().find((p) => Number(p.id) === id);
  const maxStock = product ? Math.max(0, Number(product.stock ?? 0)) : nextQty;
  const cart = getCart().map((c) =>
    Number(c.productId) === id ? { ...c, qty: Math.min(maxStock || nextQty, nextQty) } : c
  );

  saveCart(cart);
  return cart;
}

function removeFromCart(productId) {
  const id = Number(productId);
  const cart = getCart().filter((c) => Number(c.productId) !== id);
  saveCart(cart);
  return cart;
}

function clearCart() {
  saveCart([]);
  return [];
}

function getCartTotal() {
  const map = new Map(getProducts().map((p) => [Number(p.id), p]));
  return getCart().reduce((sum, c) => {
    const p = map.get(Number(c.productId));
    return sum + (p ? Number(p.price || 0) * Number(c.qty || 0) : 0);
  }, 0);
}
