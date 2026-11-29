const STORAGE_KEYS = {
  PRODUCTS: "portable_electronics_products",
  CATEGORIES: "portable_electronics_categories",
  USERS: "portable_electronics_users",
  CURRENT_USER: "portable_electronics_current_user",
  CART: "portable_electronics_cart"
};

function getCartKey() {
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const userId = user?.id ?? user?.login ?? user?.email ?? "guest";
  return `${STORAGE_KEYS.CART}_${userId}`;
}

function getCart() {
  try {
    const raw = localStorage.getItem(getCartKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveCart(items) {
  try {
    localStorage.setItem(getCartKey(), JSON.stringify(Array.isArray(items) ? items : []));
  } catch (_) {}
}

function addToCart(productId, qty = 1) {
  const idNum = Number(productId);
  const addQty = Math.max(1, Number(qty) || 1);
  const products = typeof getProducts === "function" ? getProducts() : [];
  const product = products.find((p) => Number(p.id) === idNum);
  if (!product) {
    return { ok: false, message: "Товар не знайдено." };
  }

  const maxStock = Number(product.stock ?? 0);
  if (maxStock <= 0) {
    return { ok: false, message: "Товару немає в наявності." };
  }

  const cart = getCart();
  const existing = cart.find((item) => Number(item.productId) === idNum);
  const currentQty = existing ? Number(existing.qty) || 0 : 0;
  const nextQty = Math.min(maxStock, currentQty + addQty);

  if (nextQty === currentQty) {
    return { ok: false, message: `У кошику вже максимальна доступна кількість (${maxStock} шт.).` };
  }

  if (existing) {
    existing.qty = nextQty;
  } else {
    cart.push({ productId: idNum, qty: nextQty });
  }

  saveCart(cart);
  return { ok: true, cart };
}

function updateCartItemQty(productId, qty) {
  const idNum = Number(productId);
  const nextQty = Number(qty);
  let cart = getCart();

  if (nextQty <= 0) {
    cart = cart.filter((item) => Number(item.productId) !== idNum);
    saveCart(cart);
    return cart;
  }

  const products = typeof getProducts === "function" ? getProducts() : [];
  const product = products.find((p) => Number(p.id) === idNum);
  const maxStock = product ? Math.max(0, Number(product.stock ?? 0)) : nextQty;

  cart = cart
    .map((item) =>
      Number(item.productId) === idNum
        ? { ...item, qty: Math.min(maxStock || nextQty, nextQty) }
        : item
    )
    .filter((item) => item.qty > 0);

  saveCart(cart);
  return cart;
}

function removeFromCart(productId) {
  const idNum = Number(productId);
  const cart = getCart().filter((item) => Number(item.productId) !== idNum);
  saveCart(cart);
  return cart;
}

function clearCart() {
  saveCart([]);
  return [];
}
