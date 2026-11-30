document.addEventListener("DOMContentLoaded", async () => {
  await initializeDatabase();

  const currentUser = getCurrentUser();
  if (!currentUser) {
    window.location.href = "auth.html";
    return;
  }

  if (currentUser.role !== "admin") {
    window.location.href = "catalog.html";
    return;
  }

  document.getElementById("userBadge").textContent = `Адміністратор: ${currentUser.login}`;
  document.getElementById("logoutLink").addEventListener("click", (e) => {
    e.preventDefault();
    logoutCurrentUser();
    window.location.href = "index.html";
  });

  const statusMessage = document.getElementById("adminStatusMessage");
  const productForm = document.getElementById("productForm");
  const productFormTitle = document.getElementById("productFormTitle");
  const saveProductBtn = document.getElementById("saveProductBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const categoryForm = document.getElementById("categoryForm");
  const resetDataBtn = document.getElementById("resetDataBtn");

  //  datalist заповнюється усіма доступними фото з папки images/
  const datalist = document.getElementById("imageSuggestions");
  if (datalist) {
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
    datalist.innerHTML = knownImages.map((src) => `<option value="${src}">`).join("");
  }

  function showStatus(text, type = "success-msg") {
    statusMessage.textContent = text;
    statusMessage.className = `status-message ${type}`;
  }

  function setError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    err.textContent = message;
    if (message) {
      input.classList.add("input-error");
    } else {
      input.classList.remove("input-error");
    }
  }

  function slugifyCategory(title) {
    const base = title
      .toLowerCase()
      .trim()
      .replace(/[^a-zа-яіїєґ0-9]+/gi, "-")
      .replace(/^-+|-+$/g, "");
    return base || `category-${Date.now()}`;
  }

  function renderCategoryOptionsAndList() {
    const categories = getCategories();
    const selectEl = document.getElementById("productCategory");
    const listEl = document.getElementById("adminCategoryList");
    const products = getProducts();

    const selectedValue = selectEl.value;
    selectEl.innerHTML = "";
    categories.forEach((cat) => {
      const option = document.createElement("option");
      option.value = cat.id;
      option.textContent = cat.name;
      selectEl.appendChild(option);
    });
    if (selectedValue && categories.some((c) => c.id === selectedValue)) {
      selectEl.value = selectedValue;
    }

    listEl.innerHTML = "";
    if (categories.length === 0) {
      listEl.innerHTML = "<li>Категорій поки немає.</li>";
      return;
    }

    categories.forEach((cat) => {
      const li = document.createElement("li");
      const usedCount = products.filter((p) => p.categoryId === cat.id).length;

      const labelSpan = document.createElement("span");
      labelSpan.textContent = `${cat.name} (${usedCount} шт.)`;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Видалити";
      delBtn.addEventListener("click", () => handleDeleteCategory(cat.id));

      li.appendChild(labelSpan);
      li.appendChild(delBtn);
      listEl.appendChild(li);
    });
  }

  function handleDeleteCategory(categoryId) {
    const products = getProducts();
    const hasProducts = products.some((p) => p.categoryId === categoryId);
    if (hasProducts) {
      showStatus("Неможливо видалити категорію, до якої прив'язані товари.", "error-msg");
      return;
    }

    const updated = getCategories().filter((c) => c.id !== categoryId);
    saveCategories(updated);
    renderCategoryOptionsAndList();
    showStatus("Категорію видалено.", "success-msg");
  }

  function renderProductsTable() {
    const products = getProducts();
    const categories = getCategories();
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
    const tbody = document.getElementById("adminProductsTableBody");
    const countSpan = document.getElementById("adminProductsCount");

    countSpan.textContent = String(products.length);
    tbody.innerHTML = "";

    if (products.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Товарів у каталозі немає.</td></tr>';
      return;
    }

    products.forEach((item) => {
      const tr = document.createElement("tr");

      const tdImg = document.createElement("td");
      const img = document.createElement("img");
      img.src = item.image || "images/smartphone.jpg";
      img.alt = item.name;
      img.className = "admin-thumb";
      tdImg.appendChild(img);

      const tdName = document.createElement("td");
      tdName.textContent = item.name;

      const tdCat = document.createElement("td");
      tdCat.textContent = categoryMap.get(item.categoryId) || item.categoryId;

      const tdMan = document.createElement("td");
      tdMan.textContent = item.manufacturer;

      const tdPrice = document.createElement("td");
      tdPrice.textContent = `${Number(item.price).toLocaleString("uk-UA")} грн`;

      const tdStock = document.createElement("td");
      tdStock.textContent = `${Number(item.stock)} шт.`;

      const tdActions = document.createElement("td");
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "table-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-warning btn-sm";
      editBtn.textContent = "Редагувати";
      editBtn.addEventListener("click", () => startEditProduct(item.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Видалити";
      delBtn.addEventListener("click", () => deleteProduct(item.id));

      actionsWrap.appendChild(editBtn);
      actionsWrap.appendChild(delBtn);
      tdActions.appendChild(actionsWrap);

      tr.appendChild(tdImg);
      tr.appendChild(tdName);
      tr.appendChild(tdCat);
      tr.appendChild(tdMan);
      tr.appendChild(tdPrice);
      tr.appendChild(tdStock);
      tr.appendChild(tdActions);
      tbody.appendChild(tr);
    });
  }

  function resetProductForm() {
    document.getElementById("editProductId").value = "";
    productForm.reset();
    productFormTitle.textContent = "Додати новий товар";
    saveProductBtn.textContent = "Зберегти товар";
    cancelEditBtn.classList.add("hidden");
    [
      ["productName", "productNameError"],
      ["productCategory", "productCategoryError"],
      ["productManufacturer", "productManufacturerError"],
      ["productPrice", "productPriceError"],
      ["productStock", "productStockError"],
      ["productImage", "productImageError"],
      ["productDescription", "productDescriptionError"]
    ].forEach(([inputId, errId]) => setError(inputId, errId, ""));
  }

  function startEditProduct(productId) {
    const product = getProducts().find((p) => Number(p.id) === Number(productId));
    if (!product) return;

    document.getElementById("editProductId").value = String(product.id);
    document.getElementById("productName").value = product.name;
    document.getElementById("productCategory").value = product.categoryId;
    document.getElementById("productManufacturer").value = product.manufacturer;
    document.getElementById("productPrice").value = String(product.price);
    document.getElementById("productStock").value = String(product.stock);
    document.getElementById("productImage").value = product.image;
    document.getElementById("productDescription").value = product.description;

    productFormTitle.textContent = `Редагування товару #${product.id}`;
    saveProductBtn.textContent = "Оновити товар";
    cancelEditBtn.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteProduct(productId) {
    const updated = getProducts().filter((p) => Number(p.id) !== Number(productId));
    saveProducts(updated);
    renderProductsTable();
    renderCategoryOptionsAndList();
    showStatus("Товар видалено з каталогу.", "success-msg");
  }

  function validateProductForm() {
    let valid = true;

    const name = document.getElementById("productName").value.trim();
    if (name.length < 2) {
      setError("productName", "productNameError", "*введіть назву товару (мінімум 2 символи)");
      valid = false;
    } else {
      setError("productName", "productNameError", "");
    }

    const categoryId = document.getElementById("productCategory").value;
    if (!categoryId) {
      setError("productCategory", "productCategoryError", "*оберіть категорію");
      valid = false;
    } else {
      setError("productCategory", "productCategoryError", "");
    }

    const manufacturer = document.getElementById("productManufacturer").value.trim();
    if (manufacturer.length < 2) {
      setError("productManufacturer", "productManufacturerError", "*вкажіть виробника");
      valid = false;
    } else {
      setError("productManufacturer", "productManufacturerError", "");
    }

    const priceVal = Number(document.getElementById("productPrice").value);
    if (!Number.isFinite(priceVal) || priceVal <= 0) {
      setError("productPrice", "productPriceError", "*ціна має бути більшою за 0");
      valid = false;
    } else {
      setError("productPrice", "productPriceError", "");
    }

    const stockVal = Number(document.getElementById("productStock").value);
    if (!Number.isInteger(stockVal) || stockVal < 0) {
      setError("productStock", "productStockError", "*кількість має бути цілим числом 0 або більше");
      valid = false;
    } else {
      setError("productStock", "productStockError", "");
    }

    const image = document.getElementById("productImage").value.trim();
    if (!image) {
      setError("productImage", "productImageError", "*вкажіть шлях до зображення");
      valid = false;
    } else {
      setError("productImage", "productImageError", "");
    }

    const description = document.getElementById("productDescription").value.trim();
    if (description.length < 5) {
      setError("productDescription", "productDescriptionError", "*додайте короткий опис товару");
      valid = false;
    } else {
      setError("productDescription", "productDescriptionError", "");
    }

    return valid;
  }

  productForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateProductForm()) {
      showStatus("Перевірте правильність заповнення полів форми товару.", "error-msg");
      return;
    }

    const editId = document.getElementById("editProductId").value;
    const products = getProducts();

    const payload = {
      name: document.getElementById("productName").value.trim(),
      categoryId: document.getElementById("productCategory").value,
      manufacturer: document.getElementById("productManufacturer").value.trim(),
      price: Number(document.getElementById("productPrice").value),
      stock: Number(document.getElementById("productStock").value),
      image: document.getElementById("productImage").value.trim(),
      description: document.getElementById("productDescription").value.trim()
    };

    if (editId) {
      const updated = products.map((p) =>
        Number(p.id) === Number(editId) ? { ...p, ...payload } : p
      );
      saveProducts(updated);
      showStatus("Товар успішно оновлено!", "success-msg");
    } else {
      const nextId = products.reduce((maxId, p) => Math.max(maxId, Number(p.id) || 0), 0) + 1;
      products.push({ id: nextId, isNew: true, ...payload });
      saveProducts(products);
      showStatus("Новий товар додано до каталогу!", "success-msg");
    }

    resetProductForm();
    renderProductsTable();
    renderCategoryOptionsAndList();
  });

  cancelEditBtn.addEventListener("click", resetProductForm);

  categoryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("categoryNameInput");
    const name = input.value.trim();

    if (name.length < 2) {
      setError("categoryNameInput", "categoryNameError", "*введіть назву категорії (мінімум 2 символи)");
      return;
    }
    setError("categoryNameInput", "categoryNameError", "");

    const categories = getCategories();
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setError("categoryNameInput", "categoryNameError", "*така категорія вже існує");
      return;
    }

    let id = slugifyCategory(name);
    if (categories.some((c) => c.id === id)) {
      id = `${id}-${Date.now()}`;
    }

    categories.push({ id, name });
    saveCategories(categories);
    input.value = "";
    renderCategoryOptionsAndList();
    showStatus("Нову категорію додано.", "success-msg");
  });

  resetDataBtn.addEventListener("click", async () => {
    await resetDatabaseToDefault();
    resetProductForm();
    renderCategoryOptionsAndList();
    renderProductsTable();
    showStatus("Дані скинуто до початкового стану з database.json.", "success-msg");
  });

  renderCategoryOptionsAndList();
  renderProductsTable();
});

