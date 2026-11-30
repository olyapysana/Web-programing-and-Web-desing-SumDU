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

$(function () {
  $.when(typeof initializeDatabase === "function" ? initializeDatabase() : null).always(function () {
    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    if (!currentUser) return;

    $("#guestCatalogBox").addClass("hidden");
    $("#catalogContent").removeClass("hidden");
    $("#navAuthItem").addClass("hidden");
    $("#navLogoutItem").removeClass("hidden");
    if (currentUser.role === "admin") {
      $("#navAdminItem").removeClass("hidden");
    }

    $("#logoutLink").on("click", function (e) {
      e.preventDefault();
      if (typeof logoutCurrentUser === "function") logoutCurrentUser();
      window.location.href = "index.html#home";
    });

    const categories = typeof getCategories === "function" ? getCategories() : [];
    let products = (typeof getProducts === "function" ? getProducts() : []).map(normalizePowerbank);
    products.sort(function (a, b) {
      return Number(Boolean(b?.isNew)) - Number(Boolean(a?.isNew));
    });
    if (typeof saveProducts === "function") saveProducts(products);

    const categoryMap = new Map(categories.map(function (c) {
      return [c.id, c.name];
    }));

    const $categoryFilter = $("#categoryFilter");
    const $manufacturerFilter = $("#manufacturerFilter");
    const $searchInput = $("#searchInput");
    const $onlyNewCheckbox = $("#onlyNewCheckbox");
    const $resetFiltersBtn = $("#resetFiltersBtn");
    const $catalogGrid = $("#catalogGrid");
    const $catalogCountText = $("#catalogCountText");
    const $cartItemsBox = $("#cartItemsBox");
    const $cartTotalText = $("#cartTotalText");
    const $cartMessage = $("#cartMessage");

    $.each(categories, function (_, cat) {
      $("<option>", { value: cat.id, text: cat.name }).appendTo($categoryFilter);
    });

    const manufacturers = [...new Set(products.map(function (p) {
      return p.manufacturer;
    }).filter(Boolean))].sort();

    $.each(manufacturers, function (_, man) {
      $("<option>", { value: man, text: man }).appendTo($manufacturerFilter);
    });

    function renderCart() {
      const cart = typeof getCart === "function" ? getCart() : [];
      const totalQty = cart.reduce(function (sum, item) {
        return sum + (Number(item.qty) || 0);
      }, 0);

      $("#navCartCount").text(String(totalQty));
      $("#barCartCount").text(String(totalQty));

      if (!cart.length) {
        $cartItemsBox.html('<p style="color: #6b7280; margin: 10px 0 0;">Кошик порожній.</p>');
        $cartTotalText.text("Разом: 0 грн");
        return;
      }

      const productMap = new Map(products.map(function (p) {
        return [Number(p.id), p];
      }));
      let totalSum = 0;
      $cartItemsBox.empty();

      $.each(cart, function (_, entry) {
        const product = productMap.get(Number(entry.productId));
        if (!product) return;
        const qty = Number(entry.qty) || 1;
        const price = Number(product.price) || 0;
        const lineSum = qty * price;
        totalSum += lineSum;

        const $row = $("<div>", { class: "cart-row" });

        const $main = $("<div>", { class: "cart-item-main" })
          .append($("<img>", { src: product.image, alt: product.name, class: "cart-thumb" }))
          .append(
            $("<div>")
              .append($("<div>", {
                css: { "font-weight": "700", "font-size": "0.9rem" },
                text: product.name
              }))
              .append($("<div>", {
                css: { "font-size": "0.82rem", color: "#4b5563" },
                text: `${price.toLocaleString("uk-UA")} грн × ${qty} = ${lineSum.toLocaleString("uk-UA")} грн`
              }))
          );

        const $qtyControls = $("<div>", { css: { display: "flex", "align-items": "center", gap: "6px" } })
          .append($("<button>", { type: "button", class: "qty-btn", "data-dec": product.id, text: "−" }))
          .append($("<span>", {
            css: { "min-width": "20px", "text-align": "center", "font-weight": "700" },
            text: String(qty)
          }))
          .append($("<button>", { type: "button", class: "qty-btn", "data-inc": product.id, text: "+" }));

        const $qtyGroup = $("<div>", { class: "cart-qty-group" })
          .append($qtyControls)
          .append($("<button>", {
            type: "button",
            class: "btn btn-secondary btn-sm",
            "data-rem": product.id,
            text: "Видалити"
          }));

        $row.append($main).append($qtyGroup).appendTo($cartItemsBox);
      });

      $cartTotalText.text(`Разом: ${totalSum.toLocaleString("uk-UA")} грн`);

      $cartItemsBox.find("[data-dec]").on("click", function () {
        const id = Number($(this).data("dec"));
        const cur = cart.find(function (x) {
          return Number(x.productId) === id;
        });
        if (typeof updateCartItemQty === "function") {
          updateCartItemQty(id, (cur?.qty || 1) - 1);
        }
        $cartMessage.text("");
        renderCart();
      });

      $cartItemsBox.find("[data-inc]").on("click", function () {
        const id = Number($(this).data("inc"));
        const product = productMap.get(id);
        const cur = cart.find(function (x) {
          return Number(x.productId) === id;
        });
        if ((cur?.qty || 0) >= Number(product?.stock ?? 0)) {
          $cartMessage.text("Досягнуто максимум наявного товару.");
          return;
        }
        if (typeof updateCartItemQty === "function") {
          updateCartItemQty(id, (cur?.qty || 0) + 1);
        }
        $cartMessage.text("");
        renderCart();
      });

      $cartItemsBox.find("[data-rem]").on("click", function () {
        const id = Number($(this).data("rem"));
        if (typeof removeFromCart === "function") removeFromCart(id);
        $cartMessage.text("");
        renderCart();
      });
    }

    function renderCatalog() {
      const query = String($searchInput.val() || "").trim().toLowerCase();
      const selectedCat = $categoryFilter.val();
      const selectedMan = $manufacturerFilter.val();
      const onlyNew = $onlyNewCheckbox.prop("checked");

      const filtered = products.filter(function (p) {
        const matchText = !query ||
          String(p.name || "").toLowerCase().includes(query) ||
          String(p.description || "").toLowerCase().includes(query);
        const matchCat = selectedCat === "all" || p.categoryId === selectedCat;
        const matchMan = selectedMan === "all" || p.manufacturer === selectedMan;
        const matchNew = !onlyNew || Boolean(p.isNew);
        return matchText && matchCat && matchMan && matchNew;
      });

      $catalogCountText.text(`Знайдено товарів: ${filtered.length}`);
      $catalogGrid.empty();

      if (!filtered.length) {
        $catalogGrid.html('<div class="info-card"><p>За обраними параметрами товарів не знайдено.</p></div>');
        return;
      }

      $.each(filtered, function (_, product) {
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
          $badges.append($("<span>", {
            class: "badge badge-manufacturer",
            text: product.manufacturer
          }));
        }

        const $infoBtn = $("<button>", {
          type: "button",
          class: "btn btn-secondary btn-sm",
          text: "Детальніше"
        }).on("click", function () {
          alert(
            `${product.name}\n\n${product.description}\n\nЦіна: ${Number(product.price).toLocaleString("uk-UA")} грн\nВ наявності: ${stock} шт.`
          );
        });

        const $addBtn = $("<button>", {
          type: "button",
          class: "btn btn-primary btn-sm",
          disabled: stock <= 0,
          text: stock > 0 ? "У кошик" : "Немає"
        }).on("click", function () {
          if (typeof addToCart !== "function") return;
          const res = addToCart(product.id, 1);
          $cartMessage.text(res.ok ? `Додано до кошика: ${product.name}` : res.message);
          renderCart();
        });

        const $footer = $("<div>", { class: "product-footer" })
          .append($("<span>", {
            class: "product-price",
            text: `${Number(product.price).toLocaleString("uk-UA")} грн`
          }))
          .append($("<div>", { class: "card-actions" }).append($infoBtn).append($addBtn));

        $("<article>", { class: "product-card" })
          .append($badges)
          .append($("<img>", { src: product.image, alt: product.name }))
          .append($("<h3>", { class: "product-title", text: product.name }))
          .append($("<p>", { class: "product-short-desc", text: product.description }))
          .append($("<p>", {
            css: { "font-size": "0.88rem", color: "#4b5563" },
            text: `В наявності: ${stock} шт.`
          }))
          .append($footer)
          .appendTo($catalogGrid);
      });
    }

    $("#clearCartBtn").on("click", function () {
      if (typeof clearCart === "function") clearCart();
      $cartMessage.text("Кошик очищено.");
      renderCart();
    });

    $resetFiltersBtn.on("click", function () {
      $searchInput.val("");
      $categoryFilter.val("all");
      $manufacturerFilter.val("all");
      $onlyNewCheckbox.prop("checked", false);
      renderCatalog();
    });

    $searchInput.on("input", renderCatalog);
    $categoryFilter.on("change", renderCatalog);
    $manufacturerFilter.on("change", renderCatalog);
    $onlyNewCheckbox.on("change", renderCatalog);

    renderCatalog();
    renderCart();
  });
});
