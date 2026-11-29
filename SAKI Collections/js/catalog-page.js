import { loadCatalog, JEWELLERY_CATEGORIES, SAREE_CATEGORIES } from './store.js';
import { renderHeader, renderFooter, renderProductGrid, escapeHtml } from './ui.js';

async function initCatalogPage() {
  const mode = document.body.dataset.pageMode || 'jewellery'; // 'jewellery' | 'sarees' | 'new-arrivals' | 'search'
  const catalog = await loadCatalog();

  renderHeader(mode, catalog);
  renderFooter(catalog);

  const params = new URLSearchParams(window.location.search);
  let activeCategory = params.get('category') || 'All';
  let activeCollection = params.get('collection') || 'All';
  let queryText = (params.get('q') || '').trim();
  let sortBy = 'featured';
  let hideOutOfStock = false;

  const pillsContainer = document.getElementById('category-pills');
  const gridContainer = document.getElementById('catalog-products-grid');
  const countEl = document.getElementById('catalog-count');
  const sortSelect = document.getElementById('catalog-sort');
  const stockCheckbox = document.getElementById('hide-oos-checkbox');
  const inlineFilterInput = document.getElementById('inline-filter-input');
  const heroTitle = document.getElementById('page-hero-title');

  if (inlineFilterInput && queryText) {
    inlineFilterInput.value = queryText;
  }

  let baseProducts = catalog.products;
  let categories = [];

  if (mode === 'jewellery') {
    baseProducts = catalog.products.filter((p) => p.collection === 'Jewellery');
    categories = ['All', ...JEWELLERY_CATEGORIES];
  } else if (mode === 'sarees') {
    baseProducts = catalog.products.filter((p) => p.collection === 'Sarees');
    categories = ['All', ...SAREE_CATEGORIES];
  } else if (mode === 'new-arrivals') {
    baseProducts = catalog.products.filter((p) => p.isNewArrival);
    categories = ['All', 'Jewellery', 'Sarees'];
  } else if (mode === 'search') {
    categories = ['All', 'Jewellery', 'Sarees'];
    if (heroTitle && queryText) {
      heroTitle.textContent = `Search Results for "${queryText}"`;
    }
  }

  function renderPills() {
    if (!pillsContainer) return;
    pillsContainer.innerHTML = categories
      .map((cat) => {
        const isSelected =
          mode === 'new-arrivals' || mode === 'search'
            ? activeCollection === cat
            : activeCategory === cat;
        return `<button type="button" class="category-pill ${isSelected ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
      })
      .join('');

    pillsContainer.querySelectorAll('.category-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.cat;
        if (mode === 'new-arrivals' || mode === 'search') {
          activeCollection = chosen;
        } else {
          activeCategory = chosen;
          const url = new URL(window.location.href);
          if (chosen === 'All') url.searchParams.delete('category');
          else url.searchParams.set('category', chosen);
          window.history.replaceState({}, '', url);
        }
        renderPills();
        applyFiltersAndRender();
      });
    });
  }

  function applyFiltersAndRender() {
    let list = [...baseProducts];

    if (mode === 'jewellery' || mode === 'sarees') {
      if (activeCategory !== 'All') {
        list = list.filter((p) => p.category.toLowerCase() === activeCategory.toLowerCase());
      }
      if (heroTitle && activeCategory !== 'All') {
        heroTitle.textContent = activeCategory;
      } else if (heroTitle) {
        heroTitle.textContent = mode === 'jewellery' ? '1-Gram Gold Jewellery Collection' : 'Signature Saree Collection';
      }
    } else {
      if (activeCollection !== 'All') {
        list = list.filter((p) => p.collection === activeCollection);
      }
    }

    if (queryText) {
      const q = queryText.toLowerCase();
      list = list.filter((p) =>
        `${p.name} ${p.category} ${p.collection} ${p.description}`.toLowerCase().includes(q)
      );
      if (mode === 'search' && heroTitle) {
        heroTitle.textContent = `Search Results for "${queryText}"`;
      }
    }

    if (hideOutOfStock) {
      list = list.filter((p) => !p.outOfStock);
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else {
      list.sort((a, b) => Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
    }

    if (countEl) {
      countEl.textContent = `Showing ${list.length} ${list.length === 1 ? 'product' : 'products'}`;
    }

    renderProductGrid(
      gridContainer,
      list,
      catalog.settings,
      'No matching products found',
      'Try clearing filters or message us on WhatsApp (+91 98491 56281) for custom requests.'
    );
  }

  sortSelect?.addEventListener('change', (e) => {
    sortBy = e.target.value;
    applyFiltersAndRender();
  });

  stockCheckbox?.addEventListener('change', (e) => {
    hideOutOfStock = e.target.checked;
    applyFiltersAndRender();
  });

  inlineFilterInput?.addEventListener('input', (e) => {
    queryText = e.target.value.trim();
    applyFiltersAndRender();
  });

  renderPills();
  applyFiltersAndRender();
}

initCatalogPage();
