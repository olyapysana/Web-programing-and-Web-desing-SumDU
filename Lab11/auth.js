$(function () {
  $.when(typeof initializeDatabase === "function" ? initializeDatabase() : null).always(function () {
    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    if (currentUser) {
      $("#navCatalogItem").removeClass("hidden");
      $("#navLogoutItem").removeClass("hidden");
      if (currentUser.role === "admin") {
        $("#navAdminItem").removeClass("hidden");
      }
    }

    $("#logoutLink").on("click", function (e) {
      e.preventDefault();
      if (typeof logoutCurrentUser === "function") {
        logoutCurrentUser();
      } else {
        localStorage.removeItem("portable_electronics_current_user");
      }
      window.location.reload();
    });

    function switchAuthTab(mode) {
      if (mode === "login") {
        $("#tabLoginBtn").addClass("active");
        $("#tabRegisterBtn").removeClass("active");
        $("#loginSection").removeClass("hidden");
        $("#registerSection").addClass("hidden");
      } else {
        $("#tabRegisterBtn").addClass("active");
        $("#tabLoginBtn").removeClass("active");
        $("#registerSection").removeClass("hidden");
        $("#loginSection").addClass("hidden");
      }
    }

    $("#tabLoginBtn").on("click", function () {
      switchAuthTab("login");
    });

    $("#tabRegisterBtn").on("click", function () {
      switchAuthTab("register");
    });

    function readUsersList() {
      if (typeof getUsers === "function") {
        const users = getUsers();
        if (Array.isArray(users)) return users;
      }
      try {
        const raw = localStorage.getItem("portable_electronics_users");
        return raw ? JSON.parse(raw) : [];
      } catch (_) {
        return [];
      }
    }

    function writeUsersList(users) {
      if (typeof saveUsers === "function") {
        saveUsers(users);
      } else {
        localStorage.setItem("portable_electronics_users", JSON.stringify(users));
      }
    }

    function persistSessionUser(user) {
      if (typeof setCurrentUser === "function") {
        setCurrentUser(user);
      } else {
        localStorage.setItem("portable_electronics_current_user", JSON.stringify(user));
      }
    }

    function handleLogin(email, password) {
      const users = readUsersList();
      const found = users.find(function (u) {
        return (
          u &&
          typeof u.email === "string" &&
          u.email.trim().toLowerCase() === email.toLowerCase() &&
          u.password === password
        );
      });

      if (!found) {
        return { success: false, message: "Невірна електронна пошта або пароль." };
      }

      const sessionUser = {
        id: found.id ?? Date.now(),
        login: found.login || found.name || found.email.split("@")[0],
        email: found.email,
        role: found.role || "user"
      };

      persistSessionUser(sessionUser);
      return { success: true, user: sessionUser };
    }

    function handleRegister(payload) {
      const users = readUsersList();
      const emailExists = users.some(function (u) {
        return u && typeof u.email === "string" && u.email.trim().toLowerCase() === payload.email.toLowerCase();
      });
      if (emailExists) {
        return { success: false, message: "Користувач з такою електронною поштою вже зареєстрований." };
      }

      const loginExists = users.some(function (u) {
        return u && typeof u.login === "string" && u.login.trim().toLowerCase() === payload.login.toLowerCase();
      });
      if (loginExists) {
        return { success: false, message: "Цей логін уже зайнятий." };
      }

      const maxId = users.reduce(function (max, u) {
        return Math.max(max, Number(u?.id) || 0);
      }, 0);

      const newUser = {
        id: maxId + 1,
        login: payload.login,
        email: payload.email,
        password: payload.password,
        role: "user"
      };

      users.push(newUser);
      writeUsersList(users);

      const sessionUser = {
        id: newUser.id,
        login: newUser.login,
        email: newUser.email,
        role: newUser.role
      };
      persistSessionUser(sessionUser);

      return { success: true, user: sessionUser };
    }

    $("#loginForm").on("submit", function (e) {
      e.preventDefault();
      const email = String($("#loginEmail").val() || "").trim();
      const password = String($("#loginPassword").val() || "");
      const $msg = $("#loginMessage");

      if (!email || !password) {
        $msg.text("Заповніть електронну пошту та пароль.").css("color", "#991b1b");
        return;
      }

      const result = handleLogin(email, password);
      if (result.success) {
        $msg.text("Вхід виконано успішно! Перенаправлення...").css("color", "#166534");
        const targetUrl = result.user?.role === "admin" ? "admin.html" : "index.html#home";
        setTimeout(function () {
          window.location.assign(targetUrl);
        }, 400);
      } else {
        $msg.text(result.message).css("color", "#991b1b");
      }
    });

    $("#registerForm").on("submit", function (e) {
      e.preventDefault();
      const login = String($("#regLogin").val() || "").trim();
      const email = String($("#regEmail").val() || "").trim();
      const password = String($("#regPassword").val() || "");
      const confirmPassword = String($("#regConfirmPassword").val() || "");
      const $msg = $("#registerMessage");

      if (login.length < 4) {
        $msg.text("Логін має містити щонайменше 4 символи.").css("color", "#991b1b");
        return;
      }
      if (!email) {
        $msg.text("Введіть електронну пошту.").css("color", "#991b1b");
        return;
      }
      if (password.length < 6 || !/[A-Za-zА-Яа-яІіЇїЄє]/.test(password) || !/\d/.test(password)) {
        $msg.text("Пароль має бути від 6 символів і містити літери та цифри.").css("color", "#991b1b");
        return;
      }
      if (password !== confirmPassword) {
        $msg.text("Паролі не збігаються.").css("color", "#991b1b");
        return;
      }

      const result = handleRegister({ login: login, email: email, password: password });
      if (result.success) {
        $msg.text("Реєстрація успішна! Виконується вхід...").css("color", "#166534");
        this.reset();
        setTimeout(function () {
          window.location.assign("index.html#home");
        }, 400);
      } else {
        $msg.text(result.message).css("color", "#991b1b");
      }
    });
  });
});
