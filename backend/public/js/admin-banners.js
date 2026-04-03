let deleteId = null;

const PRESET_POSITION_LABELS = {
  'top-left': '左上',
  'top-center': '上中',
  'top-right': '右上',
  'middle-left': '左中',
  center: '居中',
  'middle-right': '右中',
  'bottom-left': '左下',
  'bottom-center': '下中',
  'bottom-right': '右下'
};

const TEXT_ALIGN_LABELS = {
  left: '左对齐',
  center: '居中',
  right: '右对齐'
};

function isSafeImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^\/uploads\/[A-Za-z0-9._~/%-]+$/.test(trimmed) || /^https?:\/\/[^\s"'<>]+$/i.test(trimmed);
}

function setImagePreview(url) {
  const preview = document.getElementById('imagePreview');
  preview.innerHTML = '';

  if (!isSafeImageUrl(url)) {
    return;
  }

  const img = document.createElement('img');
  img.src = url;
  img.alt = '预览';
  preview.appendChild(img);
}

function createSafeTableImageHtml(url, altText) {
  if (!isSafeImageUrl(url)) {
    return '-';
  }

  const safeAlt = escapeHtml(altText || 'Banner');
  return `<img src="${url}" class="table-image" alt="${safeAlt}">`;
}

document.addEventListener('DOMContentLoaded', () => {
  if (!ensureAdminAuth()) return;
  bindAdminLogout();
  loadBanners();
});

async function loadBanners() {
  try {
    const response = await authFetch('/api/banners');
    const result = await response.json();

    if (result.success) {
      renderBanners(result.data);
    }
  } catch (error) {
    console.error('加载 Banner 失败:', error);
    showToast('加载数据失败', 'error');
  }
}

function getPositionSummary(banner) {
  const mode = banner.position_mode || 'preset';
  if (mode === 'custom') {
    const x = Number(banner.custom_x ?? 50);
    const y = Number(banner.custom_y ?? 50);
    return `坐标 (${x}%, ${y}%)`;
  }
  const preset = banner.preset_position || 'center';
  return PRESET_POSITION_LABELS[preset] || '居中';
}

function renderBanners(banners) {
  const tbody = document.getElementById('bannerList');

  if (banners.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">
          <div class="empty-state-inner">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
            <p>暂无 Banner</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = banners
    .map((banner) => {
      const positionModeLabel = banner.position_mode === 'custom' ? '自定义坐标' : '预设方位';
      const positionSummary = getPositionSummary(banner);
      const textAlignLabel = TEXT_ALIGN_LABELS[banner.text_align || 'center'] || '居中';

      return `
        <tr>
          <td>${createSafeTableImageHtml(banner.image, banner.title)}</td>
          <td>${escapeHtml(banner.title)}</td>
          <td>${escapeHtml(banner.subtitle || '-')}</td>
          <td>${positionModeLabel}</td>
          <td>
            <div style="font-size: 12px; line-height: 1.4; color: var(--text-secondary);">
              <div>${escapeHtml(positionSummary)}</div>
              <div>${escapeHtml(textAlignLabel)}</div>
            </div>
          </td>
          <td>${banner.sort_order}</td>
          <td>
            <span class="badge ${banner.enabled ? 'badge-success' : 'badge-warning'}">
              ${banner.enabled ? '已启用' : '已禁用'}
            </span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn btn-secondary btn-sm" onclick="editBanner(${banner.id})">编辑</button>
              <button class="btn btn-danger btn-sm" onclick="deleteBanner(${banner.id})">删除</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function openModal() {
  document.getElementById('modalTitle').textContent = '新增 Banner';
  document.getElementById('bannerForm').reset();
  document.getElementById('bannerId').value = '';
  document.getElementById('imageUrl').value = '';
  document.getElementById('imagePreview').innerHTML = '';
  document.getElementById('bannerEnabled').value = '1';
  document.getElementById('enabledToggle').classList.add('active');
  document.getElementById('enabledLabel').textContent = '已启用';

  document.getElementById('positionMode').value = 'preset';
  document.getElementById('presetPosition').value = 'center';
  document.getElementById('customX').value = 50;
  document.getElementById('customY').value = 50;
  document.getElementById('textAlign').value = 'center';
  handlePositionModeChange();

  clearErrors();
  document.getElementById('bannerModal').classList.add('active');
}

function closeModal() {
  document.getElementById('bannerModal').classList.remove('active');
}

function handlePositionModeChange() {
  const mode = document.getElementById('positionMode').value;
  const presetGroup = document.getElementById('presetPositionGroup');
  const customGroup = document.getElementById('customPositionGroup');

  if (mode === 'custom') {
    presetGroup.style.display = 'none';
    customGroup.style.display = 'block';
  } else {
    presetGroup.style.display = 'block';
    customGroup.style.display = 'none';
  }
}

async function editBanner(id) {
  try {
    const response = await authFetch(`/api/banners/${id}`);
    const result = await response.json();

    if (result.success) {
      const banner = result.data;
      document.getElementById('modalTitle').textContent = '编辑 Banner';
      document.getElementById('bannerId').value = banner.id;
      document.getElementById('bannerTitle').value = banner.title;
      document.getElementById('bannerSubtitle').value = banner.subtitle || '';
      document.getElementById('bannerSort').value = banner.sort_order;
      document.getElementById('imageUrl').value = banner.image;
      setImagePreview(banner.image);
      document.getElementById('bannerEnabled').value = banner.enabled;

      document.getElementById('positionMode').value = banner.position_mode || 'preset';
      document.getElementById('presetPosition').value = banner.preset_position || 'center';
      document.getElementById('customX').value = Number(banner.custom_x ?? 50);
      document.getElementById('customY').value = Number(banner.custom_y ?? 50);
      document.getElementById('textAlign').value = banner.text_align || 'center';
      handlePositionModeChange();

      const toggle = document.getElementById('enabledToggle');
      const label = document.getElementById('enabledLabel');
      if (banner.enabled) {
        toggle.classList.add('active');
        label.textContent = '已启用';
      } else {
        toggle.classList.remove('active');
        label.textContent = '已禁用';
      }

      clearErrors();
      document.getElementById('bannerModal').classList.add('active');
    }
  } catch (error) {
    console.error('获取 Banner 详情失败:', error);
    showToast('获取数据失败', 'error');
  }
}

function validatePositionFields(positionMode, customX, customY) {
  let valid = true;

  if (positionMode === 'custom') {
    if (!Number.isFinite(customX) || customX < 0 || customX > 100) {
      showFieldError('customXError', 'X 坐标必须在 0-100 之间');
      valid = false;
    }

    if (!Number.isFinite(customY) || customY < 0 || customY > 100) {
      showFieldError('customYError', 'Y 坐标必须在 0-100 之间');
      valid = false;
    }
  }

  return valid;
}

async function saveBanner(event) {
  event.preventDefault();
  clearErrors();

  const title = document.getElementById('bannerTitle').value.trim();
  const imageUrl = document.getElementById('imageUrl').value.trim();
  const positionMode = document.getElementById('positionMode').value;
  const presetPosition = document.getElementById('presetPosition').value;
  const customX = Number(document.getElementById('customX').value);
  const customY = Number(document.getElementById('customY').value);
  const sortRaw = document.getElementById('bannerSort').value;
  const sortNumber = Number(sortRaw);

  let hasError = false;

  if (!title) {
    showFieldError('titleError', '请输入大标题');
    hasError = true;
  }

  if (!imageUrl) {
    showFieldError('imageError', '请上传图片');
    hasError = true;
  } else if (!isSafeImageUrl(imageUrl)) {
    showFieldError('imageError', '图片地址不合法');
    hasError = true;
  }

  if (!validatePositionFields(positionMode, customX, customY)) {
    hasError = true;
  }

  if (!Number.isInteger(sortNumber)) {
    showFieldError('sortError', '排序值必须是整数');
    hasError = true;
  }

  if (hasError) {
    showToast('请修正表单错误后重试', 'error');
    return;
  }

  const data = {
    image: imageUrl,
    title,
    subtitle: document.getElementById('bannerSubtitle').value.trim(),
    sort_order: sortNumber,
    enabled: parseInt(document.getElementById('bannerEnabled').value, 10),
    position_mode: positionMode,
    preset_position: presetPosition,
    custom_x: customX,
    custom_y: customY,
    text_align: document.getElementById('textAlign').value
  };

  const id = document.getElementById('bannerId').value;
  const url = id ? `/api/banners/${id}` : '/api/banners';
  const method = id ? 'PUT' : 'POST';

  try {
    const response = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (result.success) {
      showToast(id ? '更新成功' : '创建成功', 'success');
      closeModal();
      loadBanners();
    } else {
      showToast(result.message || '操作失败', 'error');
    }
  } catch (error) {
    console.error('保存 Banner 失败:', error);
    showToast('保存失败', 'error');
  }
}

function deleteBanner(id) {
  deleteId = id;
  document.getElementById('confirmDialog').classList.add('active');
}

function closeConfirm() {
  deleteId = null;
  document.getElementById('confirmDialog').classList.remove('active');
}

async function confirmDelete() {
  if (!deleteId) return;

  try {
    const response = await authFetch(`/api/banners/${deleteId}`, { method: 'DELETE' });
    const result = await response.json();

    if (result.success) {
      showToast('删除成功', 'success');
      loadBanners();
    } else {
      showToast(result.message || '删除失败', 'error');
    }
  } catch (error) {
    console.error('删除 Banner 失败:', error);
    showToast('删除失败', 'error');
  }

  closeConfirm();
}

function toggleEnabled() {
  const toggle = document.getElementById('enabledToggle');
  const label = document.getElementById('enabledLabel');
  const input = document.getElementById('bannerEnabled');

  toggle.classList.toggle('active');
  if (toggle.classList.contains('active')) {
    input.value = '1';
    label.textContent = '已启用';
  } else {
    input.value = '0';
    label.textContent = '已禁用';
  }
}

async function previewImage(input) {
  if (!input.files || !input.files[0]) return;

  const file = input.files[0];
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await authFetch('/api/upload', {
      method: 'POST',
      body: formData
    });

    const result = await response.json();

    if (result.success) {
      document.getElementById('imageUrl').value = result.data.url;
      setImagePreview(result.data.url);
      clearFieldError('imageError');
    } else {
      showToast(result.message || '上传失败', 'error');
    }
  } catch (error) {
    console.error('上传图片失败:', error);
    showToast('上传失败', 'error');
  }
}

function showFieldError(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.style.display = 'block';
}

function clearFieldError(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = 'none';
}

function clearErrors() {
  document.querySelectorAll('.form-error').forEach((el) => {
    el.style.display = 'none';
  });
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-message">${escapeHtml(message)}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 5000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
