const STORAGE_KEYS = {
  CATEGORIES: "portable_electronics_categories",
  PRODUCTS: "portable_electronics_products",
  USERS: "portable_electronics_users",
  CURRENT_USER: "portable_electronics_current_user"
};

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
    const response = await fetch("database.json");
    if (!response.ok) {
      throw new Error("Не вдалося завантажити database.json");
    }
    const data = await response.json();

    if (!hasCategories) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(data.categories || []));
    }
    if (!hasProducts) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(data.products || []));
    }
    if (!hasUsers) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(data.users || []));
    }

    return {
      categories: getCategories(),
      products: getProducts(),
      users: getUsers()
    };
  } catch (error) {
    console.error("Помилка ініціалізації даних:", error);
    return {
      categories: getCategories(),
      products: getProducts(),
      users: getUsers()
    };
  }
}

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
