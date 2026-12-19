import {
  loadCatalog,
  formatINR,
  getCollectionConfig,
  getCollectionInstagram,
  getProductImages,
  getProductCode,
  getPublicImageUrl,
  getProductPageUrl,
  buildWhatsAppBookingUrl
} from './store.js';
import {
  renderHeader,
  renderFooter,
  renderProductGrid,
  renderProductGalleryMarkup,
  initProductGallery,
  INSTAGRAM_ICON,
  escapeHtml
} from './ui.js';

function updateMetaTags(product) {
  const title = `${product.name} | SAKI Collections`;
  const ogTitle = `${product.name} — ₹${formatINR(product.price)} | SAKI Collections`;
  const ogImage = getPublicImageUrl(product);
  const ogUrl = getProductPageUrl(product);

  document.title = title;

  const setMeta = (selector, content) => {
    const el = document.querySelector(selector);
    if (el && content) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', product.description);
  setMeta('meta[property="og:title"]', ogTitle);
  setMeta('meta[property="og:description"]', product.description);
  setMeta('meta[property="og:image"]', ogImage);
  setMeta('meta[property="og:url"]', ogUrl);
}

async function initProductPage() {
  const catalog = await loadCatalog();
  const params = new URLSearchParams(window.location.search);
  const productId = (params.get('id') || '').trim();

  const product =
    catalog.products.find((p) => p.id === productId || getProductCode(p) === productId) ||
    null;

  const collectionConfig = product ? getCollectionConfig(product.collection) : null;
  const activeNav = collectionConfig ? collectionConfig.mode : 'home';
  renderHeader(activeNav, catalog);
  renderFooter(catalog);

  const root = document.getElementById('product-detail-root');
  const breadcrumb = document.getElementById('product-breadcrumb');
  const relatedSection = document.getElementById('related-products-section');
  const relatedGrid = document.getElementById('related-products-grid');

  if (!product) {
    if (breadcrumb) {
      breadcrumb.innerHTML = `<a href="index.html">Home</a> <span>/</span> <span>Product Not Found</span>`;
    }
    if (root) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Product Not Found</h3>
          <p>This piece may have been sold out or removed from our catalogue.</p>
          <a href="jewellery.html" class="btn btn-primary">Browse Jewellery</a>
          <a href="sarees.html" class="btn btn-outline-maroon" style="margin-left:8px;">Browse Sarees</a>
        </div>
      `;
    }
    return;
  }

  updateMetaTags(product);

  const collectionPage = collectionConfig.page;
  const categoryHref = `${collectionPage}?category=${encodeURIComponent(product.category)}`;

  if (breadcrumb) {
    breadcrumb.innerHTML = `
      <a href="index.html">Home</a>
      <span>/</span>
      <a href="${collectionPage}">${escapeHtml(product.collection)}</a>
      <span>/</span>
      <a href="${categoryHref}">${escapeHtml(product.category)}</a>
      <span>/</span>
      <span style="color:var(--maroon-900);font-weight:600;">${escapeHtml(product.name)}</span>
    `;
  }

  const images = getProductImages(product);
  const code = getProductCode(product);
  const isOos = Boolean(product.outOfStock);
  const waLink = buildWhatsAppBookingUrl(product, catalog.settings.whatsappNumber);
  const productUrl = getProductPageUrl(product);
  const collectionIg = getCollectionInstagram(product.collection, catalog.settings);

  root.innerHTML = `
    <div class="product-detail-grid">
      <div>
        ${renderProductGalleryMarkup(images, product.name)}
      </div>

      <div class="product-detail-info">
        <div class="product-meta-row">
          <a href="${categoryHref}" class="badge badge-best">${escapeHtml(product.collection)} • ${escapeHtml(product.category)}</a>
          ${product.isNewArrival ? '<span class="badge badge-new">New Arrival</span>' : ''}
          ${isOos ? '<span class="badge badge-oos">Out of Stock</span>' : '<span class="badge" style="background:#e9f7ef;color:#166534;">In Stock</span>'}
        </div>

        <h1 class="product-detail-title">${escapeHtml(product.name)}</h1>

        <div class="product-meta-row">
          <span class="product-code-pill">Product Code: <strong>${escapeHtml(code)}</strong></span>
          <span class="product-code-pill">${images.length} ${images.length === 1 ? 'Photo' : 'Photos'}</span>
        </div>

        <div class="product-detail-price">₹${formatINR(product.price)}</div>

        <p style="font-size:0.96rem;color:var(--ink-soft);line-height:1.7;">${escapeHtml(product.description)}</p>

        <div class="quickview-payment-box">
          <strong>Prepaid Orders Only (No Cash on Delivery)</strong><br/>
          Click <em>Book on WhatsApp</em> below to send this product's name, code, price &amp; link directly to <strong>${escapeHtml(catalog.settings.phoneDisplay)}</strong>. Our team confirms availability and shares PhonePe / Google Pay / UPI payment details.
        </div>

        <div class="product-detail-actions">
          ${
            isOos
              ? `<button type="button" class="btn btn-disabled" disabled style="flex:1;padding:14px 20px;">Currently Out of Stock</button>`
              : `<a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="flex:1;padding:14px 20px;">
                  Book on WhatsApp — ₹${formatINR(product.price)}
                </a>`
          }
          <button type="button" id="copy-product-link-btn" class="btn btn-outline-maroon">Copy Link</button>
        </div>
        ${
          collectionIg.url
            ? `<a href="${escapeHtml(collectionIg.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-maroon" style="width:100%;font-size:0.86rem;">
                ${INSTAGRAM_ICON} Follow ${escapeHtml(product.collection)} on Instagram (@${escapeHtml(collectionIg.handle)})
              </a>`
            : ''
        }
      </div>
    </div>
  `;

  initProductGallery(root, images, product.name);

  document.getElementById('copy-product-link-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(productUrl);
      btn.textContent = 'Link Copied!';
      setTimeout(() => {
        btn.textContent = 'Copy Link';
      }, 2000);
    } catch {
      window.prompt('Copy this product link:', productUrl);
    }
  });

  // Related products in same category or collection
  const related = catalog.products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.collection === product.collection))
    .slice(0, 4);

  if (related.length && relatedSection && relatedGrid) {
    relatedSection.style.display = 'block';
    renderProductGrid(relatedGrid, related, catalog.settings);
  }
}

initProductPage();
