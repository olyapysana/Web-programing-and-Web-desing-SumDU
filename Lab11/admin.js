/* ==========================================================
   Адмін-панель: керування товарами та категоріями (jQuery)
   Залежить від: jQuery, storage.js
   ========================================================== */

$(async function () {
  await initializeDatabase();

  // Доступ лише для адміністратора
  const user = getCurrentUser();
  if (!user || user.role !== "admin") return;

  /* ---------- Дані ---------- */

  let categories = getCategories();
  let products = getProducts();

  // Зберігає все в localStorage; новинки завжди йдуть першими
  function saveAll() {
    products.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    saveCategories(categories);
    saveProducts(products);
  }

  function getNextProductId() {
    const maxId = products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0);
    return maxId + 1;
  }

  function createCategoryId(name) {
    const slug = name.toLowerCase().replace(/[^a-zа-яіїєґ0-9]+/gi, "-");
    return slug || `c-${Date.now()}`;
  }

  /* ---------- Відображення категорій ---------- */

  function renderCategories() {
    // Випадаючий список у формі товару
    const $select = $("#pCat").empty();
    $.each(categories, function (_, cat) {
      $("<option>", { value: cat.id, text: cat.name }).appendTo($select);
    });

    // Чіпи з кількістю товарів і кнопкою видалення
    const $chips = $("#catChips").empty();
    $.each(categories, function (_, cat) {
      const count = $.grep(products, (p) => p.categoryId === cat.id).length;

      $("<span>", { class: "cat-chip" })
        .append($("<span>", { text: `${cat.name} (${count})` }))
        .append($("<button>", { type: "button", text: "×", "data-del-cat": cat.id }))
        .appendTo($chips);
    });
  }

  /* ---------- Відображення таблиці товарів ---------- */

  function buildProductRow(product, categoryNames) {
    const $name = $("<td>").append($("<strong>", { text: product.name }));
    if (product.isNew) {
      $name.append($("<span>", { class: "tag-new", text: "Новинка" }));
    }

    const $actions = $("<div>", { class: "act-btns" }).append(
      $("<button>", { type: "button", class: "btn btn-secondary btn-xs", text: "Ред.", "data-edit": product.id }),
      $("<button>", { type: "button", class: "btn btn-secondary btn-xs", text: "Видалити", "data-del": product.id })
    );

    return $("<tr>").append(
      $("<td>").append($("<img>", { src: product.image, alt: product.name, class: "adm-thumb" })),
      $name,
      $("<td>", { text: categoryNames.get(product.categoryId) || product.categoryId }),
      $("<td>", { text: product.manufacturer || "—" }),
      $("<td>", { text: `${Number(product.price).toLocaleString("uk-UA")} грн` }),
      $("<td>", { text: `${product.stock ?? 0} шт.` }),
      $("<td>").append($actions)
    );
  }

  function renderTable() {
    const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
    const query = $("#searchTbl").val().trim().toLowerCase();

    const visibleProducts = $.grep(products, function (p) {
      if (!query) return true;
      return `${p.name} ${p.manufacturer}`.toLowerCase().includes(query);
    });

    $("#listTitle").text(`Товари (${products.length})`);

    const $body = $("#tblBody").empty();
    $.each(visibleProducts, function (_, product) {
      $body.append(buildProductRow(product, categoryNames));
    });
  }

  function renderAll() {
    renderCategories();
    renderTable();
  }

  /* ---------- Форма товару ---------- */

  function fillForm(product) {
    $("#editId").val(product.id);
    $("#pName").val(product.name);
    $("#pMan").val(product.manufacturer || "");
    $("#pCat").val(product.categoryId);
    $("#pImg").val(product.image);
    $("#pPrice").val(product.price);
    $("#pStock").val(product.stock ?? 0);
    $("#pDesc").val(product.description || "");
    $("#pNew").prop("checked", Boolean(product.isNew));

    $("#formTitle").text("Редагувати товар");
    $("#cancelBtn").removeClass("hidden");
  }

  function resetForm() {
    $("#editId").val("");
    $("#prodForm")[0].reset();
    $("#formTitle").text("Додати товар");
    $("#cancelBtn").addClass("hidden");
  }

  function readFormProduct() {
    const isEditing = Boolean($("#editId").val());

    return {
      id: isEditing ? Number($("#editId").val()) : getNextProductId(),
      name: $("#pName").val().trim(),
      manufacturer: $("#pMan").val().trim(),
      categoryId: $("#pCat").val(),
      image: $("#pImg").val().trim(),
      price: Number($("#pPrice").val() || 0),
      stock: Number($("#pStock").val() || 0),
      description: $("#pDesc").val().trim(),
      isNew: $("#pNew").prop("checked")
    };
  }

  /* ---------- Обробники подій ---------- */

  // Збереження товару (додавання або редагування)
  $("#prodForm").on("submit", function (e) {
    e.preventDefault();

    const item = readFormProduct();
    const isEditing = Boolean($("#editId").val());

    products = isEditing
      ? $.map(products, (p) => (p.id === item.id ? item : p))
      : [...products, item];

    saveAll();
    resetForm();
    renderAll();
  });

  $("#cancelBtn").on("click", resetForm);

  // Кнопки «Ред.» і «Видалити» в таблиці (делегування подій)
  $("#tblBody")
    .on("click", "[data-edit]", function () {
      const id = Number($(this).data("edit"));
      const product = $.grep(products, (p) => p.id === id)[0];
      if (product) fillForm(product);
    })
    .on("click", "[data-del]", function () {
      const id = Number($(this).data("del"));
      products = $.grep(products, (p) => p.id !== id);

      saveAll();
      renderAll();
    });

  // Додавання категорії
  $("#catForm").on("submit", function (e) {
    e.preventDefault();

    const name = $("#catInput").val().trim();
    if (!name) return;

    const id = createCategoryId(name);
    if (!categories.some((c) => c.id === id)) {
      categories.push({ id, name });
    }

    $("#catInput").val("");
    saveAll();
    renderCategories();
  });

  // Видалення категорії (лише якщо в ній немає товарів)
  $("#catChips").on("click", "[data-del-cat]", function () {
    const id = $(this).attr("data-del-cat"); // рядок, а не число

    if (products.some((p) => p.categoryId === id)) {
      alert("У категорії ще є товари.");
      return;
    }

    categories = $.grep(categories, (c) => c.id !== id);
    saveAll();
    renderCategories();
  });

  // Скидання даних до початкових із database.json
  $("#resetDbBtn").on("click", function () {
    localStorage.removeItem("portable_electronics_products");
    localStorage.removeItem("portable_electronics_categories");
    location.reload();
  });

  // Пошук у таблиці
  $("#searchTbl").on("input", renderTable);

  // Вихід з облікового запису
  $("#logoutLink").on("click", function (e) {
    e.preventDefault();
    logoutCurrentUser();
    location.href = "index.html#home";
  });

  /* ---------- Запуск ---------- */

  $("#deniedBox").addClass("hidden");
  $("#adminBox").removeClass("hidden");
  renderAll();
});
