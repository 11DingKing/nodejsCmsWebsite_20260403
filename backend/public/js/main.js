let currentBannerIndex = 0;
let bannerCount = 0;
let autoPlayTimer = null;

let currentPage = 1;
let hasMoreArticles = true;
let isLoadingArticles = false;

const POSITION_MODES = ["preset", "custom"];
const PRESET_POSITIONS = [
  "top-left",
  "top-center",
  "top-right",
  "middle-left",
  "center",
  "middle-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];
const TEXT_ALIGNS = ["left", "center", "right"];

document.addEventListener("DOMContentLoaded", () => {
  loadBanners();
  loadArticles();
});

function clampNumber(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}

function isSafeImageUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    /^\/uploads\/[A-Za-z0-9._~/%-]+$/.test(trimmed) ||
    /^https?:\/\/[^\s"'<>]+$/i.test(trimmed)
  );
}

function normalizeBannerPosition(banner) {
  const position_mode = POSITION_MODES.includes(banner.position_mode)
    ? banner.position_mode
    : "preset";
  const preset_position = PRESET_POSITIONS.includes(banner.preset_position)
    ? banner.preset_position
    : "center";
  const text_align = TEXT_ALIGNS.includes(banner.text_align)
    ? banner.text_align
    : "center";

  const custom_x = clampNumber(Number(banner.custom_x), 8, 92, 50);
  const custom_y = clampNumber(Number(banner.custom_y), 0, 100, 50);

  return {
    position_mode,
    preset_position,
    custom_x,
    custom_y,
    text_align,
  };
}

function buildOverlayClass(position) {
  const classes = ["banner-overlay", `banner-align-${position.text_align}`];

  if (position.position_mode === "custom") {
    classes.push("banner-overlay-custom");
  } else {
    classes.push(
      "banner-overlay-preset",
      `banner-pos-${position.preset_position}`,
    );
  }

  return classes.join(" ");
}

function buildOverlayStyle(position) {
  if (position.position_mode !== "custom") {
    return "";
  }

  return `--banner-custom-x:${position.custom_x}%; --banner-custom-y:${position.custom_y}%;`;
}

function createBannerImageHtml(url, title) {
  const safeTitle = escapeHtml(title || "banner");
  if (!isSafeImageUrl(url)) {
    return `<div class="banner-image-fallback" aria-label="${safeTitle}"></div>`;
  }

  return `<img src="${url}" alt="${safeTitle}">`;
}

async function loadBanners() {
  try {
    const response = await fetch("/api/banners/enabled");
    const result = await response.json();

    if (result.success && result.data.length > 0) {
      renderBanners(result.data);
      startAutoPlay();
    } else {
      document.getElementById("bannerSection").innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; height: 100%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
          <div style="text-align: center; color: white;">
            <h1 style="font-size: 3rem; margin-bottom: 1rem;">欢迎访问</h1>
            <p style="font-size: 1.25rem; opacity: 0.9;">精彩内容即将呈现</p>
          </div>
        </div>
      `;
    }
  } catch (error) {
    console.error("加载 Banner 失败:", error);
  }
}

function renderBanners(banners) {
  bannerCount = banners.length;
  const track = document.getElementById("bannerTrack");
  const dots = document.getElementById("bannerDots");

  track.innerHTML = banners
    .map((banner) => {
      const position = normalizeBannerPosition(banner);
      const overlayClass = buildOverlayClass(position);
      const overlayStyle = buildOverlayStyle(position);

      return `
        <div class="banner-slide">
          ${createBannerImageHtml(banner.image, banner.title)}
          <div class="${overlayClass}" ${overlayStyle ? `style="${overlayStyle}"` : ""}>
            <div class="banner-overlay-content">
              <h1 class="banner-title">${escapeHtml(banner.title)}</h1>
              ${banner.subtitle ? `<p class="banner-subtitle">${escapeHtml(banner.subtitle)}</p>` : ""}
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  dots.innerHTML = banners
    .map(
      (_, index) =>
        `<div class="banner-dot ${index === 0 ? "active" : ""}" onclick="goToBanner(${index})"></div>`,
    )
    .join("");

  document.getElementById("bannerPrev").addEventListener("click", prevBanner);
  document.getElementById("bannerNext").addEventListener("click", nextBanner);
}

function goToBanner(index) {
  currentBannerIndex = index;
  updateBannerPosition();
  resetAutoPlay();
}

function prevBanner() {
  currentBannerIndex = (currentBannerIndex - 1 + bannerCount) % bannerCount;
  updateBannerPosition();
  resetAutoPlay();
}

function nextBanner() {
  currentBannerIndex = (currentBannerIndex + 1) % bannerCount;
  updateBannerPosition();
  resetAutoPlay();
}

function updateBannerPosition() {
  const track = document.getElementById("bannerTrack");
  track.style.transform = `translateX(-${currentBannerIndex * 100}%)`;

  const dots = document.querySelectorAll(".banner-dot");
  dots.forEach((dot, index) => {
    dot.classList.toggle("active", index === currentBannerIndex);
  });
}

function startAutoPlay() {
  autoPlayTimer = setInterval(() => {
    currentBannerIndex = (currentBannerIndex + 1) % bannerCount;
    updateBannerPosition();
  }, 5000);
}

function resetAutoPlay() {
  clearInterval(autoPlayTimer);
  startAutoPlay();
}

async function loadArticles(append = false) {
  if (isLoadingArticles) return;
  isLoadingArticles = true;

  const loadMoreBtn = document.getElementById("loadMoreBtn");
  if (loadMoreBtn) {
    loadMoreBtn.textContent = "加载中...";
    loadMoreBtn.disabled = true;
  }

  try {
    const response = await fetch(
      `/api/articles?page=${currentPage}&pageSize=10`,
    );
    const result = await response.json();

    if (result.success && result.data.articles.length > 0) {
      renderArticles(result.data.articles, append);
      hasMoreArticles = result.data.pagination.hasMore;
      updateLoadMoreButton();
    } else if (!append) {
      document.getElementById("articlesGrid").innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          <p>暂无文章</p>
        </div>
      `;
      hasMoreArticles = false;
      updateLoadMoreButton();
    }
  } catch (error) {
    console.error("加载文章失败:", error);
  } finally {
    isLoadingArticles = false;
    if (loadMoreBtn) {
      loadMoreBtn.textContent = "加载更多";
      loadMoreBtn.disabled = false;
    }
  }
}

function updateLoadMoreButton() {
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  if (!loadMoreBtn) return;

  if (hasMoreArticles) {
    loadMoreBtn.style.display = "block";
  } else {
    loadMoreBtn.style.display = "none";
  }
}

function loadMoreArticles() {
  if (!hasMoreArticles || isLoadingArticles) return;
  currentPage++;
  loadArticles(true);
}

function renderArticles(articles, append = false) {
  const grid = document.getElementById("articlesGrid");
  const html = articles
    .map((article) => {
      const excerpt = stripHtml(article.content || "").substring(0, 100);
      const cardImage = getArticleCoverImage(article);

      return `
        <div class="article-card" onclick="location.href='/article?id=${article.id}'">
          <div class="article-card-image">
            ${
              cardImage
                ? `<img src="${cardImage}" alt="${escapeHtml(article.title)}">`
                : `<div class="article-image-fallback">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                    </svg>
                  </div>`
            }
          </div>
          <div class="article-card-content">
            <h3 class="article-card-title">${escapeHtml(article.title)}</h3>
            <p class="article-card-excerpt">${escapeHtml(excerpt)}...</p>
            <div class="article-card-meta">${formatDate(article.created_at)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  if (append) {
    grid.insertAdjacentHTML("beforeend", html);
  } else {
    grid.innerHTML = html;
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent || div.innerText || "";
}

function extractFirstImage(html) {
  const match = html.match(/<img[^>]+src="([^">]+)"/);
  if (!match) return null;
  const candidate = match[1];
  return isSafeImageUrl(candidate) ? candidate : null;
}

function getArticleCoverImage(article) {
  if (isSafeImageUrl(article.cover_image)) {
    return article.cover_image.trim();
  }
  return extractFirstImage(article.content || "");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}
