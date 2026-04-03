let deleteId = null;
let editMode = false;
let quill = null;

function isSafeImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^\/uploads\/[A-Za-z0-9._~/%-]+$/.test(trimmed) || /^https?:\/\/[^\s"'<>]+$/i.test(trimmed);
}

function createSafeTableImageHtml(url, altText) {
  if (!isSafeImageUrl(url)) {
    return '<div class="table-image" style="display:flex;align-items:center;justify-content:center;color:#9ca3af;font-size:12px;">无封面</div>';
  }

  const img = document.createElement('img');
  img.className = 'table-image';
  img.src = url.trim();
  img.alt = altText || '文章封面';
  return img.outerHTML;
}

function setCoverPreview(url) {
  const preview = document.getElementById('articleCoverPreview');
  const uploadCard = document.getElementById('articleCoverUploadCard');
  if (!preview) return;

  if (!isSafeImageUrl(url)) {
    preview.innerHTML = '';
    if (uploadCard) {
      uploadCard.classList.remove('active');
    }
    return;
  }

  const img = document.createElement('img');
  img.src = url.trim();
  img.alt = '封面预览';
  preview.innerHTML = '';
  preview.appendChild(img);
  if (uploadCard) {
    uploadCard.classList.add('active');
  }
}

function setCoverFilename(fileName) {
  const el = document.getElementById('articleCoverFilename');
  if (!el) return;
  el.textContent = fileName || '尚未选择文件';
}

document.addEventListener('DOMContentLoaded', () => {
  if (!ensureAdminAuth()) return;
  bindAdminLogout();
  initEditor();
  loadArticles();
});

function initEditor() {
  quill = new Quill('#editor', {
    theme: 'snow',
    placeholder: '请输入文章内容...',
    modules: {
      toolbar: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        [{ 'align': [] }],
        ['link', 'image'],
        ['clean']
      ]
    }
  });

  quill.getModule('toolbar').addHandler('image', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await authFetch('/api/upload', {
          method: 'POST',
          body: formData
        });
        const result = await response.json();

        if (result.success) {
          const range = quill.getSelection(true);
          quill.insertEmbed(range.index, 'image', result.data.url);
          quill.setSelection(range.index + 1);
        } else {
          showToast(result.message || '上传失败', 'error');
        }
      } catch (error) {
        console.error('上传图片失败:', error);
        showToast('上传失败', 'error');
      }
    };
    input.click();
  });
}

async function loadArticles() {
  try {
    const response = await authFetch('/api/articles');
    const result = await response.json();

    if (result.success) {
      renderArticles(result.data);
    }
  } catch (error) {
    console.error('加载文章失败:', error);
    showToast('加载数据失败', 'error');
  }
}

function renderArticles(articles) {
  const tbody = document.getElementById('articleList');

  if (articles.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          <div class="empty-state-inner">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            <p>暂无文章</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = articles.map(article => `
    <tr>
      <td>${createSafeTableImageHtml(article.cover_image, article.title)}</td>
      <td>${escapeHtml(article.title)}</td>
      <td>${article.sort_order}</td>
      <td>${formatDate(article.created_at)}</td>
      <td>${formatDate(article.updated_at)}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-secondary btn-sm" onclick="editArticle(${article.id})">编辑</button>
          <button class="btn btn-danger btn-sm" onclick="deleteArticle(${article.id})">删除</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openModal() {
  editMode = false;
  document.getElementById('modalTitle').textContent = '新增文章';
  document.getElementById('articleForm').reset();
  document.getElementById('articleId').value = '';
  document.getElementById('articleCover').value = '';
  document.getElementById('articleCoverFile').value = '';
  setCoverFilename('');
  setCoverPreview('');
  quill.setContents([]);
  clearErrors();
  document.getElementById('articleModal').classList.add('active');
}

function closeModal() {
  document.getElementById('articleModal').classList.remove('active');
}

async function editArticle(id) {
  try {
    const response = await authFetch(`/api/articles/${id}`);
    const result = await response.json();

    if (result.success) {
      editMode = true;
      const article = result.data;
      document.getElementById('modalTitle').textContent = '编辑文章';
      document.getElementById('articleId').value = article.id;
      document.getElementById('articleTitle').value = article.title;
      document.getElementById('articleSort').value = article.sort_order;
      document.getElementById('articleCover').value = article.cover_image || '';
      document.getElementById('articleCoverFile').value = '';
      setCoverFilename(article.cover_image ? '已存在封面（可重新上传）' : '');
      setCoverPreview(article.cover_image || '');
      quill.root.innerHTML = article.content;
      clearErrors();
      document.getElementById('articleModal').classList.add('active');
    }
  } catch (error) {
    console.error('获取文章详情失败:', error);
    showToast('获取数据失败', 'error');
  }
}

async function saveArticle(event) {
  event.preventDefault();
  clearErrors();

  const title = document.getElementById('articleTitle').value.trim();
  const content = quill.root.innerHTML;
  const textContent = quill.getText().trim();

  let hasError = false;

  if (!title) {
    showFieldError('titleError', '请输入文章标题');
    hasError = true;
  }

  if (!textContent) {
    showFieldError('contentError', '请输入文章内容');
    hasError = true;
  }

  if (hasError) {
    showToast('请填写必填项', 'error');
    return;
  }

  const sortOrderValue = document.getElementById('articleSort').value;
  const sortOrder = sortOrderValue === '' ? 0 : Number(sortOrderValue);
  if (!Number.isInteger(sortOrder)) {
    showToast('排序值必须是整数', 'error');
    return;
  }

  const coverImage = document.getElementById('articleCover').value.trim();
  if (coverImage && !isSafeImageUrl(coverImage)) {
    showToast('封面图地址无效', 'error');
    return;
  }

  const data = {
    title: title,
    content: content,
    cover_image: coverImage,
    sort_order: sortOrder
  };

  const id = document.getElementById('articleId').value;
  const url = id ? `/api/articles/${id}` : '/api/articles';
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
      loadArticles();
    } else {
      showToast(result.message || '操作失败', 'error');
    }
  } catch (error) {
    console.error('保存文章失败:', error);
    showToast('保存失败', 'error');
  }
}

async function uploadCoverImage(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  setCoverFilename(file.name);

  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await authFetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    const result = await response.json();

    if (!result.success || !isSafeImageUrl(result.data?.url)) {
      setCoverFilename('');
      showToast(result.message || '封面上传失败', 'error');
      return;
    }

    document.getElementById('articleCover').value = result.data.url;
    setCoverPreview(result.data.url);
    showToast('封面上传成功', 'success');
  } catch (error) {
    console.error('封面上传失败:', error);
    showToast('封面上传失败', 'error');
  }
}

function deleteArticle(id) {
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
    const response = await authFetch(`/api/articles/${deleteId}`, { method: 'DELETE' });
    const result = await response.json();

    if (result.success) {
      showToast('删除成功', 'success');
      loadArticles();
    } else {
      showToast(result.message || '删除失败', 'error');
    }
  } catch (error) {
    console.error('删除文章失败:', error);
    showToast('删除失败', 'error');
  }

  closeConfirm();
}

function showFieldError(id, message) {
  const el = document.getElementById(id);
  el.textContent = message;
  el.style.display = 'block';
}

function clearErrors() {
  document.querySelectorAll('.form-error').forEach(el => {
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

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}
