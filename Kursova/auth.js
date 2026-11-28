document.addEventListener("DOMContentLoaded", async () => {
  await initializeDatabase();

  const currentUser = getCurrentUser();
  if (currentUser) {
    window.location.href = "catalog.html";
    return;
  }

  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const statusMessage = document.getElementById("authStatusMessage");

  function clearStatusMessage() {
    statusMessage.textContent = "";
    statusMessage.className = "status-message";
  }

  function showStatusMessage(text, type) {
    statusMessage.textContent = text;
    statusMessage.className = `status-message ${type}`;
  }

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    errorEl.textContent = message;
    if (message) {
      input.classList.add("input-error");
    } else {
      input.classList.remove("input-error");
    }
  }

  function switchTab(mode) {
    clearStatusMessage();
    if (mode === "login") {
      tabLogin.classList.add("active");
      tabRegister.classList.remove("active");
      loginForm.classList.add("active");
      registerForm.classList.remove("active");
    } else {
      tabRegister.classList.add("active");
      tabLogin.classList.remove("active");
      registerForm.classList.add("active");
      loginForm.classList.remove("active");
    }
  }

  tabLogin.addEventListener("click", () => switchTab("login"));
  tabRegister.addEventListener("click", () => switchTab("register"));

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  }

  function isStrongEnoughPassword(password) {
    return password.length >= 6 && /[A-Za-zА-Яа-яІіЇїЄє]/.test(password) && /\d/.test(password);
  }

  // Валідація форми входу
  function validateLoginEmail() {
    const value = document.getElementById("loginEmail").value.trim();
    if (!value) {
      setFieldError("loginEmail", "loginEmailError", "*введіть електронну пошту");
      return false;
    }
    if (!isValidEmail(value)) {
      setFieldError("loginEmail", "loginEmailError", "*введіть коректну адресу Email");
      return false;
    }
    setFieldError("loginEmail", "loginEmailError", "");
    return true;
  }

  function validateLoginPassword() {
    const value = document.getElementById("loginPassword").value;
    if (!value || value.length < 6) {
      setFieldError("loginPassword", "loginPasswordError", "*пароль повинен містити не менше 6 символів");
      return false;
    }
    setFieldError("loginPassword", "loginPasswordError", "");
    return true;
  }

  document.getElementById("loginEmail").addEventListener("input", validateLoginEmail);
  document.getElementById("loginPassword").addEventListener("input", validateLoginPassword);

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearStatusMessage();

    const isEmailOk = validateLoginEmail();
    const isPasswordOk = validateLoginPassword();
    if (!isEmailOk || !isPasswordOk) return;

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const users = getUsers();

    const matchedUser = users.find(
      (u) => u.email.toLowerCase() === email && u.password === password
    );

    if (!matchedUser) {
      showStatusMessage("Невірний email або пароль.", "error-msg");
      return;
    }

    setCurrentUser({
      id: matchedUser.id,
      login: matchedUser.login,
      email: matchedUser.email,
      role: matchedUser.role
    });

    showStatusMessage("Авторизація успішна! Переходимо до каталогу...", "success-msg");
    setTimeout(() => {
      window.location.href = "catalog.html";
    }, 600);
  });

  // Валідація форми реєстрації
  function validateRegisterLogin() {
    const value = document.getElementById("registerLogin").value.trim();
    if (value.length < 4) {
      setFieldError("registerLogin", "registerLoginError", "*логін повинен містити щонайменше 4 символи");
      return false;
    }
    const users = getUsers();
    const exists = users.some((u) => u.login.toLowerCase() === value.toLowerCase());
    if (exists) {
      setFieldError("registerLogin", "registerLoginError", "*цей логін уже зайнятий");
      return false;
    }
    setFieldError("registerLogin", "registerLoginError", "");
    return true;
  }

  function validateRegisterEmail() {
    const value = document.getElementById("registerEmail").value.trim();
    if (!isValidEmail(value)) {
      setFieldError("registerEmail", "registerEmailError", "*введіть коректну адресу електронної пошти");
      return false;
    }
    const users = getUsers();
    const exists = users.some((u) => u.email.toLowerCase() === value.toLowerCase());
    if (exists) {
      setFieldError("registerEmail", "registerEmailError", "*користувач з таким email уже зареєстрований");
      return false;
    }
    setFieldError("registerEmail", "registerEmailError", "");
    return true;
  }

  function validateRegisterPassword() {
    const value = document.getElementById("registerPassword").value;
    if (!isStrongEnoughPassword(value)) {
      setFieldError(
        "registerPassword",
        "registerPasswordError",
        "*пароль має містити мінімум 6 символів, літеру та цифру"
      );
      return false;
    }
    setFieldError("registerPassword", "registerPasswordError", "");
    return true;
  }

  function validateRegisterConfirmPassword() {
    const password = document.getElementById("registerPassword").value;
    const confirm = document.getElementById("registerConfirmPassword").value;
    if (!confirm || password !== confirm) {
      setFieldError(
        "registerConfirmPassword",
        "registerConfirmPasswordError",
        "*паролі не збігаються"
      );
      return false;
    }
    setFieldError("registerConfirmPassword", "registerConfirmPasswordError", "");
    return true;
  }

  document.getElementById("registerLogin").addEventListener("input", validateRegisterLogin);
  document.getElementById("registerEmail").addEventListener("input", validateRegisterEmail);
  document.getElementById("registerPassword").addEventListener("input", () => {
    validateRegisterPassword();
    if (document.getElementById("registerConfirmPassword").value) {
      validateRegisterConfirmPassword();
    }
  });
  document.getElementById("registerConfirmPassword").addEventListener("input", validateRegisterConfirmPassword);

  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearStatusMessage();

    const isLoginOk = validateRegisterLogin();
    const isEmailOk = validateRegisterEmail();
    const isPasswordOk = validateRegisterPassword();
    const isConfirmOk = validateRegisterConfirmPassword();

    if (!isLoginOk || !isEmailOk || !isPasswordOk || !isConfirmOk) return;

    const users = getUsers();
    const nextId = users.reduce((maxId, u) => Math.max(maxId, Number(u.id) || 0), 0) + 1;

    const newUser = {
      id: nextId,
      login: document.getElementById("registerLogin").value.trim(),
      email: document.getElementById("registerEmail").value.trim(),
      password: document.getElementById("registerPassword").value,
      role: "user"
    };

    users.push(newUser);
    saveUsers(users);

    setCurrentUser({
      id: newUser.id,
      login: newUser.login,
      email: newUser.email,
      role: newUser.role
    });

    showStatusMessage("Реєстрація успішна! Переходимо до каталогу...", "success-msg");
    setTimeout(() => {
      window.location.href = "catalog.html";
    }, 600);
  });
});
