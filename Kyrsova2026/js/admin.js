function escHtml(value) { // Екранування спецсимволів для запобігання XSS-ін'єкціям у DOM
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

$(async function () { // Ініціалізація клієнтської логіки панелі адміністратора після завантаження DOM
  const user = await getCurrentUser();

  if (!user || user.role !== 'admin') { // Клієнтське приховування панелі за відсутності прав адміністратора
    $('#deniedBox').removeClass('hidden');
    $('#adminBox').addClass('hidden');
    $('#logoutLink').closest('li').toggleClass('hidden', !user);
    return;
  }

  $('#deniedBox').addClass('hidden');
  $('#adminBox').removeClass('hidden');

  let categories = []; // Локальний кеш довідника категорій
  let products = []; // Локальний кеш списку товарів каталогу

  function setStatus(text, ok = true) { // Відображення статусного повідомлення операції
    $('#adminStatusMessage').text(text).css('color', ok ? '#2e7d32' : '#c62828');
  }

  function setCurrentImageLabel(path, show = false) { // Оновлення індикатора поточного зображення товару
    const clean = path || '';
    $('#pImg').val(clean);

    if (show && clean) {
      $('#currentImgLabel').text(`Поточне фото: ${clean}`).removeClass('hidden');
    } else {
      $('#currentImgLabel').text('').addClass('hidden');
    }
  }

  function resetForm() { // Скидання форми товару у режим створення нового запису
    $('#prodForm')[0].reset();
    $('#editId').val('');
    $('#pImgFile').val('');
    setCurrentImageLabel('', false);
    $('#formTitle').text('Додати товар');
    $('#saveProductBtn').text('Зберегти товар');
    $('#cancelBtn').addClass('hidden');
  }

  function renderCategories() { // Рендеринг списку категорій у селекті форми та у вигляді чіпів
    $('#pCat').html(
      categories.map((c) => `<option value="${escHtml(c.id)}">${escHtml(c.name)}</option>`).join('')
    );

    $('#catChips').html(
      categories.map((c) => `
        <span class="cat-chip" style="display:inline-flex;align-items:center;gap:6px;background:#e0f2fe;color:#075985;padding:4px 10px;border-radius:999px;margin:4px 6px 0 0;font-size:0.85rem;">
          ${escHtml(c.name)}
          <button type="button" class="del-cat" data-id="${escHtml(c.id)}" title="Видалити" style="border:none;background:none;cursor:pointer;font-weight:700;color:#991b1b;">×</button>
        </span>
      `).join('')
    );
  }

  function renderTable() { // Рендеринг таблиці товарів із урахуванням пошукового фільтра
    const q = $('#searchTbl').val().trim().toLowerCase();
    const list = products.filter((p) =>
      !q || `${p.name} ${p.manufacturer} ${p.categoryName || ''}`.toLowerCase().includes(q)
    );

    $('#listTitle').text(`Товари (${list.length})`);

    if (!list.length) {
      $('#tblBody').html('<tr><td colspan="8">Товарів не знайдено.</td></tr>');
      return;
    }

    $('#tblBody').html(
      list.map((p, idx) => `
        <tr>
          <td style="white-space:nowrap;"><strong>${idx + 1}</strong></td>
          <td><img src="${escHtml(p.image)}" alt="" style="width:54px;height:40px;object-fit:cover;border-radius:6px;"></td>
          <td>${escHtml(p.name)}${p.isNew ? ' <span class="badge">Новинка</span>' : ''}</td>
          <td>${escHtml(p.categoryName || p.categoryId)}</td>
          <td>${escHtml(p.manufacturer)}</td>
          <td style="white-space:nowrap;">${formatPrice(p.price)}</td>
          <td>${Number(p.stock)}</td>
          <td style="white-space:nowrap;">
            <div style="display:inline-flex;gap:6px;flex-wrap:nowrap;">
              <button type="button" class="btn btn-secondary btn-sm edit-prod" data-id="${p.id}">Змінити</button>
              <button type="button" class="btn btn-secondary btn-sm del-prod" data-id="${p.id}">Видалити</button>
            </div>
          </td>
        </tr>
      `).join('')
    );
  }

  async function refresh() { // Синхронізація локального стану каталогу з серверним API
    const res = await apiRequest('catalog.php');
    categories = res.categories || [];
    products = res.products || [];
    renderCategories();
    renderTable();
  }

  $('#pImgFile').on('change', function () { // Відображення імені обраного файлу або відновлення поточного шляху
    const file = this.files && this.files[0];
    const isEditing = Boolean($('#editId').val());

    if (file) {
      $('#currentImgLabel').text(`Обрано файл: ${file.name}`).removeClass('hidden');
    } else if (isEditing) {
      setCurrentImageLabel($('#pImg').val(), true);
    } else {
      setCurrentImageLabel('', false);
    }
  });

  /* ----- Категорії ----- */
  $('#catForm').on('submit', async function (e) { // Обробка створення нової категорії
    e.preventDefault();
    const name = $('#catInput').val().trim();
    if (name.length < 2) return setStatus('Назва категорії: мінімум 2 символи.', false);
    try {
      await apiRequest('admin.php?action=create_category', { method: 'POST', data: { name } });
      $('#catInput').val('');
      await refresh();
      setStatus('Категорію додано.');
    } catch (err) {
      setStatus(err.message, false);
    }
  });

  $('#catChips').on('click', '.del-cat', async function () { // Обробка видалення обраної категорії
    const id = String($(this).data('id'));
    if (!confirm('Видалити категорію?')) return;
    try {
      await apiRequest('admin.php?action=delete_category', { method: 'POST', data: { id } });
      await refresh();
      setStatus('Категорію видалено.');
    } catch (err) {
      setStatus(err.message, false);
    }
  });

  /* ----- Товари (з FormData для завантаження фото на сервер) ----- */
  $('#prodForm').on('submit', async function (e) { // Валідація та надсилання форми створення/оновлення товару
    e.preventDefault();

    const id = Number($('#editId').val() || 0);
    const name = $('#pName').val().trim();
    const manufacturer = $('#pMan').val().trim();
    const categoryId = $('#pCat').val();
    const currentImage = $('#pImg').val().trim();
    const price = Number($('#pPrice').val());
    const stock = Number($('#pStock').val());
    const description = $('#pDesc').val().trim();
    const isNew = $('#pNew').is(':checked');

    const fileInput = document.getElementById('pImgFile');
    const selectedFile = fileInput && fileInput.files ? fileInput.files[0] : null;

    if (!name || !manufacturer || !categoryId || !description) {
      return setStatus('Заповніть усі поля товару.', false);
    }
    if (!id && !selectedFile) {
      return setStatus('Оберіть файл зображення товару.', false);
    }
    if (!(price >= 0) || !Number.isInteger(stock) || stock < 0) {
      return setStatus('Ціна та наявність мають бути невід’ємними числами (наявність — цілим).', false);
    }

    const formData = new FormData(); // Формування multipart-запиту для передачі полів і файлу зображення
    if (id) formData.append('id', String(id));
    formData.append('name', name);
    formData.append('manufacturer', manufacturer);
    formData.append('categoryId', categoryId);
    if (currentImage) formData.append('image', currentImage);
    formData.append('price', String(price));
    formData.append('stock', String(stock));
    formData.append('description', description);
    formData.append('isNew', isNew ? '1' : '0');
    if (selectedFile) {
      formData.append('image_file', selectedFile);
    }

    try {
      const action = id ? 'update_product' : 'create_product';
      const resp = await fetch(`api/admin.php?action=${action}`, {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });
      const res = await resp.json();
      if (!resp.ok || !res.success) {
        throw new Error(res.message || 'Помилка збереження товару.');
      }

      resetForm();
      await refresh();
      setStatus(id ? 'Товар оновлено.' : 'Товар додано.');
    } catch (err) {
      setStatus(err.message, false);
    }
  });

  $('#tblBody').on('click', '.edit-prod', function () { // Заповнення форми даними товару для редагування
    const id = Number($(this).data('id'));
    const p = products.find((x) => Number(x.id) === id);
    if (!p) return;

    $('#editId').val(p.id);
    $('#pName').val(p.name);
    $('#pMan').val(p.manufacturer);
    $('#pCat').val(p.categoryId);
    $('#pImgFile').val('');
    setCurrentImageLabel(p.image, true);
    $('#pPrice').val(p.price);
    $('#pStock').val(p.stock);
    $('#pDesc').val(p.description);
    $('#pNew').prop('checked', Boolean(p.isNew));

    $('#formTitle').text('Редагувати товар');
    $('#saveProductBtn').text('Оновити товар');
    $('#cancelBtn').removeClass('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#tblBody').on('click', '.del-prod', async function () { // Видалення картки товару після підтвердження
    const id = Number($(this).data('id'));
    if (!confirm('Видалити товар?')) return;
    try {
      await apiRequest('admin.php?action=delete_product', { method: 'POST', data: { id } });
      await refresh();
      setStatus('Товар видалено.');
    } catch (err) {
      setStatus(err.message, false);
    }
  });

  $('#cancelBtn').on('click', resetForm);
  $('#searchTbl').on('input', renderTable);

  $('#resetDbBtn').on('click', async function () { // Скидання каталогу до початкового набору даних
    if (!confirm('Скинути каталог до database.json? Усі поточні товари буде видалено.')) return;
    try {
      await apiRequest('admin.php?action=reset_defaults', { method: 'POST' });
      resetForm();
      await refresh();
      setStatus('Каталог скинуто до початкових даних.');
    } catch (err) {
      setStatus(err.message, false);
    }
  });

  try { // Початкове завантаження даних панелі адміністрування
    setCurrentImageLabel('', false);
    await refresh();
  } catch (err) {
    setStatus(err.message, false);
  }
});
