const CART_PRODUCTS_CACHE_KEY = 'catalog_products_cache_v1'; // Ключ локального кешу товарів у localStorage

function normalizeProductsResponse(data) { // Уніфікація формату відповіді API каталогу до масиву товарів
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.products)) return data.products;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

function readCachedProducts() { // Зчитування кешованого списку товарів із локального сховища
  try {
    const raw = localStorage.getItem(CART_PRODUCTS_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCachedProducts(list) { // Оновлення та об'єднання локального кешу товарів за ідентифікатором
  try {
    const map = new Map();
    readCachedProducts().forEach((p) => {
      const id = Number(p && (p.id ?? p.productId));
      if (id) map.set(id, { ...p, id });
    });
    (list || []).forEach((p) => {
      const id = Number(p && (p.id ?? p.productId));
      if (id) map.set(id, { ...map.get(id), ...p, id });
    });
    const merged = Array.from(map.values());
    localStorage.setItem(CART_PRODUCTS_CACHE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return Array.isArray(list) ? list : [];
  }
}

async function loadCatalogData(filters = {}) { // Запит даних каталогу з урахуванням параметрів фільтрації
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.manufacturer && filters.manufacturer !== 'all') params.set('manufacturer', filters.manufacturer);
  if (filters.onlyNew) params.set('only_new', '1');

  const query = params.toString();
  return apiRequest(`catalog.php${query ? `?${query}` : ''}`);
}

function escapeHtml(value) { // Екранування спецсимволів для запобігання XSS-ін'єкціям
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtUah(value) { // Форматування грошової суми у гривнях за локаллю uk-UA
  const num = Number(value || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `${num.toLocaleString('uk-UA', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })} грн`;
}

function renderProductsGrid(products, $container) { // Рендеринг сітки карток товарів каталогу
  if (!$container.length) return;

  if (!products.length) {
    $container.html('<p>Товари за заданими фільтрами не знайдено.</p>');
    return;
  }

  const cards = products.map((p) => {
    const stock = Number(p.stock || 0);
    return `
      <article class="product-card" data-id="${Number(p.id)}">
        <img src="${escapeHtml(p.image || 'images/placeholder.jpg')}" alt="${escapeHtml(p.name)}" loading="lazy">
        <div class="product-badges">
          ${p.isNew ? '<span class="badge">Новинка</span>' : ''}
          <span class="badge badge-category">${escapeHtml(p.categoryName || p.categoryId || '')}</span>
          <span class="badge badge-manufacturer">${escapeHtml(p.manufacturer || '')}</span>
        </div>
        <h3 class="product-title">${escapeHtml(p.name)}</h3>
        <p class="product-short-desc">${escapeHtml(p.description || '')}</p>
        <div class="product-stock">В наявності: ${stock} шт.</div>
        <div class="product-footer">
          <span class="product-price">${fmtUah(p.price)}</span>
        </div>
        <div class="product-actions">
          <button type="button" class="btn btn-secondary btn-sm details-btn" data-id="${Number(p.id)}">Детальніше</button>
          <button type="button" class="btn btn-primary btn-sm add-to-cart-btn" data-id="${Number(p.id)}" ${stock <= 0 ? 'disabled' : ''}>
            ${stock > 0 ? 'У кошик' : 'Немає'}
          </button>
        </div>
      </article>
    `;
  }).join('');

  $container.html(cards);
}

$(async function () { // Ініціалізація каталогу, фільтрів, модального вікна та кошика
  const user = await renderAuthHeader();

  const $guestBox =$('#guestCatalogBox');
  const $catalogContent =$('#catalogContent');

  if (!user) { // Обмеження доступу до каталогу для неавторизованих відвідувачів
    $guestBox.removeClass('hidden');$catalogContent.addClass('hidden');
    return;
  }

  $guestBox.addClass('hidden');$catalogContent.removeClass('hidden');

  const $grid =$('#catalogGrid');
  const $categorySelect =$('#categoryFilter');
  const $manufacturerSelect =$('#manufacturerFilter');
  const $searchInput =$('#searchInput');
  const $onlyNewCheckbox =$('#onlyNewCheckbox');
  const $countText =$('#catalogCountText');
  const $cartItemsBox =$('#cartItemsBox');
  const $cartTotalText =$('#cartTotalText');
  const $modal =$('#productModal');

  let catalogProducts = []; // Поточна вибірка товарів за активними фільтрами
  let allProductsCache = readCachedProducts(); // Кеш усіх відомих товарів для кошика та модального вікна

  function findProductById(id) { // Пошук картки товару в поточній вибірці або локальному кеші
    const numId = Number(id);
    const sources = [catalogProducts, allProductsCache, readCachedProducts()];
    for (const list of sources) {
      const found = (list || []).find((p) => Number(p && (p.id ?? p.productId)) === numId);
      if (found) return found;
    }
    return null;
  }

  function updateCartCounters() { // Оновлення числових лічильників позицій у навігації та мета-рядку
    const totalQty = getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0);
    $('#navCartCount, #barCartCount').text(totalQty);
  }

  function renderCartPanel() { // Рендеринг вмісту кошика та перерахунок підсумкової вартості
    const cart = getCart();
    updateCartCounters();

    if (!cart.length) {
      $cartItemsBox.html('<p>Кошик порожній.</p>');
      $cartTotalText.text('Разом: 0 грн');
      return;
    }

    let totalSum = 0;
    const html = cart.map((item) => {
      const itemId = Number(item.productId ?? item.id);
      const product = findProductById(itemId);
      const price = product ? Number(product.price || 0) : 0;
      const name = product ? product.name : `Товар #${itemId}`;
      const image = product && product.image ? product.image : 'images/placeholder.jpg';
      const qty = Number(item.qty || 1);
      const lineSum = price * qty;
      totalSum += lineSum;

      return `
        <div class="cart-item" data-id="${itemId}">
          <div class="cart-item-top">
            <img src="${escapeHtml(image)}" alt="${escapeHtml(name)}" class="cart-item-img">
            <div class="cart-item-info">
              <strong>${escapeHtml(name)}</strong>
              <div class="cart-item-meta">${fmtUah(price)} × ${qty} = ${fmtUah(lineSum)}</div>
            </div>
          </div>
          <div class="cart-item-actions">
            <div class="cart-qty-group">
              <button type="button" class="btn btn-secondary btn-sm cart-dec">−</button>
              <span class="cart-qty-val">${qty}</span>
              <button type="button" class="btn btn-secondary btn-sm cart-inc">+</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm cart-remove">Видалити</button>
          </div>
        </div>
      `;
    }).join('');

    $cartItemsBox.html(html);$cartTotalText.text(`Разом: ${fmtUah(totalSum)}`);
  }

  function openProductDetails(id) { // Відкриття модального вікна з детальною інформацією про товар
    const p = findProductById(id);
    if (!p) return;

    const stock = Number(p.stock || 0);
    $('#modalTitle').text(p.name || '');
    $('#modalImg').attr('src', p.image || 'images/placeholder.jpg').attr('alt', p.name || '');
    $('#modalBadges').html(`
      ${p.isNew ? '<span class="badge">Новинка</span>' : ''}
      <span class="badge badge-category">${escapeHtml(p.categoryName || p.categoryId || '')}</span>
      <span class="badge badge-manufacturer">${escapeHtml(p.manufacturer || '')}</span>
    `);
    $('#modalDesc').text(p.description || 'Опис відсутній.');
    $('#modalStock').text(`${stock} шт.`);
    $('#modalPrice').text(fmtUah(p.price));
    $('#modalAddBtn')
      .prop('disabled', stock <= 0)
      .data('id', Number(p.id));

    $modal.removeClass('hidden');
  }

  function tryAddProductToCart(id) { // Додавання товару до кошика з перевіркою складського залишку
    const product = findProductById(id);
    const stock = product ? Number(product.stock ?? 0) : 0;
    const currentItem = getCart().find((i) => Number(i.productId ?? i.id) === Number(id));
    const currentQty = currentItem ? Number(currentItem.qty || 0) : 0;

    if (product && stock <= 0) {
      $('#cartMessage').text('Товару немає в наявності.');
      return;
    }
    if (product && currentQty >= stock) {
      $('#cartMessage').text(`Більше додати не можна: в наявності лише ${stock} шт.`);
      return;
    }

    if (product) {
      allProductsCache = writeCachedProducts([product]);
    }

    addToCart(id
