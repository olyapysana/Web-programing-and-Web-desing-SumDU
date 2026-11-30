/* ==========================================================
   Каталог товарів (jQuery)
   Залежить від: jQuery, storage.js
   ========================================================== */

let products = [];
let categoryMap = new Map();

/* ---------- Допоміжні функції ---------- */

// Павербанк Anker відображається як Xiaomi
function normalizePowerbank(product) {
  if (!product) return product;

  const isAnkerPowerbank =
    String(product.manufacturer || "").toLowerCase() === "anker" &&
    /powerbank|павербанк|акумулятор/i.test(String(product.name || ""));
  if (!isAnkerPowerbank) return product;

  return {
    ...product,
    manufacturer: "Xiaomi",
    name: String(product.name || "").replace(/^Anker\s+/i, "") || "Xiaomi PowerBank 20000mAh FastCharge"
  };
}

function formatPrice(value) {
  return `${Number(value).toLocaleString("uk-UA")} грн`;
}

function findProduct(id) {
  return $.grep(products, (p) => Number(p.id) === Number(id))[0];
}

function findCartEntry(id) {
  return $.grep(getCart(), (c) => Number(c.productId) === Number(id))[0];
}

/* ---------- Запуск ---------- */

$(function () {
  initializeDatabase().then(initCatalog);
});

function initCatalog() {
  const user = getCurrentUser();
  if (!user) return; // гість бачить лише повідомлення про вхід

  showCatalogForUser(user);
  loadProducts();
  fillFilterOptions();
  bindEvents();
  renderCatalog();
  renderCart();
}

// Перемикає блоки сторінки та пункти меню для авторизованого користувача
function showCatalogForUser(user) {
  $("#guestCatalogBox").addClass("hidden");
  $("#catalogContent").removeClass("hidden");
  $("#navAuthItem").addClass("hidden");
  $("#navLogoutItem").removeClass("hidden");

  if (user.role === "admin") {
    $("#navAdminItem").removeClass("hidden");
  }
}

function loadProducts() {
  categoryMap = new Map(getCategories().map((c) => [c.id, c.name]));

  products = $.map(getProducts(), normalizePowerbank);
  products.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
  saveProducts(products);
}

// Заповнює випадаючі списки фільтрів
function fillFilterOptions() {
  $.each(getCategories(), function (_, cat) {
    $("<option>", { value: cat.id, text: cat.name }).appendTo("#categoryFilter");
  });

  const manufacturers = [...new Set($.map(products, (p) => p.manufacturer || null))].sort();
  $.each(manufacturers, function (_, name) {
    $("<option>", { value: name, text: name }).appendTo("#manufacturerFilter");
  });
}

/* ---------- Пошук і фільтрація ---------- */

function getFilteredProducts() {
  const query = $("#searchInput").val().trim().toLowerCase();
  const category = $("#categoryFilter").val();
  const manufacturer = $("#manufacturerFilter").val();
  const onlyNew = $("#onlyNewCheckbox").prop("checked");

  return $.grep(products, function (p) {
    const matchText =
      !query ||
      String(p.name || "").toLowerCase().includes(query) ||
      String(p.description || "").toLowerCase().includes(query);
    const matchCategory = category === "all" || p.categoryId === category;
    const matchManufacturer = manufacturer === "all" || p.manufacturer === manufacturer;
    const matchNew = !onlyNew || Boolean(p.isNew);

    return matchText && matchCategory && matchManufacturer && matchNew;
  });
}

/* ---------- Відображення товарів ---------- */

function buildProductCard(product) {
  const stock = Number(product.stock ?? 0);

  const $badges = $("<div>", { class: "product-badges" });
  if (product.isNew) {
    $badges.append($("<span>", { class: "badge", text: "Новинка" }));
  }
  $badges.append($("<span>", {
    class: "badge badge-category",
    text: categoryMap.get(product.categoryId) || product.categoryId
  }));
  if (product.manufacturer) {
    $badges.append($("<span>", { class: "badge badge-manufacturer", text: product.manufacturer }));
  }

  const $infoBtn = $("<button>", {
    type: "button",
    class: "btn btn-secondary btn-sm",
    text: "Детальніше",
    "data-info": product.id
  });

  const $addBtn = $("<button>", {
    type: "button",
    class: "btn btn-primary btn-sm",
    text: stock > 0 ? "У кошик" : "Немає",
    "data-add": product.id
  }).prop("disabled", stock <= 0);

  const $footer = $("<div>", { class: "product-footer" }).append(
    $("<span>", { class: "product-price", text: formatPrice(product.price) }),
    $("<div>", { class: "card-actions" }).append($infoBtn, $addBtn)
  );

  return $("<article>", { class: "product-card" }).append(
    $badges,
    $("<img>", { src: product.image, alt: product.name }),
    $("<h3>", { class: "product-title", text: product.name }),
    $("<p>", { class: "product-short-desc", text: product.description }),
    $("<p>", { class: "product-stock", text: `В наявності: ${stock} шт.` }),
    $footer
  );
}

function renderCatalog() {
  const filtered = getFilteredProducts();
  const $grid = $("#catalogGrid").empty();

  $("#catalogCountText").text(`Знайдено товарів: ${filtered.length}`);

  if (!filtered.length) {
    $grid.append(
      $("<div>", { class: "info-card" }).append(
        $("<p>", { text: "За обраними параметрами товарів не знайдено." })
      )
    );
    return;
  }

  $.each(filtered, function (_, product) {
    $grid.append(buildProductCard(product));
  });
}

function showProductDetails(product) {
  const stock = Number(product.stock ?? 0);

  alert(
    `${product.name}\n\n${product.description}\n\n` +
    `Ціна: ${formatPrice(product.price)}\nВ наявності: ${stock} шт.`
  );
}

/* ---------- Кошик ---------- */

function buildCartRow(product, qty) {
  const lineSum = qty * Number(product.price || 0);

  const $main = $("<div>", { class: "cart-item-main" }).append(
    $("<img>", { src: product.image, alt: product.name, class: "cart-thumb" }),
    $("<div>").append(
      $("<div>", { class: "cart-item-name", text: product.name }),
      $("<div>", {
        class: "cart-item-sum",
        text: `${formatPrice(product.price)} × ${qty} = ${formatPrice(lineSum)}`
      })
    )
  );

  const $qtyControls = $("<div>", { class: "qty-controls" }).append(
    $("<button>", { type: "button", class: "qty-btn", text: "−", "data-dec": product.id }),
    $("<span>", { class: "qty-value", text: qty }),
    $("<button>", { type: "button", class: "qty-btn", text: "+", "data-inc": product.id })
  );

  const $removeBtn = $("<button>", {
    type: "button",
    class: "btn btn-secondary btn-sm",
    text: "Видалити",
    "data-rem": product.id
  });

  return $("<div>", { class: "cart-row" }).append(
    $main,
    $("<div>", { class: "cart-qty-group" }).append($qtyControls, $removeBtn)
  );
}

function renderCart() {
  const cart = getCart();
  const productMap = new Map(products.map((p) => [Number(p.id), p]));
  const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  const $box = $("#cartItemsBox").empty();

  $("#navCartCount, #barCartCount").text(totalQty);

  if (!cart.length) {
    $box.append($("<p>", { class: "cart-empty", text: "Кошик порожній." }));
    $("#cartTotalText").text("Разом: 0 грн");
    return;
  }

  let totalSum = 0;
  $.each(cart, function (_, entry) {
    const product = productMap.get(Number(entry.productId));
    if (!product) return; // пропускаємо товари, яких уже немає в каталозі

    const qty = Number(entry.qty) || 1;
    totalSum += qty * Number(product.price || 0);
    $box.append(buildCartRow(product, qty));
  });

  $("#cartTotalText").text(`Разом: ${formatPrice(totalSum)}`);
}

function setCartMessage(text) {
  $("#cartMessage").text(text);
}

/* ---------- Обробники подій ---------- */

function bindEvents() {
  // Пошук і фільтри
  $("#searchInput").on("input", renderCatalog);
  $("#categoryFilter, #manufacturerFilter").on("change", renderCatalog);
  $("#onlyNewCheckbox").on("change", renderCatalog);

  $("#resetFiltersBtn").on("click", function () {
    $("#searchInput").val("");
    $("#categoryFilter, #manufacturerFilter").val("all");
    $("#onlyNewCheckbox").prop("checked", false);
    renderCatalog();
  });

  // Кнопки на картках товарів (делегування подій)
  $("#catalogGrid")
    .on("click", "[data-info]", function () {
      showProductDetails(findProduct($(this).data("info")));
    })
    .on("click", "[data-add]", function () {
      const product = findProduct($(this).data("add"));
      const result = addToCart(product.id, 1);

      setCartMessage(result.ok ? `Додано до кошика: ${product.name}` : result.message);
      renderCart();
    });

  // Кнопки в кошику (делегування подій)
  $("#cartItemsBox")
    .on("click", "[data-dec]", function () {
      const id = $(this).data("dec");
      const entry = findCartEntry(id);

      updateCartItemQty(id, (entry ? entry.qty : 1) - 1);
      setCartMessage("");
      renderCart();
    })
    .on("click", "[data-inc]", function () {
      const id = $(this).data("inc");
      const entry = findCartEntry(id);
      const product = findProduct(id);
      const currentQty = entry ? entry.qty : 0;

      if (currentQty >= Number(product?.stock ?? 0)) {
        setCartMessage("Досягнуто максимум наявного товару.");
        return;
      }

      updateCartItemQty(id, currentQty + 1);
      setCartMessage("");
      renderCart();
    })
    .on("click", "[data-rem]", function () {
      removeFromCart($(this).data("rem"));
      setCartMessage("");
      renderCart();
    });

  $("#clearCartBtn").on("click", function () {
    clearCart();
    setCartMessage("Кошик очищено.");
    renderCart();
  });

  // Вихід з облікового запису
  $("#logoutLink").on("click", function (e) {
    e.preventDefault();
    logoutCurrentUser();
    window.location.href = "index.html#home";
  });
}
