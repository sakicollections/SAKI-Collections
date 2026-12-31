import {
  COLLECTIONS_CONFIG,
  COLLECTION_NAMES,
  getCollectionConfig,
  extractInstagramHandle,
  MAX_PRODUCT_IMAGES,
  loadCatalog,
  writeLocalCatalogOverride,
  getProductImages,
  getProductCode,
  formatINR
} from './store.js';
import { escapeHtml } from './ui.js';

const TOKEN_KEY = 'sakicollections/SAKI-Collections';
const LOCAL_FALLBACK_PASS = 'SAKI@2026';

let state = {
  products: [],
  settings: {},
  r2Connected: false,
  kvConnected: false,
  cloudConnected: false,
  storageMode: 'static',
  apiAvailable: false,
  token: sessionStorage.getItem(TOKEN_KEY) || '',
  activeTab: 'all',
  categoryFilter: 'All',
  searchQuery: '',
  defaultPasswordActive: false,
  editorImages: [],
  replaceTargetIndex: -1,
  isMigrating: false
};

const loginSection = document.getElementById('admin-login-section');
const dashboardSection = document.getElementById('admin-dashboard-section');
const logoutBtn = document.getElementById('admin-logout-btn');
const storageBadge = document.getElementById('admin-storage-badge');
const modeBanner = document.getElementById('admin-mode-banner');
const toastEl = document.getElementById('admin-toast');

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function getStorageLabel() {
  if (state.r2Connected) return 'Cloudflare R2';
  if (state.kvConnected) return 'Cloudflare KV';
  return 'Local Preview Mode';
}

function countEmbeddedDataImages() {
  let count = 0;
  for (const p of state.products) {
    if (Array.isArray(p.images) && p.images.length) {
      for (const img of p.images) {
        if (typeof img === 'string' && img.startsWith('data:image/')) count++;
      }
    } else if (typeof p.image === 'string' && p.image.startsWith('data:image/')) {
      count++;
    }
  }
  return count;
}

function updateStorageUI() {
  const storageLabel = getStorageLabel();
  if (state.cloudConnected) {
    storageBadge.textContent = `Cloud Sync Active (${storageLabel})`;
    storageBadge.classList.add('cloud');

    const embeddedCount = countEmbeddedDataImages();
    const notices = [];

    if (embeddedCount > 0 && state.r2Connected) {
      notices.push(`
        <span><strong>Speed &amp; Storage Upgrade:</strong> Found <strong>${embeddedCount}</strong> embedded photo${embeddedCount === 1 ? '' : 's'} inside your catalog JSON. Move them to your <code>product-images</code> R2 bucket so your website loads fast and publishes reliably.</span>
        <button type="button" id="migrate-r2-btn" class="mini-btn save" ${state.isMigrating ? 'disabled' : ''}>${state.isMigrating ? 'Migrating...' : `Move ${embeddedCount} Photos to R2`}</button>
      `);
    }

    if (state.defaultPasswordActive) {
      notices.push(
        `<span><strong>Security Tip:</strong> You are currently using the default passcode. Set <code>ADMIN_PASSWORD</code> in Cloudflare Pages → Settings → Environment Variables.</span>`
      );
    }

    if (notices.length > 0) {
      modeBanner.style.display = 'flex';
      modeBanner.innerHTML = notices.join('');
      const migrateBtn = document.getElementById('migrate-r2-btn');
      if (migrateBtn) {
        migrateBtn.addEventListener('click', () => migrateEmbeddedImagesToR2(migrateBtn));
      }
    } else {
      modeBanner.style.display = 'none';
    }
  } else {
    storageBadge.textContent = 'Local Preview Mode';
    storageBadge.classList.remove('cloud');
    modeBanner.style.display = 'flex';
    modeBanner.innerHTML = `
      <span><strong>Local / Static Mode:</strong> Changes save in this browser only. On Cloudflare Pages, go to <strong>Settings → Functions → R2 bucket bindings</strong> and bind your <code>product-images</code> bucket with variable name <code>PRODUCT_IMAGES</code> so every upload publishes directly to the live website.</span>
    `;
  }
}

async function migrateEmbeddedImagesToR2(btn) {
  if (state.isMigrating || !state.r2Connected || !state.token || state.token === 'local-preview-token') return;

  const total = countEmbeddedDataImages();
  if (!total) return;

  if (!confirm(`Move ${total} embedded product photo${total === 1 ? '' : 's'} to your Cloudflare R2 "product-images" bucket and publish the optimized catalog live?`)) {
    return;
  }

  state.isMigrating = true;
  if (btn) btn.disabled = true;

  let done = 0;
  let failed = 0;

  try {
    for (const p of state.products) {
      const imgs = Array.isArray(p.images) && p.images.length
        ? [...p.images]
        : (typeof p.image === 'string' && p.image.trim() ? [p.image.trim()] : []);

      let changed = false;
      for (let i = 0; i < imgs.length; i++) {
        const src = imgs[i];
        if (typeof src === 'string' && src.startsWith('data:image/')) {
          if (btn) btn.textContent = `Uploading ${done + 1} / ${total}...`;
          try {
            const uploadedUrl = await uploadImageDataUrl(src);
            imgs[i] = uploadedUrl;
            changed = true;
            done++;
          } catch (err) {
            failed++;
            console.error('Migration upload failed for', p.id, i, err);
          }
        }
      }

      if (changed) {
        p.images = imgs;
        p.image = imgs[0] || p.image;
      }
    }

    if (btn) btn.textContent = 'Publishing catalog...';
    await persistCatalog();
    renderProductsTable();

    if (failed > 0) {
      alert(`Moved ${done} photo(s) to R2. ${failed} photo(s) failed — you can click the button again to retry the remaining ones.`);
    } else {
      showToast(`All ${done} photos moved to Cloudflare R2 & published live!`);
    }
  } catch (err) {
    alert(err.message || 'Migration interrupted. Please try again.');
  } finally {
    state.isMigrating = false;
    updateStorageUI();
  }
}

async function persistCatalog() {
  if (state.cloudConnected && state.token && state.token !== 'local-preview-token') {
    const res = await fetch('/api/catalog', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.token}`
      },
      body: JSON.stringify({
        products: state.products,
        settings: state.settings
      })
    });
    let data = {};
    try {
      data = await res.json();
    } catch {
      // non-JSON response
    }
    if (!res.ok || !data.ok) {
      if (res.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        alert('Session expired. Please sign in again.');
        window.location.reload();
        return false;
      }
      throw new Error(data.error || `Failed to save catalog (HTTP ${res.status})`);
    }
    // Best-effort local cache sync; never block live publish on browser quota limits
    try {
      await writeLocalCatalogOverride({
        products: state.products,
        settings: state.settings
      });
    } catch {
      // ignore local cache quota errors
    }
    showToast(`Published live to website (${getStorageLabel()})!`);
    updateStorageUI();
    return true;
  }

  await writeLocalCatalogOverride({
    products: state.products,
    settings: state.settings
  });
  showToast('Saved locally in this browser (bind PRODUCT_IMAGES R2 to publish live)');
  return true;
}

async function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/webp', 0.84);
        resolve(dataUrl.startsWith('data:image/webp') ? dataUrl : canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Could not read image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

async function uploadImageDataUrl(dataUrl) {
  if (state.cloudConnected && state.token && state.token !== 'local-preview-token') {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.token}`
      },
      body: JSON.stringify({ dataUrl })
    });
    let data = {};
    try {
      data = await res.json();
    } catch {
      // non-JSON response
    }
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Image upload failed (HTTP ${res.status})`);
    }
    return data.url;
  }
  return dataUrl;
}

function updateStats() {
  document.getElementById('stat-total').textContent = state.products.length;
  document.getElementById('stat-jewellery').textContent = state.products.filter((p) => p.collection === 'Jewellery').length;
  document.getElementById('stat-sarees').textContent = state.products.filter((p) => p.collection === 'Sarees').length;
  document.getElementById('stat-rakhi').textContent = state.products.filter((p) => p.collection === 'Rakhi').length;
  document.getElementById('stat-celebrations').textContent = state.products.filter((p) => p.collection === 'Celebrations').length;
  document.getElementById('stat-kids-toys').textContent = state.products.filter((p) => p.collection === 'Kids & Toys').length;
  document.getElementById('stat-oos').textContent = state.products.filter((p) => p.outOfStock).length;
}

function populateCategoryFilter() {
  const select = document.getElementById('admin-category-filter');
  let cats = [];
  if (COLLECTIONS_CONFIG[state.activeTab]) {
    cats = COLLECTIONS_CONFIG[state.activeTab].categories;
  } else {
    cats = COLLECTION_NAMES.flatMap((name) => COLLECTIONS_CONFIG[name].categories);
  }

  select.innerHTML =
    '<option value="All">All Categories</option>' +
    cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (!cats.includes(state.categoryFilter)) {
    state.categoryFilter = 'All';
  }
  select.value = state.categoryFilter;
}

function renderProductsTable() {
  const tbody = document.getElementById('admin-products-tbody');
  let list = [...state.products];

  if (COLLECTIONS_CONFIG[state.activeTab]) {
    list = list.filter((p) => p.collection === state.activeTab);
  }
  if (state.categoryFilter !== 'All') {
    list = list.filter((p) => p.category === state.categoryFilter);
  }
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    list = list.filter((p) =>
      `${p.name} ${p.category} ${p.collection} ${p.description}`.toLowerCase().includes(q)
    );
  }

  document.getElementById('admin-showing-count').textContent = `Showing ${list.length} of ${state.products.length} products`;

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:40px;color:var(--muted);">No products match your filter. Click <strong>+ Add New Product</strong> to add one.</td></tr>`;
    return;
  }

  tbody.innerHTML = list
    .map(
      (p) => {
        const imgs = getProductImages(p);
        const primaryImg = imgs[0];
        const code = getProductCode(p);
        return `
    <tr data-row-id="${escapeHtml(p.id)}">
      <td>
        <img src="${escapeHtml(primaryImg)}" alt="${escapeHtml(p.name)}" class="admin-thumb" />
        <div style="font-size:0.7rem;color:var(--muted);margin-top:4px;text-align:center;">${imgs.length} ${imgs.length === 1 ? 'photo' : 'photos'}</div>
      </td>
      <td>
        <div style="font-weight:700;color:var(--maroon-900);margin-bottom:3px;">${escapeHtml(p.name)}</div>
        <div style="font-size:0.78rem;color:var(--gold-700);font-weight:700;">${escapeHtml(p.collection)} • ${escapeHtml(p.category)}</div>
        <div style="font-size:0.74rem;color:var(--muted);">Code: ${escapeHtml(code)}</div>
        <div style="font-size:0.78rem;color:var(--muted);max-width:340px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.description)}</div>
      </td>
      <td>
        <div class="inline-price-group">
          <span style="font-weight:700;">₹</span>
          <input type="number" class="inline-price-input" value="${Number(p.price)}" min="1" step="1" data-price-input="${escapeHtml(p.id)}" aria-label="Selling price for ${escapeHtml(p.name)}" />
          <button type="button" class="mini-btn save" data-save-price="${escapeHtml(p.id)}">Update</button>
        </div>
        <div style="font-size:0.72rem;color:var(--muted);margin-top:4px;">Display: ₹${formatINR(p.price)}</div>
      </td>
      <td>
        <div class="toggle-stack">
          <label class="switch-label">
            <input type="checkbox" data-toggle="isNewArrival" data-id="${escapeHtml(p.id)}" ${p.isNewArrival ? 'checked' : ''} />
            New Arrival
          </label>
          <label class="switch-label">
            <input type="checkbox" data-toggle="isBestSeller" data-id="${escapeHtml(p.id)}" ${p.isBestSeller ? 'checked' : ''} />
            Best Seller
          </label>
          <label class="switch-label" style="color:${p.outOfStock ? 'var(--danger)' : 'inherit'};">
            <input type="checkbox" data-toggle="outOfStock" data-id="${escapeHtml(p.id)}" ${p.outOfStock ? 'checked' : ''} />
            Out of Stock
          </label>
        </div>
      </td>
      <td>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="mini-btn" data-edit-id="${escapeHtml(p.id)}">Edit / Photos</button>
          <button type="button" class="mini-btn danger" data-delete-id="${escapeHtml(p.id)}">Delete</button>
        </div>
      </td>
    </tr>`;
      }
    )
    .join('');

  // Quick Price Update
  tbody.querySelectorAll('[data-save-price]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.savePrice;
      const input = tbody.querySelector(`[data-price-input="${id}"]`);
      const nextPrice = Number(input.value);
      if (!nextPrice || nextPrice < 1) {
        alert('Please enter a valid price in ₹');
        return;
      }
      const item = state.products.find((p) => p.id === id);
      if (!item) return;
      const prevPrice = item.price;
      item.price = Math.round(nextPrice);
      try {
        await persistCatalog();
      } catch (err) {
        item.price = prevPrice;
        alert(err.message || 'Could not update price. Please try again.');
      }
      renderProductsTable();
    });
  });

  // Toggles (New Arrival / Best Seller / Out of Stock)
  tbody.querySelectorAll('[data-toggle]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const id = cb.dataset.id;
      const field = cb.dataset.toggle;
      const item = state.products.find((p) => p.id === id);
      if (!item) return;
      const prevVal = item[field];
      item[field] = cb.checked;
      updateStats();
      try {
        await persistCatalog();
      } catch (err) {
        item[field] = prevVal;
        updateStats();
        alert(err.message || 'Could not save change. Please try again.');
      }
      renderProductsTable();
    });
  });

  // Edit button
  tbody.querySelectorAll('[data-edit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.products.find((p) => p.id === btn.dataset.editId);
      if (item) openProductModal(item);
    });
  });

  // Delete button
  tbody.querySelectorAll('[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = state.products.find((p) => p.id === btn.dataset.deleteId);
      if (!item) return;
      if (!confirm(`Delete "${item.name}" permanently from SAKI Collections?`)) return;
      const prevProducts = state.products;
      state.products = state.products.filter((p) => p.id !== item.id);
      updateStats();
      try {
        await persistCatalog();
      } catch (err) {
        state.products = prevProducts;
        updateStats();
        alert(err.message || 'Could not delete product. Please try again.');
      }
      renderProductsTable();
    });
  });
}

function populateEditorCategories(collection, selectedCat = '') {
  const catSelect = document.getElementById('edit-prod-category');
  const list = getCollectionConfig(collection).categories;
  catSelect.innerHTML = list.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (selectedCat && list.includes(selectedCat)) {
    catSelect.value = selectedCat;
  }
}

function renderEditorPhotosGrid() {
  const grid = document.getElementById('edit-photos-grid');
  const counter = document.getElementById('editor-photo-counter');
  if (!grid) return;

  if (counter) {
    counter.textContent = `${state.editorImages.length} / ${MAX_PRODUCT_IMAGES} photos`;
  }

  if (!state.editorImages.length) {
    grid.innerHTML = `<div style="grid-column:1 / -1;font-size:0.8rem;color:var(--muted);padding:10px 0;">No photos selected yet. Upload 4–6 product angle photos above.</div>`;
    return;
  }

  grid.innerHTML = state.editorImages
    .map(
      (src, idx) => `
    <div class="multi-img-card ${idx === 0 ? 'is-cover' : ''}">
      <span class="multi-img-badge">${idx === 0 ? 'Cover #1' : `#${idx + 1}`}</span>
      <img src="${escapeHtml(src)}" alt="Product photo ${idx + 1}" class="multi-img-thumb" />
      <div class="multi-img-actions">
        ${idx > 0 ? `<button type="button" class="mini-btn" data-make-cover="${idx}" title="Set as Cover Image">Cover</button>` : ''}
        <button type="button" class="mini-btn" data-replace-img="${idx}" title="Replace this image">Replace</button>
        <button type="button" class="mini-btn danger" data-remove-img="${idx}" title="Delete this image">Delete</button>
      </div>
    </div>`
    )
    .join('');

  grid.querySelectorAll('[data-make-cover]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.makeCover);
      const [chosen] = state.editorImages.splice(idx, 1);
      if (chosen) {
        state.editorImages.unshift(chosen);
        renderEditorPhotosGrid();
      }
    });
  });

  grid.querySelectorAll('[data-replace-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.replaceTargetIndex = Number(btn.dataset.replaceImg);
      const replaceInput = document.getElementById('replace-single-photo-input');
      if (replaceInput) {
        replaceInput.value = '';
        replaceInput.click();
      }
    });
  });

  grid.querySelectorAll('[data-remove-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeImg);
      state.editorImages.splice(idx, 1);
      renderEditorPhotosGrid();
    });
  });
}

function getDefaultCategoryImage(collection, category) {
  if (collection === 'Jewellery' && category === 'Rings') return 'assets/images/rings.svg';
  return getCollectionConfig(collection).defaultImage;
}

function openProductModal(product = null) {
  const modal = document.getElementById('product-editor-modal');
  const title = document.getElementById('editor-modal-title');
  const idInput = document.getElementById('edit-prod-id');
  const nameInput = document.getElementById('edit-prod-name');
  const codeInput = document.getElementById('edit-prod-code');
  const colSelect = document.getElementById('edit-prod-collection');
  const priceInput = document.getElementById('edit-prod-price');
  const descInput = document.getElementById('edit-prod-desc');
  const newCb = document.getElementById('edit-prod-new');
  const bestCb = document.getElementById('edit-prod-best');
  const oosCb = document.getElementById('edit-prod-oos');
  const photoUrlInput = document.getElementById('edit-photo-url');
  const fileInput = document.getElementById('edit-photo-file');

  fileInput.value = '';
  photoUrlInput.value = '';
  state.replaceTargetIndex = -1;

  if (product) {
    title.textContent = 'Edit Product';
    idInput.value = product.id;
    nameInput.value = product.name;
    codeInput.value = getProductCode(product);
    colSelect.value = product.collection;
    populateEditorCategories(product.collection, product.category);
    priceInput.value = product.price;
    descInput.value = product.description;
    newCb.checked = Boolean(product.isNewArrival);
    bestCb.checked = Boolean(product.isBestSeller);
    oosCb.checked = Boolean(product.outOfStock);
    state.editorImages = [...getProductImages(product)];
  } else {
    title.textContent = 'Add New Product';
    idInput.value = '';
    nameInput.value = '';
    codeInput.value = '';
    colSelect.value = COLLECTIONS_CONFIG[state.activeTab] ? state.activeTab : 'Jewellery';
    const initialCat = state.categoryFilter !== 'All' ? state.categoryFilter : '';
    populateEditorCategories(colSelect.value, initialCat);
    priceInput.value = '';
    descInput.value = '';
    newCb.checked = true;
    bestCb.checked = false;
    oosCb.checked = false;
    state.editorImages = [];
  }

  renderEditorPhotosGrid();
  modal.classList.add('open');
}

function closeProductModal() {
  document.getElementById('product-editor-modal').classList.remove('open');
}

function loadSettingsIntoForm() {
  const s = state.settings;
  document.getElementById('set-phone').value = s.phoneDisplay || '';
  document.getElementById('set-wa-num').value = s.whatsappNumber || '';
  document.getElementById('set-email').value = s.email || '';
  document.getElementById('set-location').value = s.location || '';
  document.getElementById('set-ig-jewels').value = s.instagramJewels || '';
  document.getElementById('set-ig-sarees').value = s.instagramSarees || '';
  document.getElementById('set-ig-rakhi').value = s.instagramRakhi || '';
  document.getElementById('set-ig-celebrations').value = s.instagramCelebrations || '';
  document.getElementById('set-ig-kids-toys').value = s.instagramKidsToys || '';
  document.getElementById('set-youtube').value = s.youtubeUrl || '';
  document.getElementById('set-facebook').value = s.facebookUrl || '';
  document.getElementById('set-wa-channel').value = s.whatsappChannelUrl || '';
  document.getElementById('set-wa-channel-jewels').value = s.whatsappChannelJewels || '';
  document.getElementById('set-wa-channel-sarees').value = s.whatsappChannelSarees || '';
  document.getElementById('set-wa-channel-rakhi').value = s.whatsappChannelRakhi || '';
  document.getElementById('set-wa-channel-celebrations').value = s.whatsappChannelCelebrations || '';
  document.getElementById('set-wa-channel-kids-toys').value = s.whatsappChannelKidsToys || '';
}

function enterDashboard() {
  loginSection.style.display = 'none';
  dashboardSection.style.display = 'block';
  logoutBtn.style.display = 'inline-flex';
  updateStorageUI();
  updateStats();
  populateCategoryFilter();
  renderProductsTable();
  loadSettingsIntoForm();
}

async function initAdmin() {
  const catalog = await loadCatalog();
  state.products = catalog.products;
  state.settings = catalog.settings;
  state.r2Connected = Boolean(catalog.status.r2Connected);
  state.kvConnected = Boolean(catalog.status.kvConnected);
  state.cloudConnected = Boolean(catalog.status.cloudConnected || state.r2Connected || state.kvConnected);
  state.storageMode = catalog.status.mode || 'static';
  updateStorageUI();

  if (state.token) {
    enterDashboard();
  }

  // Login Handler
  document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('admin-password-input').value;
    const errEl = document.getElementById('login-error-msg');
    errEl.style.display = 'none';

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.token) {
          state.token = data.token;
          state.r2Connected = Boolean(data.r2Connected);
          state.kvConnected = Boolean(data.kvConnected);
          state.cloudConnected = Boolean(data.cloudConnected || state.r2Connected || state.kvConnected);
          state.storageMode = data.storageMode || (state.r2Connected ? 'r2' : state.kvConnected ? 'kv' : 'static');
          state.defaultPasswordActive = Boolean(data.defaultPasswordActive);
          sessionStorage.setItem(TOKEN_KEY, data.token);
          enterDashboard();
          return;
        }
      }

      if (res.status === 401) {
        errEl.textContent = 'Incorrect password. Please try again.';
        errEl.style.display = 'block';
        return;
      }
    } catch {
      // /api/auth unavailable locally -> check local preview passcode
    }

    if (password === LOCAL_FALLBACK_PASS) {
      state.token = 'local-preview-token';
      sessionStorage.setItem(TOKEN_KEY, state.token);
      enterDashboard();
    } else {
      errEl.textContent = 'Incorrect password (local default is SAKI@2026).';
      errEl.style.display = 'block';
    }
  });

  logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem(TOKEN_KEY);
    state.token = '';
    window.location.reload();
  });

  // Tabs
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeTab = tab.dataset.tab;

      const isSettings = state.activeTab === 'settings';
      document.getElementById('products-manager-pane').style.display = isSettings ? 'none' : 'block';
      document.getElementById('settings-manager-pane').style.display = isSettings ? 'block' : 'none';

      if (!isSettings) {
        populateCategoryFilter();
        renderProductsTable();
      }
    });
  });

  document.getElementById('admin-search-input').addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim();
    renderProductsTable();
  });

  document.getElementById('admin-category-filter').addEventListener('change', (e) => {
    state.categoryFilter = e.target.value;
    renderProductsTable();
  });

  // Add / Edit Modal Wiring
  document.getElementById('add-product-open-btn').addEventListener('click', () => openProductModal(null));
  document.getElementById('editor-modal-close').addEventListener('click', closeProductModal);
  document.getElementById('editor-cancel-btn').addEventListener('click', closeProductModal);

  document.getElementById('edit-prod-collection').addEventListener('change', (e) => {
    populateEditorCategories(e.target.value);
  });

  const handleSelectedFiles = async (fileList, replaceIdx = -1) => {
    const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
    if (!files.length) return;

    const saveBtn = document.getElementById('editor-save-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Processing Photos...';

    try {
      if (replaceIdx >= 0 && replaceIdx < state.editorImages.length) {
        const compressed = await compressImageFile(files[0]);
        const finalUrl = await uploadImageDataUrl(compressed);
        state.editorImages[replaceIdx] = finalUrl;
        showToast('Photo replaced!');
      } else {
        const availableSlots = MAX_PRODUCT_IMAGES - state.editorImages.length;
        if (availableSlots <= 0) {
          alert(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product. Delete an existing photo first.`);
          return;
        }
        const toProcess = files.slice(0, availableSlots);
        for (const file of toProcess) {
          const compressed = await compressImageFile(file);
          const finalUrl = await uploadImageDataUrl(compressed);
          state.editorImages.push(finalUrl);
        }
        if (files.length > availableSlots) {
          showToast(`Added ${toProcess.length} photos (max ${MAX_PRODUCT_IMAGES} per product)`);
        } else {
          showToast(`${toProcess.length} ${toProcess.length === 1 ? 'photo' : 'photos'} ready!`);
        }
      }
      renderEditorPhotosGrid();
    } catch (err) {
      alert(err.message || 'Could not process image');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Product';
      state.replaceTargetIndex = -1;
    }
  };

  document.getElementById('edit-photo-file').addEventListener('change', (e) => {
    if (e.target.files?.length) {
      handleSelectedFiles(e.target.files);
      e.target.value = '';
    }
  });

  document.getElementById('replace-single-photo-input')?.addEventListener('change', (e) => {
    if (e.target.files?.length && state.replaceTargetIndex >= 0) {
      handleSelectedFiles(e.target.files, state.replaceTargetIndex);
      e.target.value = '';
    }
  });

  const dropzone = document.getElementById('photo-dropzone');
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files?.length) handleSelectedFiles(e.dataTransfer.files);
  });

  document.getElementById('add-photo-url-btn')?.addEventListener('click', () => {
    const urlInput = document.getElementById('edit-photo-url');
    const val = (urlInput?.value || '').trim();
    if (!val) return;
    if (state.editorImages.length >= MAX_PRODUCT_IMAGES) {
      alert(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product.`);
      return;
    }
    state.editorImages.push(val);
    urlInput.value = '';
    renderEditorPhotosGrid();
  });

  document.getElementById('product-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const existingId = document.getElementById('edit-prod-id').value;
    const collection = document.getElementById('edit-prod-collection').value;
    const category = document.getElementById('edit-prod-category').value;
    const pendingUrl = (document.getElementById('edit-photo-url').value || '').trim();
    if (pendingUrl && state.editorImages.length < MAX_PRODUCT_IMAGES && !state.editorImages.includes(pendingUrl)) {
      state.editorImages.push(pendingUrl);
    }

    const saveBtn = document.getElementById('editor-save-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Publishing...';

    try {
      let processedImages = state.editorImages.length
        ? state.editorImages.slice(0, MAX_PRODUCT_IMAGES)
        : [getDefaultCategoryImage(collection, category)];

      // Ensure any embedded base64 photos on this product upload to R2/cloud before saving
      if (state.cloudConnected && state.token && state.token !== 'local-preview-token') {
        const uploaded = [];
        for (const imgSrc of processedImages) {
          if (typeof imgSrc === 'string' && imgSrc.startsWith('data:image/')) {
            uploaded.push(await uploadImageDataUrl(imgSrc));
          } else {
            uploaded.push(imgSrc);
          }
        }
        processedImages = uploaded;
        state.editorImages = uploaded;
      }

      const finalImages = processedImages;
      const productId = existingId || `${getCollectionConfig(collection).idPrefix}-${Date.now().toString(36)}`;
      const enteredCode = (document.getElementById('edit-prod-code').value || '').trim();
      const existingProduct = existingId ? state.products.find((p) => p.id === existingId) : null;

      const payload = {
        ...(existingProduct || {}),
        id: productId,
        code: enteredCode || (existingProduct && existingProduct.code) || productId,
        name: document.getElementById('edit-prod-name').value.trim(),
        collection,
        category,
        price: Math.round(Number(document.getElementById('edit-prod-price').value)),
        description: document.getElementById('edit-prod-desc').value.trim(),
        image: finalImages[0],
        images: finalImages,
        isNewArrival: document.getElementById('edit-prod-new').checked,
        isBestSeller: document.getElementById('edit-prod-best').checked,
        outOfStock: document.getElementById('edit-prod-oos').checked,
        createdAt: (existingProduct && existingProduct.createdAt) || new Date().toISOString()
      };

      if (existingId) {
        const idx = state.products.findIndex((p) => p.id === existingId);
        if (idx >= 0) state.products[idx] = payload;
      } else {
        state.products.unshift(payload);
      }

      const ok = await persistCatalog();
      if (ok) {
        closeProductModal();
        updateStats();
        renderProductsTable();
      }
    } catch (err) {
      alert(err.message || 'Could not publish product. Please try again.');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Product';
    }
  });

  // Settings Save
  document.getElementById('admin-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const igJewelsUrl = document.getElementById('set-ig-jewels').value.trim();
    const igSareesUrl = document.getElementById('set-ig-sarees').value.trim();
    const igRakhiUrl = document.getElementById('set-ig-rakhi').value.trim();
    const igCelebrationsUrl = document.getElementById('set-ig-celebrations').value.trim();
    const igKidsToysUrl = document.getElementById('set-ig-kids-toys').value.trim();
    state.settings = {
      ...state.settings,
      phoneDisplay: document.getElementById('set-phone').value.trim(),
      whatsappNumber: document.getElementById('set-wa-num').value.replace(/\D/g, ''),
      email: document.getElementById('set-email').value.trim(),
      location: document.getElementById('set-location').value.trim(),
      instagramJewels: igJewelsUrl,
      instagramJewelsHandle: extractInstagramHandle(igJewelsUrl),
      instagramSarees: igSareesUrl,
      instagramSareesHandle: extractInstagramHandle(igSareesUrl),
      instagramRakhi: igRakhiUrl,
      instagramRakhiHandle: extractInstagramHandle(igRakhiUrl),
      instagramCelebrations: igCelebrationsUrl,
      instagramCelebrationsHandle: extractInstagramHandle(igCelebrationsUrl),
      instagramKidsToys: igKidsToysUrl,
      instagramKidsToysHandle: extractInstagramHandle(igKidsToysUrl),
      youtubeUrl: document.getElementById('set-youtube').value.trim(),
      facebookUrl: document.getElementById('set-facebook').value.trim(),
      whatsappChannelUrl: document.getElementById('set-wa-channel').value.trim(),
      whatsappChannelJewels: document.getElementById('set-wa-channel-jewels').value.trim(),
      whatsappChannelSarees: document.getElementById('set-wa-channel-sarees').value.trim(),
      whatsappChannelRakhi: document.getElementById('set-wa-channel-rakhi').value.trim(),
      whatsappChannelCelebrations: document.getElementById('set-wa-channel-celebrations').value.trim(),
      whatsappChannelKidsToys: document.getElementById('set-wa-channel-kids-toys').value.trim()
    };
    try {
      await persistCatalog();
    } catch (err) {
      alert(err.message || 'Could not save settings. Please try again.');
    }
  });

  // Export & Import JSON Backup
  document.getElementById('export-json-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ settings: state.settings, products: state.products }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalog.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded catalog.json backup');
  });

  document.getElementById('import-json-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.products)) throw new Error('Invalid catalog.json format');
      state.products = parsed.products;
      if (parsed.settings) state.settings = { ...state.settings, ...parsed.settings };
      await persistCatalog();
      updateStats();
      renderProductsTable();
      loadSettingsIntoForm();
    } catch (err) {
      alert(err.message || 'Could not import JSON');
    }
    e.target.value = '';
  });
}

initAdmin();
