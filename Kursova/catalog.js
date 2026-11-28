document.addEventListener("DOMContentLoaded", async () => {
  await initializeDatabase();

  const currentUser = getCurrentUser();
  if (!currentUser) {
    window.location.href = "auth.html";
    return;
  }

  document.getElementById("userBadge").textContent = `Користувач: ${currentUser.login}`;
  if (currentUser.role === "admin") {
    document.getElementById("navAdminItem").classList.remove("hidden");
  }

  document.getElementById("logoutLink").addEventListener("click", (e) => {
    e.preventDefault();
    logoutCurrentUser();
    window.location.href = "index.html";
  });

  const searchInput = document.getElementById("searchNameInput");
  const categorySelect = document.getElementById("categoryFilterSelect");
  const manufacturerSelect = document.getElementById("manufacturerFilterSelect");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const productsGrid = document.getElementById("productsGrid");
  const resultsCountEl = document.getElementById("catalogResultsCount");
  const activeFiltersSummaryEl = document.getElementById("activeFiltersSummary");
  const navCatalogNewLink = document.getElementById("navCatalogNewLink");
  const navCatalogAllLink = document.getElementById("navCatalogAllLink");

  let onlyNewArrivals = false;

  function syncNavActiveState() {
    navCatalogNewLink.classList.toggle("active", onlyNewArrivals);
    navCatalogAllLink.classList.toggle("active", !onlyNewArrivals);
  }

  navCatalogNewLink.addEventListener("click", (e) => {
    e.preventDefault();
    onlyNewArrivals = true;
    syncNavActiveState();
    renderFilteredProducts();
  });

  navCatalogAllLink.addEventListener("click", (e) => {
    e.preventDefault();
    onlyNewArrivals = false;
    syncNavActiveState();
    renderFilteredProducts();
  });

  const modal = document.getElementById("productModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalOkBtn = document.getElementById("modalOkBtn");

  function openProductModal(product, categoryName) {
    document.getElementById("modalProductImage").src = product.image || "images/smartphone.jpg";
    document.getElementById("modalProductImage").alt = product.name;
    document.getElementById("modalProductTitle").textContent = product.name;
    document.getElementById("modalProductCategory").textContent = categoryName;
    document.getElementById("modalProductManufacturer").textContent = product.manufacturer;
    document.getElementById("modalProductPrice").textContent = `${Number(product.price).toLocaleString("uk-UA")} грн`;
    document.getElementById("modalProductStock").textContent =
      Number(product.stock) > 0 ? `В наявності (${product.stock} шт.)` : "Немає в наявності";
    document.getElementById("modalProductDescription").textContent = product.description;

    modal.classList.remove("hidden");
  }

  function closeProductModal() {
    modal.classList.add("hidden");
  }

  closeModalBtn.addEventListener("click", closeProductModal);
  modalOkBtn.addEventListener("click", closeProductModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeProductModal();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      closeProductModal();
    }
  });

  function populateFilterOptions() {
    const categories = getCategories();
    const products = getProducts();

    const currentCat = categorySelect.value || "all";
    categorySelect.innerHTML = '<option value="all">Усі категорії</option>';
    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      categorySelect.appendChild(opt);
    });
    if (currentCat === "all" || categories.some((c) => c.id === currentCat)) {
      categorySelect.value = currentCat;
    } else {
      categorySelect.value = "all";
    }

    const manufacturers = Array.from(
      new Set(products.map((p) => (p.manufacturer || "").trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "uk"));

    const currentMan = manufacturerSelect.value || "all";
    manufacturerSelect.innerHTML = '<option value="all">Усі виробники</option>';
    manufacturers.forEach((man) => {
      const opt = document.createElement("option");
      opt.value = man;
      opt.textContent = man;
      manufacturerSelect.appendChild(opt);
    });
    if (currentMan === "all" || manufacturers.includes(currentMan)) {
      manufacturerSelect.value = currentMan;
    } else {
      manufacturerSelect.value = "all";
    }
  }

  function renderFilteredProducts() {
    const products = getProducts();
    const categories = getCategories();
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

    // Новинки завжди йдуть першими
    const sortedProducts = [...products].sort((a, b) => {
      const aNew = a.isNew ? 1 : 0;
      const bNew = b.isNew ? 1 : 0;
      if (bNew !== aNew) return bNew - aNew;
      return (Number(a.id) || 0) - (Number(b.id) || 0);
    });

    const query = searchInput.value.trim().toLowerCase();
    const selectedCategory = categorySelect.value;
    const selectedManufacturer = manufacturerSelect.value;

    const filtered = sortedProducts.filter((item) => {
      const matchesNew = !onlyNewArrivals || Boolean(item.isNew);
      const matchesName = !query || String(item.name || "").toLowerCase().includes(query);
      const matchesCategory = selectedCategory === "all" || item.categoryId === selectedCategory;
      const matchesManufacturer =
        selectedManufacturer === "all" ||
        String(item.manufacturer || "").toLowerCase() === selectedManufacturer.toLowerCase();

      return matchesNew && matchesName && matchesCategory && matchesManufacturer;
    });

    resultsCountEl.textContent = `Знайдено товарів: ${filtered.length}`;

    const parts = [];
    if (onlyNewArrivals) parts.push("тільки новинки");
    if (query) parts.push(`пошук: "${searchInput.value.trim()}"`);
    if (selectedCategory !== "all") parts.push(`категорія: ${categoryMap.get(selectedCategory) || selectedCategory}`);
    if (selectedManufacturer !== "all") parts.push(`виробник: ${selectedManufacturer}`);
    activeFiltersSummaryEl.textContent = parts.length ? `Фільтри: ${parts.join(" | ")}` : "";

    productsGrid.innerHTML = "";

    if (filtered.length === 0) {
      productsGrid.innerHTML = `
        <div class="empty-state">
          <h3>Товарів за заданими критеріями не знайдено</h3>
          <p>Спробуйте змінити запит у пошуку або скинути фільтри.</p>
        </div>
      `;
      return;
    }

    filtered.forEach((product) => {
      const categoryName = categoryMap.get(product.categoryId) || product.categoryId;
      const inStock = Number(product.stock) > 0;

      const card = document.createElement("article");
      card.className = "product-card";

      const badges = document.createElement("div");
      badges.className = "product-badges";

      const catBadge = document.createElement("span");
      catBadge.className = "badge";
      catBadge.textContent = product.isNew ? `${categoryName} • Новинка` : categoryName;

      const manBadge = document.createElement("span");
      manBadge.className = "badge badge-manufacturer";
      manBadge.textContent = product.manufacturer;

      badges.appendChild(catBadge);
      badges.appendChild(manBadge);

      const img = document.createElement("img");
      img.src = product.image || "images/smartphone.jpg";
      img.alt = product.name;

      const title = document.createElement("h3");
      title.className = "product-title";
      title.textContent = product.name;

      const desc = document.createElement("p");
      desc.className = "product-short-desc";
      desc.textContent = product.description;

      const stockEl = document.createElement("p");
      stockEl.className = `product-stock ${inStock ? "" : "out-of-stock"}`;
      stockEl.textContent = inStock ? `В наявності: ${product.stock} шт.` : "Немає в наявності";

      const footer = document.createElement("div");
      footer.className = "product-footer";

      const priceEl = document.createElement("span");
      priceEl.className = "product-price";
      priceEl.textContent = `${Number(product.price).toLocaleString("uk-UA")} грн`;

      const detailsBtn = document.createElement("button");
      detailsBtn.type = "button";
      detailsBtn.className = "btn btn-primary btn-sm";
      detailsBtn.textContent = "Детальніше";
      detailsBtn.addEventListener("click", () => openProductModal(product, categoryName));

      footer.appendChild(priceEl);
      footer.appendChild(detailsBtn);

      card.appendChild(badges);
      card.appendChild(img);
      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(stockEl);
      card.appendChild(footer);

      productsGrid.appendChild(card);
    });
  }

  searchInput.addEventListener("input", renderFilteredProducts);
  categorySelect.addEventListener("change", renderFilteredProducts);
  manufacturerSelect.addEventListener("change", renderFilteredProducts);

  resetFiltersBtn.addEventListener("click", () => {
    onlyNewArrivals = false;
    syncNavActiveState();
    searchInput.value = "";
    categorySelect.value = "all";
    manufacturerSelect.value = "all";
    renderFilteredProducts();
  });

  syncNavActiveState();
  populateFilterOptions();
  renderFilteredProducts();
});
