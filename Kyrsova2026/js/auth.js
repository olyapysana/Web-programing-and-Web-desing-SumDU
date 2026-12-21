async function getCurrentUser() {
  try {
    const res = await apiRequest('auth.php?action=me');
    return res && res.user ? res.user : null;
  } catch {
    return null;
  }
}

function redirectByRole(user) {
  if (!user) {
    window.location.href = 'auth.html';
    return;
  }
  window.location.href = user.role === 'admin' ? 'admin.html' : 'catalog.html';
}

function syncNavCartLink(user) {
  const $navList = $('.main-nav .nav-list');
  if (!$navList.length) return;

  const $cartItems = $navList.find('li').filter(function () {
    const $a = $(this).children('a');
    const href = String($a.attr('href') || '');
    return $(this).attr('id') === 'navCartItem' || href.includes('cartSection');
  });

  if (!user) {
    $cartItems.remove();
    return;
  }

  const totalQty = typeof getCart === 'function'
    ? getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0)
    : 0;

  const onCatalog = /catalog\.html$/i.test(window.location.pathname);
  const href = onCatalog ? '#cartSection' : 'catalog.html#cartSection';

  if ($cartItems.length) {
    const $first = $cartItems.first();
    $cartItems.not($first).remove();
    $first.attr('id', 'navCartItem');
    $first.children('a')
      .attr('id', 'navCartLink')
      .attr('href', href)
      .html(`Кошик (<span id="navCartCount">${totalQty}</span>)`);
  } else {
    const $anchor = $('#navAdminItem').length ? $('#navAdminItem') : $('#navLogoutItem');
    const $item = $(`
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

async function renderAuthHeader() {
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

$(document).on('click', '#logoutLink', async function (e) {
  e.preventDefault();
  try {
    await apiRequest('auth.php?action=logout', { method: 'POST' });
  } finally {
    clearCart();
    window.location.href = 'auth.html';
  }
});

/* ---------- Сторінка входу / реєстрації ---------- */
function showMsg($el, text, ok) {
  $el.text(text).css('color', ok ? '#2e7d32' : '#c62828');
}

$(function () {
  if (!$('#loginForm').length) return; // код нижче лише для auth.html

  renderAuthHeader();

  $('#tabLoginBtn').on('click', function () {
    $(this).addClass('active');
    $('#tabRegisterBtn').removeClass('active');
    $('#loginSection').removeClass('hidden');
    $('#registerSection').addClass('hidden');
  });

  $('#tabRegisterBtn').on('click', function () {
    $(this).addClass('active');
    $('#tabLoginBtn').removeClass('active');
    $('#registerSection').removeClass('hidden');
    $('#loginSection').addClass('hidden');
  });

  $('#loginForm').on('submit', async function (e) {
    e.preventDefault();
    const email = $('#loginEmail').val().trim();
    const password = $('#loginPassword').val();
    const $msg = $('#loginMessage');

    if (!/^\S+@\S+\.\S+$/.test(email)) return showMsg($msg, 'Введіть коректну електронну пошту.', false);
    if (!password) return showMsg($msg, 'Введіть пароль.', false);

    try {
      const res = await apiRequest('auth.php?action=login', { method: 'POST', data: { email, password } });
      showMsg($msg, 'Успішний вхід...', true);
      redirectByRole(res.user);
    } catch (err) {
      showMsg($msg, err.message, false);
    }
  });

  $('#registerForm').on('submit', async function (e) {
    e.preventDefault();
    const login = $('#regLogin').val().trim();
    const email = $('#regEmail').val().trim();
    const password = $('#regPassword').val();
    const confirm = $('#regConfirmPassword').val();
    const $msg = $('#registerMessage');

    if (login.length < 4) return showMsg($msg, 'Логін: мінімум 4 символи.', false);
    if (!/^\S+@\S+\.\S+$/.test(email)) return showMsg($msg, 'Введіть коректну електронну пошту.', false);
    if (password.length < 6 || !/[A-Za-zА-Яа-яІіЇїЄєҐґ]/.test(password) || !/\d/.test(password)) {
      return showMsg($msg, 'Пароль: від 6 символів, літери й цифри.', false);
    }
    if (password !== confirm) return showMsg($msg, 'Паролі не збігаються.', false);

    try {
      const res = await apiRequest('auth.php?action=register', { method: 'POST', data: { login, email, password } });
      showMsg($msg, 'Реєстрація успішна!', true);
      redirectByRole(res.user);
    } catch (err) {
      showMsg($msg, err.message, false);
    }
  });
});
