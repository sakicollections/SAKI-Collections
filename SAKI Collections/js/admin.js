import {
  JEWELLERY_CATEGORIES,
  SAREE_CATEGORIES,
  loadCatalog,
  writeLocalCatalogOverride,
  formatINR
} from './store.js';
import { escapeHtml } from './ui.js';

const TOKEN_KEY = 'saki_admin_token_v1';
const LOCAL_FALLBACK_PASS = 'SAKI@2026';

let state = {
  products: [],
  settings: {},
  kvConnected: false,
  apiAvailable: false,
  token: sessionStorage.getItem(TOKEN_KEY) || '',
  activeTab: 'all',
  categoryFilter: 'All',
  searchQuery: '',
  defaultPasswordActive: false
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

function updateStorageUI() {
  if (state.kvConnected) {
    storageBadge.textContent = 'Cloud Sync Active (Cloudflare KV)';
    storageBadge.classList.add('cloud');
    modeBanner.style.display = state.defaultPasswordActive ? 'flex' : 'none';
    if (state.defaultPasswordActive) {
      modeBanner.innerHTML = `<span><strong>Security Tip:</strong> You are currently using the default passcode. Set <code>ADMIN_PASSWORD</code> in Cloudflare Pages → Settings → Environment Variables.</span>`;
    }
  } else {
    storageBadge.textContent = 'Local Preview Mode';
    storageBadge.classList.remove('cloud');
    modeBanner.style.display = 'flex';
    modeBanner.innerHTML = `
      <span><strong>Local / Static Mode:</strong> Changes save in this browser's persistent IndexedDB so you can test everything immediately. On Cloudflare Pages, bind a free KV namespace named <code>SAKI_KV</code> so edits save globally for all shoppers — or click <strong>Export Backup JSON</strong> to update <code>data/catalog.json</code>.</span>
    `;
  }
}

async function persistCatalog() {
  // Always update local override for immediate consistency in preview
  await writeLocalCatalogOverride({
    products: state.products,
    settings: state.settings
  });

  if (state.kvConnected && state.token && state.token !== 'local-preview-token') {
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
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (res.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        alert('Session expired. Please sign in again.');
        window.location.reload();
        return false;
      }
      throw new Error(data.error || 'Failed to save to Cloudflare KV');
    }
    showToast('Saved live to Cloudflare KV!');
    return true;
  }

  showToast('Saved persistently in local storage (Export JSON for Git backup)');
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
  if (state.kvConnected && state.token && state.token !== 'local-preview-token') {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.token}`
      },
      body: JSON.stringify({ dataUrl })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Image upload failed');
    }
    return data.url;
  }
  return dataUrl;
}

function updateStats() {
  document.getElementById('stat-total').textContent = state.products.length;
  document.getElementById('stat-jewellery').textContent = state.products.filter((p) => p.collection === 'Jewellery').length;
  document.getElementById('stat-sarees').textContent = state.products.filter((p) => p.collection === 'Sarees').length;
  document.getElementById('stat-new').textContent = state.products.filter((p) => p.isNewArrival).length;
  document.getElementById('stat-oos').textContent = state.products.filter((p) => p.outOfStock).length;
}

function populateCategoryFilter() {
  const select = document.getElementById('admin-category-filter');
  let cats = [];
  if (state.activeTab === 'Jewellery') cats = JEWELLERY_CATEGORIES;
  else if (state.activeTab === 'Sarees') cats = SAREE_CATEGORIES;
  else cats = [...JEWELLERY_CATEGORIES, ...SAREE_CATEGORIES];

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

  if (state.activeTab === 'Jewellery' || state.activeTab === 'Sarees') {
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
      (p) => `
    <tr data-row-id="${escapeHtml(p.id)}">
      <td>
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="admin-thumb" />
      </td>
      <td>
        <div style="font-weight:700;color:var(--maroon-900);margin-bottom:3px;">${escapeHtml(p.name)}</div>
        <div style="font-size:0.78rem;color:var(--gold-700);font-weight:700;">${escapeHtml(p.collection)} • ${escapeHtml(p.category)}</div>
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
          <button type="button" class="mini-btn" data-edit-id="${escapeHtml(p.id)}">Edit / Photo</button>
          <button type="button" class="mini-btn danger" data-delete-id="${escapeHtml(p.id)}">Delete</button>
        </div>
      </td>
    </tr>`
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
      item.price = Math.round(nextPrice);
      await persistCatalog();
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
      item[field] = cb.checked;
      updateStats();
      await persistCatalog();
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
      state.products = state.products.filter((p) => p.id !== item.id);
      updateStats();
      await persistCatalog();
      renderProductsTable();
    });
  });
}

function populateEditorCategories(collection, selectedCat = '') {
  const catSelect = document.getElementById('edit-prod-category');
  const list = collection === 'Sarees' ? SAREE_CATEGORIES : JEWELLERY_CATEGORIES;
  catSelect.innerHTML = list.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (selectedCat && list.includes(selectedCat)) {
    catSelect.value = selectedCat;
  }
}

function openProductModal(product = null) {
  const modal = document.getElementById('product-editor-modal');
  const title = document.getElementById('editor-modal-title');
  const idInput = document.getElementById('edit-prod-id');
  const nameInput = document.getElementById('edit-prod-name');
  const colSelect = document.getElementById('edit-prod-collection');
  const priceInput = document.getElementById('edit-prod-price');
  const descInput = document.getElementById('edit-prod-desc');
  const newCb = document.getElementById('edit-prod-new');
  const bestCb = document.getElementById('edit-prod-best');
  const oosCb = document.getElementById('edit-prod-oos');
  const photoPreview = document.getElementById('edit-photo-preview');
  const photoUrlInput = document.getElementById('edit-photo-url');
  const fileInput = document.getElementById('edit-photo-file');

  fileInput.value = '';

  if (product) {
    title.textContent = 'Edit Product';
    idInput.value = product.id;
    nameInput.value = product.name;
    colSelect.value = product.collection;
    populateEditorCategories(product.collection, product.category);
    priceInput.value = product.price;
    descInput.value = product.description;
    newCb.checked = Boolean(product.isNewArrival);
    bestCb.checked = Boolean(product.isBestSeller);
    oosCb.checked = Boolean(product.outOfStock);
    photoPreview.src = product.image;
    photoUrlInput.value = product.image;
  } else {
    title.textContent = 'Add New Product';
    idInput.value = '';
    nameInput.value = '';
    colSelect.value = state.activeTab === 'Sarees' ? 'Sarees' : 'Jewellery';
    populateEditorCategories(colSelect.value);
    priceInput.value = '';
    descInput.value = '';
    newCb.checked = true;
    bestCb.checked = false;
    oosCb.checked = false;
    const defaultImg = colSelect.value === 'Sarees' ? 'assets/images/saree-silk.svg' : 'assets/images/jhumkas.svg';
    photoPreview.src = defaultImg;
    photoUrlInput.value = defaultImg;
  }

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
  document.getElementById('set-youtube').value = s.youtubeUrl || '';
  document.getElementById('set-facebook').value = s.facebookUrl || '';
  document.getElementById('set-wa-channel').value = s.whatsappChannelUrl || '';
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
  state.kvConnected = catalog.status.kvConnected;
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
          state.kvConnected = Boolean(data.kvConnected);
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

  const handleSelectedFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const saveBtn = document.getElementById('editor-save-btn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Processing Photo...';
      const compressedDataUrl = await compressImageFile(file);
      const finalUrl = await uploadImageDataUrl(compressedDataUrl);
      document.getElementById('edit-photo-preview').src = finalUrl;
      document.getElementById('edit-photo-url').value = finalUrl;
      showToast('Photo ready!');
    } catch (err) {
      alert(err.message || 'Could not process image');
    } finally {
      const saveBtn = document.getElementById('editor-save-btn');
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Product';
    }
  };

  document.getElementById('edit-photo-file').addEventListener('change', (e) => {
    if (e.target.files[0]) handleSelectedFile(e.target.files[0]);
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
    if (e.dataTransfer.files[0]) handleSelectedFile(e.dataTransfer.files[0]);
  });

  document.getElementById('edit-photo-url').addEventListener('input', (e) => {
    if (e.target.value.trim()) {
      document.getElementById('edit-photo-preview').src = e.target.value.trim();
    }
  });

  document.getElementById('product-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const existingId = document.getElementById('edit-prod-id').value;
    const collection = document.getElementById('edit-prod-collection').value;
    const payload = {
      id: existingId || `${collection === 'Sarees' ? 'sar' : 'jwl'}-${Date.now().toString(36)}`,
      name: document.getElementById('edit-prod-name').value.trim(),
      collection,
      category: document.getElementById('edit-prod-category').value,
      price: Math.round(Number(document.getElementById('edit-prod-price').value)),
      description: document.getElementById('edit-prod-desc').value.trim(),
      image: document.getElementById('edit-photo-url').value.trim() || 'assets/images/jhumkas.svg',
      isNewArrival: document.getElementById('edit-prod-new').checked,
      isBestSeller: document.getElementById('edit-prod-best').checked,
      outOfStock: document.getElementById('edit-prod-oos').checked,
      createdAt: existingId
        ? (state.products.find((p) => p.id === existingId)?.createdAt || new Date().toISOString())
        : new Date().toISOString()
    };

    if (existingId) {
      const idx = state.products.findIndex((p) => p.id === existingId);
      if (idx >= 0) state.products[idx] = payload;
    } else {
      state.products.unshift(payload);
    }

    await persistCatalog();
    closeProductModal();
    updateStats();
    renderProductsTable();
  });

  // Settings Save
  document.getElementById('admin-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    state.settings = {
      ...state.settings,
      phoneDisplay: document.getElementById('set-phone').value.trim(),
      whatsappNumber: document.getElementById('set-wa-num').value.replace(/\D/g, ''),
      email: document.getElementById('set-email').value.trim(),
      location: document.getElementById('set-location').value.trim(),
      instagramJewels: document.getElementById('set-ig-jewels').value.trim(),
      instagramSarees: document.getElementById('set-ig-sarees').value.trim(),
      youtubeUrl: document.getElementById('set-youtube').value.trim(),
      facebookUrl: document.getElementById('set-facebook').value.trim(),
      whatsappChannelUrl: document.getElementById('set-wa-channel').value.trim()
    };
    await persistCatalog();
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
