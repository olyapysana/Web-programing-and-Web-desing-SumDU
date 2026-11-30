$(async function () {
  await initializeDatabase();

  // Пункти меню для авторизованого користувача
  const currentUser = getCurrentUser();
  if (currentUser) {
    $("#navCatalogItem, #navLogoutItem").removeClass("hidden");
    if (currentUser.role === "admin") {
      $("#navAdminItem").removeClass("hidden");
    }
  }

  $("#logoutLink").on("click", function (e) {
    e.preventDefault();
    logoutCurrentUser();
    window.location.reload();
  });

  /* -- Вкладки -- */

  function showTab(isLogin) {
    $("#tabLoginBtn").toggleClass("active", isLogin);
    $("#tabRegisterBtn").toggleClass("active", !isLogin);
    $("#loginSection").toggleClass("hidden", !isLogin);
    $("#registerSection").toggleClass("hidden", isLogin);
  }

  $("#tabLoginBtn").on("click", () => showTab(true));
  $("#tabRegisterBtn").on("click", () => showTab(false));

  function showMessage($el, text, ok) {
    $el.text(text).css("color", ok ? "#166534" : "#991b1b");
  }

  function saveSession(user) {
    setCurrentUser({ id: user.id, login: user.login, email: user.email, role: user.role });
  }

  /* -- Вхід -- */

  $("#loginForm").on("submit", function (e) {
    e.preventDefault();
    const $msg = $("#loginMessage");
    const email = $("#loginEmail").val().trim().toLowerCase();
    const password = $("#loginPassword").val();

    if (!email || !password) {
      showMessage($msg, "Заповніть електронну пошту та пароль.", false);
      return;
    }

    const user = $.grep(getUsers(), (u) => u.email.toLowerCase() === email && u.password === password)[0];
    if (!user) {
      showMessage($msg, "Невірна електронна пошта або пароль.", false);
      return;
    }

    saveSession(user);
    showMessage($msg, "Вхід виконано успішно! Перенаправлення...", true);
    setTimeout(function () {
      window.location.href = user.role === "admin" ? "admin.html" : "index.html#home";
    }, 400);
  });

  /* -- Реєстрація -- */

  $("#registerForm").on("submit", function (e) {
    e.preventDefault();
    const $msg = $("#registerMessage");
    const login = $("#regLogin").val().trim();
    const email = $("#regEmail").val().trim();
    const password = $("#regPassword").val();
    const confirm = $("#regConfirmPassword").val();
    const users = getUsers();

    if (login.length < 4) {
      showMessage($msg, "Логін має містити щонайменше 4 символи.", false);
    } else if (!email) {
      showMessage($msg, "Введіть електронну пошту.", false);
    } else if (password.length < 6 || !/[A-Za-zА-Яа-яІіЇїЄє]/.test(password) || !/\d/.test(password)) {
      showMessage($msg, "Пароль має бути від 6 символів і містити літери та цифри.", false);
    } else if (password !== confirm) {
      showMessage($msg, "Паролі не збігаються.", false);
    } else if ($.grep(users, (u) => u.email.toLowerCase() === email.toLowerCase()).length) {
      showMessage($msg, "Користувач з такою електронною поштою вже зареєстрований.", false);
    } else if ($.grep(users, (u) => u.login.toLowerCase() === login.toLowerCase()).length) {
      showMessage($msg, "Цей логін уже зайнятий.", false);
    } else {
      const newUser = {
        id: Math.max(0, ...users.map((u) => Number(u.id) || 0)) + 1,
        login: login,
        email: email,
        password: password,
        role: "user"
      };
      users.push(newUser);
      saveUsers(users);
      saveSession(newUser);

      showMessage($msg, "Реєстрація успішна! Виконується вхід...", true);
      setTimeout(function () {
        window.location.href = "index.html#home";
      }, 400);
    }
  });
});
