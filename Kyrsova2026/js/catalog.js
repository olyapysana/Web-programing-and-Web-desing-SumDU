const CART_PRODUCTS_CACHE_KEY = 'catalog_products_cache_v1';

function normalizeProductsResponse(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.products)) return data.products;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

function readCachedProducts() {
  try {
    const raw = localStorage.getItem(CART_PRODUCTS_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCachedProducts(list) {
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

async function loadCatalogData(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.manufacturer && filters.manufacturer !== 'all') params.set('manufacturer', filters.manufacturer);
  if (filters.onlyNew) params.set('only_new', '1');

  const query = params.toString();
  return apiRequest(`catalog.php${query ? `?${query}` : ''}`);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtUah(value) {
  const num = Number(value || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `${num.toLocaleString('uk-UA', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })} грн`;
}

function renderProductsGrid(products, $container) {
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

$(async function () {
  const user = await renderAuthHeader();

  const $guestBox = $('#guestCatalogBox');
  const $catalogContent = $('#catalogContent');

  if (!user) {
    $guestBox.removeClass('hidden');
    $catalogContent.addClass('hidden');
    return;
  }

  $guestBox.addClass('hidden');
  $catalogContent.removeClass('hidden');

  const $grid = $('#catalogGrid');
  const $categorySelect = $('#categoryFilter');
  const $manufacturerSelect = $('#manufacturerFilter');
  const $searchInput = $('#searchInput');
  const $onlyNewCheckbox = $('#onlyNewCheckbox');
  const $countText = $('#catalogCountText');
  const $cartItemsBox = $('#cartItemsBox');
  const $cartTotalText = $('#cartTotalText');
  const $modal = $('#productModal');

  let catalogProducts = [];
  let allProductsCache = readCachedProducts();

  function findProductById(id) {
    const numId = Number(id);
    const sources = [catalogProducts, allProductsCache, readCachedProducts()];
    for (const list of sources) {
      const found = (list || []).find((p) => Number(p && (p.id ?? p.productId)) === numId);
      if (found) return found;
    }
    return null;
  }

  function updateCartCounters() {
    const totalQty = getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0);
    $('#navCartCount, #barCartCount').text(totalQty);
  }

  function renderCartPanel() {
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

    $cartItemsBox.html(html);
    $cartTotalText.text(`Разом: ${fmtUah(totalSum)}`);
  }

  function openProductDetails(id) {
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

  function tryAddProductToCart(id) {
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

    addToCart(id, 1);
    renderCartPanel();
    $('#cartMessage').text(`Додано до кошика: ${product ? product.name : `Товар #${id}`}`);
  }

  async function refreshCatalog() {
    try {
      const q = String($searchInput.val() || '').trim();
      const category = $categorySelect.val() || 'all';
      const manufacturer = $manufacturerSelect.val() || 'all';
      const onlyNew = Boolean($onlyNewCheckbox.is(':checked'));

      const data = await loadCatalogData({ q, category, manufacturer, onlyNew });
      catalogProducts = normalizeProductsResponse(data);
      allProductsCache = writeCachedProducts(catalogProducts);

      if ($categorySelect.length && $categorySelect.children().length <= 1) {
        (data.categories || []).forEach((c) => {
          $categorySelect.append(`<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`);
        });
      }

      if ($manufacturerSelect.length && $manufacturerSelect.children().length <= 1) {
        (data.manufacturers || []).forEach((m) => {
          $manufacturerSelect.append(`<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`);
        });
      }

      renderProductsGrid(catalogProducts, $grid);
      $countText.text(`Знайдено товарів: ${catalogProducts.length}`);
      renderCartPanel();
    } catch (err) {
      $grid.html(`<p style="color:#c62828;">${escapeHtml(err.message)}</p>`);
    }
  }

  $categorySelect.on('change', refreshCatalog);
  $manufacturerSelect.on('change', refreshCatalog);
  $onlyNewCheckbox.on('change', refreshCatalog);
  $searchInput.on('input', refreshCatalog);

  $('#resetFiltersBtn').on('click', function () {
    $searchInput.val('');
    $categorySelect.val('all');
    $manufacturerSelect.val('all');
    $onlyNewCheckbox.prop('checked', false);
    refreshCatalog();
  });

  $grid.on('click', '.details-btn', function () {
    openProductDetails(Number($(this).data('id')));
  });

  $('#closeModalBtn').on('click', function () {
    $modal.addClass('hidden');
  });

  $modal.on('click', function (e) {
    if (e.target === this) $modal.addClass('hidden');
  });

  $('#modalAddBtn').on('click', function () {
    tryAddProductToCart(Number($(this).data('id')));
    $modal.addClass('hidden');
  });

  $grid.on('click', '.add-to-cart-btn', function () {
    tryAddProductToCart(Number($(this).data('id')));
  });

  $cartItemsBox.on('click', '.cart-inc', function () {
    tryAddProductToCart(Number($(this).closest('.cart-item').data('id')));
  });

  $cartItemsBox.on('click', '.cart-dec', function () {
    const id = Number($(this).closest('.cart-item').data('id'));
    const current = getCart().find((i) => Number(i.productId ?? i.id) === id);
    if (!current) return;
    updateCartQty(id, Number(current.qty) - 1);
    renderCartPanel();
  });

  $cartItemsBox.on('click', '.cart-remove', function () {
    const id = Number($(this).closest('.cart-item').data('id'));
    updateCartQty(id, 0);
    renderCartPanel();
    $('#cartMessage').text('Товар видалено з кошика.');
  });

  $('#clearCartBtn').on('click', function () {
    clearCart();
    renderCartPanel();
    $('#cartMessage').text('Кошик очищено.');
  });

  updateCartCounters();
  try {
    const allData = await loadCatalogData();
    allProductsCache = writeCachedProducts(normalizeProductsResponse(allData));
  } catch {
    allProductsCache = readCachedProducts();
  }

  await refreshCatalog();

  const catParam = new URLSearchParams(location.search).get('category');
  if (catParam && $categorySelect.find(`option[value="${catParam}"]`).length) {
    $categorySelect.val(catParam);
    await refreshCatalog();
  }
});
