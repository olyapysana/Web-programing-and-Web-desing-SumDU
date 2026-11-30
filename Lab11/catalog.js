// Якщо виробник Anker і це павербанк - підміняємо на Xiaomi
function normalizePowerbank(product) {
  const isAnker =
    String(product.manufacturer || "").toLowerCase() === "anker" &&
    /powerbank|павербанк|акумулятор/i.test(String(product.name || ""));
  if (!isAnker) return product;
  return {
    ...product,
    manufacturer: "Xiaomi",
    name: String(product.name || "").replace(/^Anker\s+/i, "") || "Xiaomi PowerBank 20000mAh FastCharge"
  };
}

$(async function () {
  await initializeDatabase();

  const currentUser = getCurrentUser();
  if (!currentUser) return;

  // Показуємо каталог лише авторизованим
  $("#guestCatalogBox").addClass("hidden");
  $("#catalogContent").removeClass("hidden");
  $("#navAuthItem").addClass("hidden");
  $("#navLogoutItem").removeClass("hidden");
  if (currentUser.role === "admin") {
    $("#navAdminItem").removeClass("hidden");
  }

  $("#logoutLink").on("click", function (e) {
    e.preventDefault();
    logoutCurrentUser();
    window.location.href = "index.html#home";
  });

  const categories = getCategories();
  const products = $.map(getProducts(), normalizePowerbank);
  products.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
  saveProducts(products);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  // Заповнюємо фільтри
  $.each(categories, function (_, cat) {
    $("#categoryFilter").append($("<option>", { value: cat.id, text: cat.name }));
  });

  const manufacturers = [...new Set(products.map((p) => p.manufacturer).filter(Boolean))].sort();
  $.each(manufacturers, function (_, man) {
    $("#manufacturerFilter").append($("<option>", { value: man, text: man }));
  });

  /* -- Кошик -- */

  function renderCart() {
    const cart = getCart();
    const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    $("#navCartCount, #barCartCount").text(totalQty);

    if (!cart.length) {
      $("#cartItemsBox").html('<p style="color: #6b7280; margin: 10px 0 0;">Кошик порожній.</p>');
      $("#cartTotalText").text("Разом: 0 грн");
      return;
    }

    let totalSum = 0;
    let html = "";

    $.each(cart, function (_, entry) {
      const product = products.find((p) => Number(p.id) === Number(entry.productId));
      if (!product) return;

      const qty = Number(entry.qty) || 1;
      const price = Number(product.price) || 0;
      const lineSum = qty * price;
      totalSum += lineSum;

      html += `
        <div class="cart-row">
          <div class="cart-item-main">
            <img src="${product.image}" alt="${product.name}" class="cart-thumb">
            <div>
              <div style="font-weight: 700; font-size: 0.9rem;">${product.name}</div>
              <div style="font-size: 0.82rem; color: #4b5563;">
                ${price.toLocaleString("uk-UA")} грн × ${qty} = ${lineSum.toLocaleString("uk-UA")} грн
              </div>
            </div>
          </div>
          <div class="cart-qty-group">
            <div style="display: flex; align-items: center; gap: 6px;">
              <button type="button" class="qty-btn" data-dec="${product.id}">−</button>
              <span style="min-width: 20px; text-align: center; font-weight: 700;">${qty}</span>
              <button type="button" class="qty-btn" data-inc="${product.id}">+</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-rem="${product.id}">Видалити</button>
          </div>
        </div>`;
    });

    $("#cartItemsBox").html(html);
    $("#cartTotalText").text(`Разом: ${totalSum.toLocaleString("uk-UA")} грн`);
  }

  // Кнопки кошика (делегування подій)
  $("#cartItemsBox").on("click", "[data-dec]", function () {
    const id = Number($(this).data("dec"));
    const cur = getCart().find((x) => Number(x.productId) === id);
    updateCartItemQty(id, (cur ? cur.qty : 1) - 1);
    $("#cartMessage").text("");
    renderCart();
  });

  $("#cartItemsBox").on("click", "[data-inc]", function () {
    const id = Number($(this).data("inc"));
    const product = products.find((p) => Number(p.id) === id);
    const cur = getCart().find((x) => Number(x.productId) === id);
    const qty = cur ? cur.qty : 0;

    if (qty >= Number(product.stock || 0)) {
      $("#cartMessage").text("Досягнуто максимум наявного товару.");
      return;
    }
    updateCartItemQty(id, qty + 1);
    $("#cartMessage").text("");
    renderCart();
  });

  $("#cartItemsBox").on("click", "[data-rem]", function () {
    removeFromCart($(this).data("rem"));
    $("#cartMessage").text("");
    renderCart();
  });

  $("#clearCartBtn").on("click", function () {
    clearCart();
    $("#cartMessage").text("Кошик очищено.");
    renderCart();
  });

  /* -- Каталог: пошук і фільтрація -- */

  function renderCatalog() {
    const query = $("#searchInput").val().trim().toLowerCase();
    const selectedCat = $("#categoryFilter").val();
    const selectedMan = $("#manufacturerFilter").val();
    const onlyNew = $("#onlyNewCheckbox").is(":checked");

    const filtered = $.grep(products, function (p) {
      const matchText =
        !query ||
        String(p.name || "").toLowerCase().includes(query) ||
        String(p.description || "").toLowerCase().includes(query);
      const matchCat = selectedCat === "all" || p.categoryId === selectedCat;
      const matchMan = selectedMan === "all" || p.manufacturer === selectedMan;
      const matchNew = !onlyNew || Boolean(p.isNew);
      return matchText && matchCat && matchMan && matchNew;
    });

    $("#catalogCountText").text(`Знайдено товарів: ${filtered.length}`);
    const $grid = $("#catalogGrid").empty();

    if (!filtered.length) {
      $grid.html('<div class="info-card"><p>За обраними параметрами товарів не знайдено.</p></div>');
      return;
    }

    $.each(filtered, function (_, product) {
      const stock = Number(product.stock || 0);

      const $card = $("<article>", { class: "product-card" }).html(`
        <div class="product-badges">
          ${product.isNew ? '<span class="badge">Новинка</span>' : ""}
          <span class="badge badge-category">${categoryMap.get(product.categoryId) || product.categoryId}</span>
          ${product.manufacturer ? `<span class="badge badge-manufacturer">${product.manufacturer}</span>` : ""}
        </div>
        <img src="${product.image}" alt="${product.name}">
        <h3 class="product-title">${product.name}</h3>
        <p class="product-short-desc">${product.description}</p>
        <p style="font-size: 0.88rem; color: #4b5563;">В наявності: ${stock} шт.</p>
        <div class="product-footer">
          <span class="product-price">${Number(product.price).toLocaleString("uk-UA")} грн</span>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-info="${product.id}">Детальніше</button>
            <button type="button" class="btn btn-primary btn-sm" data-add="${product.id}" ${stock <= 0 ? "disabled" : ""}>
              ${stock > 0 ? "У кошик" : "Немає"}
            </button>
          </div>
        </div>`);

      $grid.append($card);
    });
  }

  // Кнопки на картках (делегування подій)
  $("#catalogGrid").on("click", "[data-info]", function () {
    const p = products.find((x) => Number(x.id) === Number($(this).data("info")));
    alert(`${p.name}\n\n${p.description}\n\nЦіна: ${Number(p.price).toLocaleString("uk-UA")} грн\nВ наявності: ${p.stock} шт.`);
  });

  $("#catalogGrid").on("click", "[data-add]", function () {
    const p = products.find((x) => Number(x.id) === Number($(this).data("add")));
    const res = addToCart(p.id, 1);
    $("#cartMessage").text(res.ok ? `Додано до кошика: ${p.name}` : res.message);
    renderCart();
  });

  $("#searchInput").on("input", renderCatalog);
  $("#categoryFilter, #manufacturerFilter, #onlyNewCheckbox").on("change", renderCatalog);

  $("#resetFiltersBtn").on("click", function () {
    $("#searchInput").val("");
    $("#categoryFilter, #manufacturerFilter").val("all");
    $("#onlyNewCheckbox").prop("checked", false);
    renderCatalog();
  });

  renderCatalog();
  renderCart();
});
