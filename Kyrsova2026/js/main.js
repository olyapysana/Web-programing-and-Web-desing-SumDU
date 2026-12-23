const FALLBACK_CATEGORIES = [ // Резервний довідник категорій для відображення при недоступності API
  { id: "smartphones", name: "Смартфони, планшети та ПК" },
  { id: "audio", name: "Аудіо, відео та ТБ" },
  { id: "power", name: "Живлення та мережа" },
  { id: "gaming", name: "Ігри та гаджети" }
];

// Запасний список новинок: показується, якщо сервер не відповів або новинок у базі немає
const NEW_PRODUCTS = [
  {
    id: 13,
    name: "Портативний телевізор SmartTV Mini 14\"",
    categoryId: "audio",
    manufacturer: "Samsung",
    price: 8900,
    stock: 6,
    isNew: true,
    image: "images/TV1.jpg",
    description: "Компактний портативний телевізор з чітким екраном, вбудованими динаміками та зручним підключенням."
  },
  {
    id: 14,
    name: "Портативний телевізор TravelScreen 17\"",
    categoryId: "audio",
    manufacturer: "LG",
    price: 10600,
    stock: 4,
    isNew: true,
    image: "images/TV2.jpg",
    description: "Мобільний телевізор для кухні, дачі чи поїздок із підтримкою цифрового ТБ та медіаплеєра."
  },
  {
    id: 15,
    name: "Міні-ПК Apple Compact Mini",
    categoryId: "smartphones",
    manufacturer: "Apple",
    price: 24500,
    stock: 5,
    isNew: true,
    image: "images/comp.jpg",
    description: "Компактний настільний міні-ПК Apple з тихою роботою, високою продуктивністю та акуратним корпусом."
  },
  {
    id: 16,
    name: "Смартфон Google Pixel Pro",
    categoryId: "smartphones",
    manufacturer: "Google",
    price: 26900,
    stock: 8,
    isNew: true,
    image: "images/phone.jpg",
    description: "Сучасний смартфон із фірмовою горизонтальною панеллю камер, плавним дисплеєм та розумною обробкою фото."
  },
  {
    id: 17,
    name: "Бездротова миша AirClick M1",
    categoryId: "gaming",
    manufacturer: "Logitech",
    price: 1350,
    stock: 14,
    isNew: true,
    image: "images/mouse1.jpg",
    description: "Ергономічна бездротова миша з точним сенсором та тихим натисканням клавіш."
  },
  {
    id: 18,
    name: "Чорна бездротова миша Logitech Dark M2",
    categoryId: "gaming",
    manufacturer: "Logitech",
    price: 1590,
    stock: 9,
    isNew: true,
    image: "images/mouse2.jpg",
    description: "Компактна чорна бездротова миша для зручної роботи з ноутбуком удома та в поїздках."
  }
];

const TAB_INFO = { // Метадані вкладок категорій для інтерактивної панелі на головній сторінці
  tab1: {
    title: "Смартфони, планшети та ПК",
    desc: "Смартфони, планшети, ноутбуки та міні-ПК для щоденної роботи, навчання й подорожей.",
    category: "smartphones"
  },
  tab2: {
    title: "Аудіо, відео та ТБ",
    desc: "Бездротові навушники, портативні колонки та компактні телевізори/екрани.",
    category: "audio"
  },
  tab3: {
    title: "Живлення та мережа",
    desc: "Павербанки, швидкі зарядні пристрої та автономні рішення для живлення гаджетів.",
    category: "power"
  },
  tab4: {
    title: "Ігри та гаджети",
    desc: "Бездротові миші, розумні гаджети та компактні аксесуари для комфорту щодня.",
    category: "gaming"
  }
};

let currentUser = null; // Поточний стан сесії користувача на головній сторінці
let selectTabFn = function () {}; // Делегат активації вкладки категорії

function fmtPrice(value) { // Форматування ціни у гривнях за локаллю uk-UA
  return `${Number(value || 0).toLocaleString("uk-UA")} грн`;
}

$(function () { // Ініціалізація маршрутизації, слайдера, вкладок і блоку новинок головної сторінки
  /* ===== 1. Розділи: Головна / Про нас / Новинки ===== */
  try {
    const $views = {
      home: $("#homeView"),
      about: $("#aboutView"),
      new: $("#newView")
    };
    const $navLinks = {
      home: $("#navHome"),
      about: $("#navAbout"),
      new: $("#navNew")
    };

    function applyRoute(routeName) { // Перемикання активного подання та пункту меню за hash-маршрутом
      const hash = (routeName || window.location.hash || "#home").replace("#", "");
      const activeRoute = ["home", "about", "new"].includes(hash) ? hash : "home";

      $.each($views, function (key, $el) {
        $el.toggleClass("hidden", key !== activeRoute);
      });
      $.each($navLinks, function (key, $link) {
        $link.toggleClass("active", key === activeRoute);
      });
    }

    $(window).on("hashchange", function () {
      applyRoute();
    });

    $(document).on("click", "a[href='#home'], a[href='#about'], a[href='#new']", function (e) {
      e.preventDefault();
      const href = $(this).attr("href");
      window.location.hash = href;
      applyRoute(href);
    });

    applyRoute();
  } catch (err) {
    console.error("Помилка навігації:", err);
  }

  /* ===== 2. Слайдер ===== */
  try {
    const $slides = $("#heroSlider .slide");
    const $indicators = $("#sliderIndicators .indicator");
    let currentSlide = 0;

    function showSlide(index) { // Циклічне перемикання активного слайда та індикатора
      if (!$slides.length) return;
      currentSlide = (index + $slides.length) % $slides.length;
      $slides.removeClass("active").eq(currentSlide).addClass("active");
      $indicators.removeClass("active").eq(currentSlide).addClass("active");
    }

    $("#prevSlideBtn").on("click", function () {
      showSlide(currentSlide - 1);
    });
    $("#nextSlideBtn").on("click", function () {
      showSlide(currentSlide + 1);
    });
    $indicators.on("click", function () {
      showSlide(Number($(this).data("slide") || 0));
    });
  } catch (err) {
    console.error("Помилка слайдера:", err);
  }

  /* ===== 3. Вкладки категорій ===== */
  try {
    const $tabCards = $("#categoryTabsGrid .preview-item");

    selectTabFn = function (tabKey) { // Оновлення опису обраної категорії та посилання на каталог
      const info = TAB_INFO[tabKey];
      if (!info) return;
      $tabCards.removeClass("active-tab").filter(`[data-tab="${tabKey}"]`).addClass("active-tab");
      $("#tabDetailTitle").text(info.title);
      $("#tabDetailDesc").text(info.desc);
      $("#tabCatalogLink")
        .attr("href", currentUser ? `catalog.html?category=${info.category}` : "auth.html")
        .text(currentUser ? "Відкрити в каталозі" : "Увійти для перегляду каталогу");
    };

    $("#categoryTabsGrid").on("click", ".preview-item", function () {
      selectTabFn($(this).data("tab"));
    });
    selectTabFn("tab1");
  } catch (err) {
    console.error("Помилка вкладок:", err);
  }

  /* ===== 4. Користувач і новинки (дані із сервера) ===== */
  function showGuest() { // Відображення гостьового стану інтерфейсу з обмеженою навігацією
    $("#authStatusText").text("Статус: ви переглядаєте сайт як гість. Частина розділів доступна лише після входу в систему.");
    $("#homeGuestActions").removeClass("hidden");
    $("#homeUserActions").addClass("hidden");
    $("#navCatalogItem").addClass("hidden");
    $("#navAdminItem").addClass("hidden");
    $("#navAuthItem").removeClass("hidden");
    $("#navLogoutItem").addClass("hidden");
    $("#guestNewNotice").removeClass("hidden");
    $("#newProductsContainer").addClass("hidden");
    if (typeof syncNavCartLink === "function") syncNavCartLink(null);
  }

  function showUser(user) { // Адаптація меню та доступних блоків для авторизованого користувача
    const displayName = user.login || user.email || "користувач";
    $("#authStatusText").text(`Ви увійшли в систему як ${displayName}. Вам доступні новинки та повний каталог товарів.`);
    $("#homeGuestActions").addClass("hidden");
    $("#homeUserActions").removeClass("hidden");
    $("#navCatalogItem").removeClass("hidden");
    $("#navAuthItem").addClass("hidden");
    $("#navLogoutItem").removeClass("hidden");
    $("#navAdminItem").toggleClass("hidden", user.role !== "admin");
    $("#guestNewNotice").addClass("hidden");
    $("#newProductsContainer").removeClass("hidden");
    if (typeof syncNavCartLink === "function") syncNavCartLink(user);
  }

  function renderNewProducts(items) { // Формування карток нових надходжень у сітці головної сторінки
    const categoryMap = new Map(FALLBACK_CATEGORIES.map((c) => [c.id, c.name]));
    const $grid = $("#newProductsGrid").empty();

    $.each(items, function (_, product) {
      const $badges = $("<div>", { class: "product-badges" })
        .append($("<span>", { class: "badge", text: "Новинка" }))
        .append($("<span>", {
          class: "badge badge-category",
          text: product.categoryName || categoryMap.get(product.categoryId) || product.categoryId
        }));

      if (product.manufacturer) {
        $badges.append($("<span>", {
          class: "badge badge-manufacturer",
          text: product.manufacturer
        }));
      }

      const $footer = $("<div>", { class: "product-footer" })
        .append($("<span>", {
          class: "product-price",
          text: fmtPrice(product.price)
        }))
        .append($("<a>", {
          href: "catalog.html",
          class: "btn btn-primary btn-sm",
          text: "У каталог"
        }));

      $("<article>", { class: "product-card" })
        .append($badges)
        .append($("<img>", { src: product.image, alt: product.name }))
        .append($("<h3>", { class: "product-title", text: product.name }))
        .append($("<p>", { class: "product-short-desc", text: product.description }))
        .append($footer)
        .appendTo($grid);
    });
  }

  async function loadNewProducts() { // Завантаження новинок з API каталогу з fallback на локальний масив
    let items = [];
    try {
      const data = await apiRequest("catalog.php?only_new=1");
      items = Array.isArray(data.products) ? data.products : [];
    } catch (err) {
      console.error("Не вдалося завантажити новинки з сервера:", err);
    }
    if (!items.length) {
      items = NEW_PRODUCTS;
    }
    renderNewProducts(items);
  }

  (async function initUser() { // Перевірка сесії користувача та первинне заповнення блоків сторінки
    try {
      currentUser = typeof getCurrentUser === "function" ? await getCurrentUser() : null;
    } catch (err) {
      console.error("Помилка перевірки користувача:", err);
      currentUser = null;
    }

    if (currentUser) {
      showUser(currentUser);
      loadNewProducts();
    } else {
      showGuest();
    }

    const activeTab = $("#categoryTabsGrid .active-tab").data("tab") || "tab1";
    selectTabFn(activeTab);
  })();
});
