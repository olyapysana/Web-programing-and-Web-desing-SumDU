$(function () {
  $.when(typeof initializeDatabase === "function" ? initializeDatabase() : null).always(function () {
    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;

    if (!currentUser || currentUser.role !== "admin") {
      $("#deniedBox").removeClass("hidden");
      $("#adminBox").addClass("hidden");
      return;
    }

    $("#deniedBox").addClass("hidden");
    $("#adminBox").removeClass("hidden");

    $("#logoutLink").on("click", function (e) {
      e.preventDefault();
      if (typeof logoutCurrentUser === "function") logoutCurrentUser();
      window.location.href = "index.html#home";
    });

    const $statusMessage = $("#adminStatusMessage");
    const $prodForm = $("#prodForm");
    const $formTitle = $("#formTitle");
    const $saveProductBtn = $("#saveProductBtn");
    const $cancelBtn = $("#cancelBtn");
    const $searchTbl = $("#searchTbl");

    const knownImages = [
      "images/smartphone.jpg",
      "images/phone.jpg",
      "images/laptop.jpg",
      "images/comp.jpg",
      "images/tablet.jpg",
      "images/smartwatch.jpg",
      "images/headphones.jpg",
      "images/powerbank.jpg",
      "images/speaker.jpg",
      "images/TV1.jpg",
      "images/TV2.jpg",
      "images/actioncam.jpg",
      "images/camera.jpg",
      "images/ereader.jpg",
      "images/reader.jpg",
      "images/console.jpg",
      "images/gamepad.jpg",
      "images/mouse1.jpg",
      "images/mouse2.jpg",
      "images/router.jpg",
      "images/projector.jpg",
      "images/solar.jpg"
    ];
    $("#imageSuggestions").html(knownImages.map(function (src) {
      return `<option value="${src}">`;
    }).join(""));

    function showStatus(text, isError) {
      $statusMessage
        .text(text)
        .css("color", isError ? "#991b1b" : "#166534");
    }

    function slugifyCategory(title) {
      const base = title
        .toLowerCase()
        .trim()
        .replace(/[^a-zа-яіїєґ0-9]+/gi, "-")
        .replace(/^-+|-+$/g, "");
      return base || `category-${Date.now()}`;
    }

    function renderCategories() {
      const categories = getCategories();
      const products = getProducts();
      const $select = $("#pCat");
      const $chips = $("#catChips");

      const prevSelected = $select.val();
      $select.empty();
      $.each(categories, function (_, cat) {
        $("<option>", { value: cat.id, text: cat.name }).appendTo($select);
      });
      if (prevSelected && categories.some(function (c) { return c.id === prevSelected; })) {
        $select.val(prevSelected);
      }

      $chips.empty();
      if (!categories.length) {
        $chips.html("<p>Категорій поки немає.</p>");
        return;
      }

      $.each(categories, function (_, cat) {
        const count = products.filter(function (p) {
          return p.categoryId === cat.id;
        }).length;

        const $delBtn = $("<button>", {
          type: "button",
          class: "btn btn-secondary btn-sm",
          text: "×",
          title: "Видалити категорію"
        }).on("click", function () {
          handleDeleteCategory(cat.id);
        });

        $("<div>", { class: "cat-chip" })
          .append($("<span>", { text: `${cat.name} (${count}) ` }))
          .append($delBtn)
          .appendTo($chips);
      });
    }

    function handleDeleteCategory(categoryId) {
      const hasProducts = getProducts().some(function (p) {
        return p.categoryId === categoryId;
      });
      if (hasProducts) {
        showStatus("Неможливо видалити категорію, до якої прив'язані товари.", true);
        return;
      }
      const updated = getCategories().filter(function (c) {
        return c.id !== categoryId;
      });
      saveCategories(updated);
      renderCategories();
      showStatus("Категорію видалено.", false);
    }

    function renderProductsTable() {
      const products = getProducts();
      const categories = getCategories();
      const categoryMap = new Map(categories.map(function (c) {
        return [c.id, c.name];
      }));

      const query = String($searchTbl.val() || "").trim().toLowerCase();
      const filtered = products.filter(function (item) {
        if (!query) return true;
        return (
          String(item.name || "").toLowerCase().includes(query) ||
          String(item.manufacturer || "").toLowerCase().includes(query) ||
          String(categoryMap.get(item.categoryId) || "").toLowerCase().includes(query)
        );
      });

      $("#listTitle").text(`Товари (${filtered.length})`);
      const $tbody = $("#tblBody").empty();

      if (!filtered.length) {
        $tbody.html('<tr><td colspan="7" style="text-align:center;">Товарів не знайдено.</td></tr>');
        return;
      }

      $.each(filtered, function (_, item) {
        const $editBtn = $("<button>", {
          type: "button",
          class: "btn btn-secondary btn-sm",
          text: "Редагувати"
        }).on("click", function () {
          startEditProduct(item.id);
        });

        const $delBtn = $("<button>", {
          type: "button",
          class: "btn btn-secondary btn-sm",
          text: "Видалити"
        }).on("click", function () {
          deleteProduct(item.id);
        });

        const $actions = $("<div>", { css: { display: "flex", gap: "6px" } })
          .append($editBtn)
          .append($delBtn);

        $("<tr>")
          .append($("<td>").append($("<img>", {
            src: item.image || "images/smartphone.jpg",
            alt: item.name,
            css: { width: "48px", height: "36px", "object-fit": "cover", "border-radius": "6px" }
          })))
          .append($("<td>", { text: item.isNew ? `${item.name} (Новинка)` : item.name }))
          .append($("<td>", { text: categoryMap.get(item.categoryId) || item.categoryId }))
          .append($("<td>", { text: item.manufacturer }))
          .append($("<td>", { text: `${Number(item.price).toLocaleString("uk-UA")} грн` }))
          .append($("<td>", { text: `${Number(item.stock)} шт.` }))
          .append($("<td>").append($actions))
          .appendTo($tbody);
      });
    }

    function resetProductForm() {
      $("#editId").val("");
      $prodForm[0].reset();
      $formTitle.text("Додати товар");
      $saveProductBtn.text("Зберегти товар");
      $cancelBtn.addClass("hidden");
    }

    function startEditProduct(productId) {
      const product = getProducts().find(function (p) {
        return Number(p.id) === Number(productId);
      });
      if (!product) return;

      $("#editId").val(String(product.id));
      $("#pName").val(product.name);
      $("#pMan").val(product.manufacturer);
      $("#pCat").val(product.categoryId);
      $("#pImg").val(product.image);
      $("#pPrice").val(String(product.price));
      $("#pStock").val(String(product.stock));
      $("#pDesc").val(product.description);
      $("#pNew").prop("checked", Boolean(product.isNew));

      $formTitle.text(`Редагування товару #${product.id}`);
      $saveProductBtn.text("Оновити товар");
      $cancelBtn.removeClass("hidden");
      $("html, body").animate({ scrollTop: 0 }, 250);
    }

    function deleteProduct(productId) {
      const updated = getProducts().filter(function (p) {
        return Number(p.id) !== Number(productId);
      });
      saveProducts(updated);
      renderProductsTable();
      renderCategories();
      showStatus("Товар видалено з каталогу.", false);
    }

    $prodForm.on("submit", function (e) {
      e.preventDefault();

      const editId = $("#editId").val();
      const products = getProducts();

      const payload = {
        name: String($("#pName").val() || "").trim(),
        manufacturer: String($("#pMan").val() || "").trim(),
        categoryId: $("#pCat").val(),
        image: String($("#pImg").val() || "").trim(),
        price: Number($("#pPrice").val()),
        stock: Number($("#pStock").val()),
        description: String($("#pDesc").val() || "").trim(),
        isNew: $("#pNew").prop("checked")
      };

      if (!payload.name || !payload.manufacturer || !payload.categoryId || !payload.image || payload.price < 0 || payload.stock < 0) {
        showStatus("Перевірте правильність заповнення всіх полів товару.", true);
        return;
      }

      if (editId) {
        const updated = products.map(function (p) {
          return Number(p.id) === Number(editId) ? { ...p, ...payload } : p;
        });
        saveProducts(updated);
        showStatus("Товар успішно оновлено!", false);
      } else {
        const nextId = products.reduce(function (maxId, p) {
          return Math.max(maxId, Number(p.id) || 0);
        }, 0) + 1;
        products.push({ id: nextId, ...payload });
        saveProducts(products);
        showStatus("Новий товар додано до каталогу!", false);
      }

      resetProductForm();
      renderProductsTable();
      renderCategories();
    });

    $cancelBtn.on("click", resetProductForm);

    $("#catForm").on("submit", function (e) {
      e.preventDefault();
      const $input = $("#catInput");
      const name = String($input.val() || "").trim();
      if (name.length < 2) {
        showStatus("Введіть назву категорії (мінімум 2 символи).", true);
        return;
      }

      const categories = getCategories();
      if (categories.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); })) {
        showStatus("Така категорія вже існує.", true);
        return;
      }

      let id = slugifyCategory(name);
      if (categories.some(function (c) { return c.id === id; })) {
        id = `${id}-${Date.now()}`;
      }

      categories.push({ id: id, name: name });
      saveCategories(categories);
      $input.val("");
      renderCategories();
      showStatus("Нову категорію додано.", false);
    });

    $("#resetDbBtn").on("click", function () {
      $.when(resetDatabaseToDefault()).always(function () {
        resetProductForm();
        renderCategories();
        renderProductsTable();
        showStatus("Дані скинуто до початкового стану з database.json.", false);
      });
    });

    $searchTbl.on("input", renderProductsTable);

    renderCategories();
    renderProductsTable();
  });
});
