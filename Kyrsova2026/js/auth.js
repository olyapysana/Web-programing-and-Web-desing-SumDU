async function getCurrentUser() { // Запит поточного авторизованого користувача з серверної сесії
  try {
    const res = await apiRequest('auth.php?action=me');
    return res && res.user ? res.user : null;
  } catch {
    return null;
  }
}

function redirectByRole(user) { // Перенаправлення користувача відповідно до його ролі в системі
  if (!user) {
    window.location.href = 'auth.html';
    return;
  }
  window.location.href = user.role === 'admin' ? 'admin.html' : 'catalog.html';
}

function syncNavCartLink(user) { // Синхронізація пункту меню кошика та лічильника товарів у навігації
  const $navList =$('.main-nav .nav-list');
  if (!$navList.length) return;

  const $cartItems =$navList.find('li').filter(function () { // Виявлення дублікатів пункту кошика в навігації
    const $a =$(this).children('a');
    const href = String($a.attr('href') || '');
    return $(this).attr('id') === 'navCartItem' || href.includes('cartSection');
  });

  if (!user) { // Видалення посилання на кошик для неавторизованого користувача
    $cartItems.remove();
    return;
  }

  const totalQty = typeof getCart === 'function' // Підрахунок загальної кількості одиниць у кошику
    ? getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0)
    : 0;

  const onCatalog = /catalog\.html$/i.test(window.location.pathname);
  const href = onCatalog ? '#cartSection' : 'catalog.html#cartSection';

  if ($cartItems.length) { // Оновлення наявного пункту кошика та усунення дублювання
    const $first =$cartItems.first();
    $cartItems.not($first).remove();
    $first.attr('id', 'navCartItem');$first.children('a')
      .attr('id', 'navCartLink')
      .attr('href', href)
      .html(`Кошик (<span id="navCartCount">${totalQty}</span>)`);
  } else { // Вставка пункту кошика перед пунктом адміністратора або виходу
    const $anchor =$('#navAdminItem').length ? $('#navAdminItem') : $('#navLogoutItem');
    const $item =$(`
      <li id="navCartItem">
        <a href="${href}" id="navCartLink">Кошик (<span id="navCartCount">${totalQty}</span>)</a>
      </li>
    `);

    if ($anchor.length) {
      $item.insertBefore($anchor);
    } else {
      $navList.append($item);
    }
  }
}

async function renderAuthHeader() { // Оновлення стану навігаційних пунктів залежно від сесії та ролі
  const user = await getCurrentUser();

  if (user) {
    $('#navAuthItem').addClass('hidden');
    $('#navLogoutItem').removeClass('hidden');
    $('#navCatalogItem').removeClass('hidden');
    $('#navAdminItem').toggleClass('hidden', user.role !== 'admin');
  } else {
    $('#navAuthItem').removeClass('hidden');
    $('#navLogoutItem').addClass('hidden');
    $('#navCatalogItem').addClass('hidden');
    $('#navAdminItem').addClass('hidden');
  }

  syncNavCartLink(user);

  return user;
}

$(document).on('click', '#logoutLink', async function (e) { // Завершення сесії та очищення клієнтського кошика
  e.preventDefault();
  try {
    await apiRequest('auth.php?action=logout', { method: 'POST' });
  } finally {
    clearCart();
    window.location.href = 'auth.html';
  }
});

/* ---------- Сторінка входу / реєстрації ---------- */
function showMsg($el, text, ok) { // Виведення статусного повідомлення форми автентифікації
  $el.text(text).css('color', ok ? '#2e7d32' : '#c62828');
}

$(function () { // Ініціалізація обробників вкладок і форм сторінки auth.html
  if (!$('#loginForm').length) return; // Ініціалізація виконується лише на сторінці автентифікації

  renderAuthHeader();

  $('#tabLoginBtn').on('click', function () { // Перемикання на форму входу
    $(this).addClass('active');$('#tabRegisterBtn').removeClass('active');
    $('#loginSection').removeClass('hidden');
    $('#registerSection').addClass('hidden');
  });

  $('#tabRegisterBtn').on('click', function () { // Перемикання на форму реєстрації
    $(this).addClass
