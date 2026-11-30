$(async function () {
  await initializeDatabase();

  $("#logoutLink").on("click", function (e) {
    e.preventDefault();
    logoutCurrentUser();
    window.location.href = "index.html";
  });

  // Доступ лише для адміністратора
  const user = getCurrentUser();
  if (!user || user.role !== "admin") return;

  $("#deniedBox").addClass("hidden");
  $("#adminBox").removeClass("hidden");

  /* -- Категорії -- */

  function showCategories() {
    const selected = $("#pCat").val();
    $("#pCat, #catChips").empty();

    const products = getProducts();
    $.each(getCategories(), function (_, cat) {
      const count = $.grep(products, (p) => p.categoryId === cat.id).length;
      $("#pCat").append($("<option>", { value: cat.id, text: cat.name }));

      const $chip = $("<span>", { class: "chip", text: `${cat.name} (${count}) ` });
      $("<button>", { type: "button", text: "×" })
        .on("click", function () {
          deleteCategory(cat.id);
        })
        .appendTo($chip);
      $("#catChips").append($chip);
    });

    if (selected) $("#pCat").val(selected);
  }

  function deleteCategory(id) {
    if ($.grep(getProducts(), (p) => p.categoryId === id).length) {
      alert("Не можна видалити категорію, у якій є товари.");
      return;
    }
    saveCategories($.grep(getCategories(), (c) => c.id !== id));
    showCategories();
  }

  $("#catForm").on("submit", function (e) {
    e.preventDefault();
    const name = $("#catInput").val().trim();
    const cats = getCategories();

    if ($.grep(cats, (c) => c.name.toLowerCase() === name.toLowerCase()).length) {
      alert("Така категорія вже існує.");
      return;
    }

    cats.push({ id: "cat-" + Date.now(), name: name });
    saveCategories(cats);
    $("#catInput").val("");
    showCategories();
  });

  /* -- Таблиця товарів -- */

  function showTable() {
    const query = $("#searchTbl").val().trim().toLowerCase();
    const cats = getCategories();

    const list = $.grep(getProducts(), function (p) {
      return p.name.toLowerCase().includes(query) || p.manufacturer.toLowerCase().includes(query);
    });

    $("#listTitle").text(`Товари (${list.length})`);
    const $body = $("#tblBody").empty();

    $.each(list, function (_, p) {
      const cat = cats.find((c) => c.id === p.categoryId);

      const $actions = $("<td>");
      $("<button>", { type: "button", class: "btn btn-secondary btn-sm", text: "Ред." })
        .on("click", () => editProduct(p.id))
        .appendTo($actions);
      $actions.append(" ");
      $("<button>", { type: "button", class: "btn btn-secondary btn-sm", text: "Видалити" })
        .on("click", () => deleteProduct(p.id))
        .appendTo($actions);

      $body.append(
        $("<tr>").append(
          $("<td>").append($("<img>", { src: p.image, alt: p.name, class: "admin-thumb" })),
          $("<td>").text(p.name + " ").append(p.isNew ? $("<span>", { class: "badge", text: "Новинка" }) : ""),
          $("<td>").text(cat ? cat.name : p.categoryId),
          $("<td>").text(p.manufacturer),
          $("<td>").text(`${Number(p.price).toLocaleString("uk-UA")} грн`),
          $("<td>").text(`${p.stock} шт.`),
          $actions
        )
      );
    });
  }

  $("#searchTbl").on("input", showTable);

  /* -- Форма товару -- */

  function resetForm() {
    $("#prodForm")[0].reset();
    $("#editId").val("");
    $("#formTitle").text("Додати товар");
    $("#cancelBtn").addClass("hidden");
  }

  function editProduct(id) {
    const p = getProducts().find((x) => Number(x.id) === Number(id));
    $("#editId").val(p.id);
    $("#pName").val(p.name);
    $("#pMan").val(p.manufacturer);
    $("#pCat").val(p.categoryId);
    $("#pImg").val(p.image);
    $("#pPrice").val(p.price);
    $("#pStock").val(p.stock);
    $("#pDesc").val(p.description);
    $("#pNew").prop("checked", Boolean(p.isNew));

    $("#formTitle").text("Редагувати товар #" + p.id);
    $("#cancelBtn").removeClass("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteProduct(id) {
    saveProducts($.grep(getProducts(), (p) => Number(p.id) !== Number(id)));
    showTable();
    showCategories();
  }

  $("#prodForm").on("submit", function (e) {
    e.preventDefault();
    const products = getProducts();
    const editId = $("#editId").val();

    const data = {
      name: $("#pName").val().trim(),
      manufacturer: $("#pMan").val().trim(),
      categoryId: $("#pCat").val(),
      image: $("#pImg").val().trim(),
      price: Number($("#pPrice").val()),
      stock: Number($("#pStock").val()),
      description: $("#pDesc").val().trim(),
      isNew: $("#pNew").is(":checked")
    };

    if (editId) {
      saveProducts($.map(products, (p) => (Number(p.id) === Number(editId) ? { ...p, ...data } : p)));
    } else {
      products.push({ id: Math.max(0, ...products.map((p) => Number(p.id))) + 1, ...data });
      saveProducts(products);
    }

    resetForm();
    showTable();
    showCategories();
  });

  $("#cancelBtn").on("click", resetForm);

  $("#resetDbBtn").on("click", async function () {
    await resetDatabaseToDefault();
    resetForm();
    showCategories();
    showTable();
  });

  showCategories();
  showTable();
});
