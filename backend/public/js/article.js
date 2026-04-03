document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const articleId = urlParams.get('id');
  
  if (articleId) {
    loadArticle(articleId);
  } else {
    showError('文章 ID 不存在');
  }
});

async function loadArticle(id) {
  try {
    const response = await fetch(`/api/articles/${id}`);
    const result = await response.json();
    
    if (result.success) {
      renderArticle(result.data);
    } else {
      showError(result.message || '文章不存在');
    }
  } catch (error) {
    console.error('加载文章失败:', error);
    showError('加载文章失败，请稍后重试');
  }
}

function renderArticle(article) {
  document.title = `${article.title} - 文章详情`;
  document.getElementById('articleTitle').textContent = article.title;
  document.getElementById('articleMeta').textContent = `发布时间：${formatDate(article.created_at)}`;
  document.getElementById('articleContent').innerHTML = article.content;
}

function showError(message) {
  document.getElementById('articleTitle').textContent = '加载失败';
  document.getElementById('articleMeta').textContent = '';
  document.getElementById('articleContent').innerHTML = `
    <div class="empty-state">
      <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <p>${escapeHtml(message)}</p>
      <a href="/" style="color: var(--primary); margin-top: 1rem; display: inline-block;">返回首页</a>
    </div>
  `;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}
