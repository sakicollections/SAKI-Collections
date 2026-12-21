/* ==========================================================================
   SAKI Collections — Shared Header, Footer, Search, Product Cards & Modal
   ========================================================================== */

import {
  JEWELLERY_CATEGORIES,
  SAREE_CATEGORIES,
  RAKHI_CATEGORIES,
  CELEBRATIONS_CATEGORIES,
  KIDS_TOYS_CATEGORIES,
  formatINR,
  getAllInstagramLinks,
  getProductImages,
  getPrimaryProductImage,
  getProductCode,
  buildWhatsAppBookingUrl,
  buildWhatsAppChatUrl
} from './store.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const INSTAGRAM_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>`;

export const WHATSAPP_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 5L2 22l5.15-1.35a9.95 9.95 0 0 0 4.88 1.27h.01c5.51 0 9.98-4.47 9.98-9.98A9.98 9.98 0 0 0 12.03 2Zm5.8 14.15c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.59.83 2.03.9 2.18.08.15.13.32.03.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.37 1.46.3.14.47.12.64-.07.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.13.07.72-.17 1.4Z"/></svg>`;

export const SHARE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;

export function renderHeader(activePage, catalog) {
  const settings = catalog.settings;
  const waHref = buildWhatsAppChatUrl(
    'Hello Saki Collections! I would like to enquire about your Jewellery, Sarees, Rakhi, Celebrations, and Kids & Toys.',
    settings.whatsappNumber
  );

  const jewelleryLinks = JEWELLERY_CATEGORIES.map(
    (cat) => `<a href="jewellery.html?category=${encodeURIComponent(cat)}">${escapeHtml(cat)}</a>`
  ).join('');

  const sareeLinks = SAREE_CATEGORIES.map(
    (cat) => `<a href="sarees.html?category=${encodeURIComponent(cat)}">${escapeHtml(cat)}</a>`
  ).join('');

  const rakhiLinks = RAKHI_CATEGORIES.map(
    (cat) => `<a href="rakhi.html?category=${encodeURIComponent(cat)}">${escapeHtml(cat)}</a>`
  ).join('');

  const celebrationsLinks = CELEBRATIONS_CATEGORIES.map(
    (cat) => `<a href="celebrations.html?category=${encodeURIComponent(cat)}">${escapeHtml(cat)}</a>`
  ).join('');

  const kidsToysLinks = KIDS_TOYS_CATEGORIES.map(
    (cat) => `<a href="kids-toys.html?category=${encodeURIComponent(cat)}">${escapeHtml(cat)}</a>`
  ).join('');

  const headerHost = document.getElementById('site-header-mount');
  if (!headerHost) return;

  headerHost.innerHTML = `
    <div class="announcement-bar">
      <span><strong>Prepaid Orders Only (No COD)</strong> • Accept PhonePe, Google Pay &amp; UPI • Book via WhatsApp: <strong>${escapeHtml(settings.phoneDisplay)}</strong></span>
    </div>
    <header class="site-header">
      <div class="container header-inner">
        <a href="index.html" class="brand-logo" aria-label="SAKI Collections Home">
          <span class="brand-crest" aria-hidden="true">
            <img src="assets/images/saki-logo.jpg" alt="" class="brand-crest-img" />
          </span>
          <span class="brand-text">
            <span class="brand-name">SAKI Collections</span>
            <span class="brand-tagline">Your Style, Our Passion.</span>
          </span>
        </a>

        <nav class="main-nav" aria-label="Primary navigation">
          <div class="nav-item">
            <a href="index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Home</a>
          </div>
          <div class="nav-item">
            <a href="jewellery.html" class="nav-link ${activePage === 'jewellery' ? 'active' : ''}">
              Jewellery
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clip-rule="evenodd"/></svg>
            </a>
            <div class="nav-dropdown wide" role="menu">
              ${jewelleryLinks}
              <a href="jewellery.html" class="dropdown-all">View All 1-Gram Gold Jewellery →</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="sarees.html" class="nav-link ${activePage === 'sarees' ? 'active' : ''}">
              Sarees
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clip-rule="evenodd"/></svg>
            </a>
            <div class="nav-dropdown" role="menu">
              ${sareeLinks}
              <a href="sarees.html" class="dropdown-all">View All Sarees →</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="rakhi.html" class="nav-link ${activePage === 'rakhi' ? 'active' : ''}">
              Rakhi
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clip-rule="evenodd"/></svg>
            </a>
            <div class="nav-dropdown" role="menu">
              ${rakhiLinks}
              <a href="rakhi.html" class="dropdown-all">View All Rakhi →</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="celebrations.html" class="nav-link ${activePage === 'celebrations' ? 'active' : ''}">
              Celebrations
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clip-rule="evenodd"/></svg>
            </a>
            <div class="nav-dropdown" role="menu">
              ${celebrationsLinks}
              <a href="celebrations.html" class="dropdown-all">View All Celebrations →</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="kids-toys.html" class="nav-link ${activePage === 'kids-toys' ? 'active' : ''}">
              Kids &amp; Toys
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clip-rule="evenodd"/></svg>
            </a>
            <div class="nav-dropdown" role="menu">
              ${kidsToysLinks}
              <a href="kids-toys.html" class="dropdown-all">View All Kids &amp; Toys →</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="contact.html" class="nav-link ${activePage === 'contact' ? 'active' : ''}">Contact Us</a>
          </div>
        </nav>

        <div class="header-actions">
          <div class="search-box">
            <input type="search" id="global-search-input" class="search-input" placeholder="Search jewellery, sarees, rakhi..." aria-label="Search products" autocomplete="off" />
            <button type="button" id="global-search-btn" class="search-btn" aria-label="Submit search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            </button>
            <div id="search-results-dropdown" class="search-results-dropdown" role="listbox"></div>
          </div>

          <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="header-whatsapp-btn" title="Chat on WhatsApp (${escapeHtml(settings.phoneDisplay)})" aria-label="Contact SAKI Collections on WhatsApp">
            ${WHATSAPP_ICON}
          </a>

          <button type="button" id="mobile-menu-open" class="mobile-menu-toggle" aria-label="Open navigation menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
        </div>
      </div>
    </header>

    <div id="mobile-drawer-backdrop" class="mobile-drawer-backdrop"></div>
    <aside id="mobile-drawer" class="mobile-drawer" aria-label="Mobile menu">
      <div class="mobile-drawer-header">
        <span class="brand-name" style="font-size:1.25rem;">SAKI Collections</span>
        <button type="button" id="mobile-menu-close" aria-label="Close menu" style="padding:6px 10px;border:1px solid var(--border);border-radius:8px;">✕</button>
      </div>
      <div style="margin-bottom:16px;">
        <form id="mobile-search-form" style="display:flex;gap:8px;">
          <input type="search" id="mobile-search-input" class="form-control" placeholder="Search products..." aria-label="Search products mobile" />
          <button type="submit" class="btn btn-primary" style="padding:0 16px;border-radius:10px;">Go</button>
        </form>
      </div>
      <div class="mobile-nav-group">
        <a href="index.html" class="mobile-nav-link">Home</a>
        <a href="jewellery.html" class="mobile-nav-link">All Jewellery</a>
        <div class="mobile-sublinks">${jewelleryLinks}</div>
        <a href="sarees.html" class="mobile-nav-link">All Sarees</a>
        <div class="mobile-sublinks">${sareeLinks}</div>
        <a href="rakhi.html" class="mobile-nav-link">Rakhi</a>
        <div class="mobile-sublinks">${rakhiLinks}</div>
        <a href="celebrations.html" class="mobile-nav-link">Celebrations</a>
        <div class="mobile-sublinks">${celebrationsLinks}</div>
        <a href="kids-toys.html" class="mobile-nav-link">Kids &amp; Toys</a>
        <div class="mobile-sublinks">${kidsToysLinks}</div>
        <a href="contact.html" class="mobile-nav-link">Contact Us</a>
      </div>
      <div style="margin-top:auto;padding-top:16px;border-top:1px solid var(--border);">
        <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="width:100%;">
          ${WHATSAPP_ICON} Chat on WhatsApp
        </a>
      </div>
    </aside>
  `;

  setupHeaderInteractions(catalog);
}

function setupHeaderInteractions(catalog) {
  const input = document.getElementById('global-search-input');
  const btn = document.getElementById('global-search-btn');
  const dropdown = document.getElementById('search-results-dropdown');
  const openBtn = document.getElementById('mobile-menu-open');
  const closeBtn = document.getElementById('mobile-menu-close');
  const backdrop = document.getElementById('mobile-drawer-backdrop');
  const drawer = document.getElementById('mobile-drawer');
  const mobileForm = document.getElementById('mobile-search-form');
  const mobileInput = document.getElementById('mobile-search-input');

  const closeDrawer = () => {
    drawer?.classList.remove('open');
    backdrop?.classList.remove('open');
  };
  openBtn?.addEventListener('click', () => {
    drawer?.classList.add('open');
    backdrop?.classList.add('open');
  });
  closeBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  const navigateToSearch = (query) => {
    const q = query.trim();
    if (!q) return;
    window.location.href = `search.html?q=${encodeURIComponent(q)}`;
  };

  btn?.addEventListener('click', () => navigateToSearch(input?.value || ''));
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      navigateToSearch(input.value);
    }
  });
  mobileForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    navigateToSearch(mobileInput?.value || '');
  });

  if (input && dropdown) {
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) {
        dropdown.classList.remove('open');
        dropdown.innerHTML = '';
        return;
      }
      const matches = catalog.products
        .filter((p) =>
          `${p.name} ${p.category} ${p.collection} ${p.description}`.toLowerCase().includes(q)
        )
        .slice(0, 6);

      if (!matches.length) {
        dropdown.innerHTML = `<div style="padding:16px;font-size:0.85rem;color:var(--muted);text-align:center;">No products found for "${escapeHtml(input.value)}"</div>`;
        dropdown.classList.add('open');
        return;
      }

      dropdown.innerHTML =
        matches
          .map(
            (p) => `
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="search-result-item">
            <img src="${escapeHtml(getPrimaryProductImage(p))}" alt="${escapeHtml(p.name)}" loading="lazy" />
            <div class="search-result-meta">
              <div class="search-result-title">${escapeHtml(p.name)}</div>
              <div class="search-result-sub">${escapeHtml(p.collection)} • ${escapeHtml(p.category)}</div>
            </div>
            <div class="search-result-price">₹${formatINR(p.price)}</div>
          </a>`
          )
          .join('') +
        `<a href="search.html?q=${encodeURIComponent(input.value.trim())}" style="display:block;padding:10px 14px;text-align:center;font-size:0.82rem;font-weight:700;color:var(--maroon-800);background:var(--ivory);">View all results →</a>`;

      dropdown.classList.add('open');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box')) {
        dropdown.classList.remove('open');
      }
    });
  }
}

export function renderFooter(catalog) {
  const s = catalog.settings;
  const waHref = buildWhatsAppChatUrl(
    'Hello Saki Collections! I have a question regarding your products.',
    s.whatsappNumber
  );

  const footerHost = document.getElementById('site-footer-mount');
  if (!footerHost) return;

  footerHost.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="footer-brand-name">SAKI Collections</div>
            <div class="footer-tagline">Your Style, Our Passion.</div>
            <p class="footer-about">
              Curated 1-gram gold jewellery, traditional &amp; silk sarees, rakhi, celebration essentials, and kids &amp; toys from Rampally, Secunderabad. Prepaid orders via PhonePe, Google Pay &amp; UPI with dedicated WhatsApp booking assistance.
            </p>
            <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-gold" style="padding:9px 18px;font-size:0.82rem;">
              ${WHATSAPP_ICON} Book on WhatsApp
            </a>
          </div>

          <div>
            <h3 class="footer-heading">Jewellery</h3>
            <ul class="footer-links">
              <li><a href="jewellery.html">All Jewellery</a></li>
              <li><a href="jewellery.html?category=Jhumkas">Jhumkas</a></li>
              <li><a href="jewellery.html?category=Necklaces">Necklaces</a></li>
              <li><a href="jewellery.html?category=Rings">Rings</a></li>
              <li><a href="jewellery.html?category=Black%20Beads">Black Beads</a></li>
              <li><a href="jewellery.html?category=Bracelets">Bracelets</a></li>
              <li><a href="jewellery.html?category=Ear%20Chains">Ear Chains</a></li>
              <li><a href="jewellery.html?category=Chokers">Chokers</a></li>
              <li><a href="jewellery.html?category=Bangles">Bangles</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Sarees</h3>
            <ul class="footer-links">
              <li><a href="sarees.html">All Sarees</a></li>
              <li><a href="sarees.html?category=Daily%20Wear%20Sarees">Daily Wear Sarees</a></li>
              <li><a href="sarees.html?category=Traditional%20Sarees">Traditional Sarees</a></li>
              <li><a href="sarees.html?category=Silk%20Sarees">Silk Sarees</a></li>
              <li><a href="sarees.html?category=Fancy%20Sarees">Fancy Sarees</a></li>
              <li><a href="sarees.html?category=Designer%20Sarees">Designer Sarees</a></li>
              <li><a href="sarees.html?category=Festive%20Sarees">Festive Sarees</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Shop More</h3>
            <ul class="footer-links">
              <li><a href="rakhi.html">Rakhi</a></li>
              <li><a href="celebrations.html">Celebrations</a></li>
              <li><a href="kids-toys.html">Kids &amp; Toys</a></li>
              <li><a href="contact.html">Contact Us</a></li>
              <li><a href="policies.html#privacy">Privacy Policy</a></li>
              <li><a href="policies.html#terms">Terms &amp; Conditions</a></li>
              <li><a href="policies.html#shipping">Shipping Policy</a></li>
              <li><a href="policies.html#returns">Return Policy</a></li>
              <li><a href="admin.html">Admin Dashboard</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Connect With Us</h3>
            <ul class="footer-links">
              <li><a href="${waHref}" target="_blank" rel="noopener noreferrer">WhatsApp: ${escapeHtml(s.phoneDisplay)}</a></li>
              <li><a href="mailto:${escapeHtml(s.email)}">${escapeHtml(s.email)}</a></li>
              ${getAllInstagramLinks(s)
                .map(
                  (ig) =>
                    `<li><a href="${escapeHtml(ig.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ig.label)}: @${escapeHtml(ig.handle)}</a></li>`
                )
                .join('')}
              <li><a href="${escapeHtml(s.youtubeUrl)}" target="_blank" rel="noopener noreferrer">YouTube Channel</a></li>
              <li><a href="${escapeHtml(s.facebookUrl)}" target="_blank" rel="noopener noreferrer">Facebook Page</a></li>
              <li><a href="${escapeHtml(s.whatsappChannelUrl)}" target="_blank" rel="noopener noreferrer">WhatsApp Channel</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} SAKI Collections • Rampally, Secunderabad, Telangana 501301</span>
          <span>Prepaid Orders Only (PhonePe / Google Pay / UPI) • No Cash on Delivery</span>
        </div>
      </div>
    </footer>

    <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="floating-whatsapp" aria-label="WhatsApp Booking Support">
      ${WHATSAPP_ICON}
      <span>Book on WhatsApp</span>
    </a>

    <div id="quickview-modal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="qv-title">
      <div class="modal-dialog">
        <button type="button" id="qv-close" class="modal-close" aria-label="Close product preview">✕</button>
        <div id="qv-content"></div>
      </div>
    </div>
  `;

  document.getElementById('qv-close')?.addEventListener('click', closeQuickView);
  document.getElementById('quickview-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'quickview-modal') closeQuickView();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeQuickView();
  });
}

export function renderProductGalleryMarkup(images, productName) {
  const safeList = Array.isArray(images) && images.length ? images : ['assets/images/jhumkas.svg'];
  const hasMultiple = safeList.length > 1;

  return `
    <div class="product-gallery" data-gallery data-active-index="0">
      <div class="gallery-stage">
        <img class="gallery-main-img" data-gallery-main src="${escapeHtml(safeList[0])}" alt="${escapeHtml(productName)}" />
        ${
          hasMultiple
            ? `
          <button type="button" class="gallery-arrow prev" data-gallery-prev aria-label="Previous product image">‹</button>
          <button type="button" class="gallery-arrow next" data-gallery-next aria-label="Next product image">›</button>
          <span class="gallery-counter" data-gallery-counter>1 / ${safeList.length}</span>
        `
            : ''
        }
      </div>
      ${
        hasMultiple
          ? `
        <div class="gallery-thumbs" role="tablist" aria-label="Product angle thumbnails">
          ${safeList
            .map(
              (src, idx) => `
            <button type="button" class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-gallery-thumb="${idx}" aria-label="View image ${idx + 1} of ${safeList.length}">
              <img src="${escapeHtml(src)}" alt="${escapeHtml(productName)} angle ${idx + 1}" loading="lazy" />
            </button>`
            )
            .join('')}
        </div>
      `
          : ''
      }
    </div>
  `;
}

export function initProductGallery(rootEl, images, productName) {
  const gallery = rootEl?.querySelector('[data-gallery]');
  if (!gallery) return;

  const safeList = Array.isArray(images) && images.length ? images : ['assets/images/jhumkas.svg'];
  if (safeList.length <= 1) return;

  const mainImg = gallery.querySelector('[data-gallery-main]');
  const counterEl = gallery.querySelector('[data-gallery-counter]');
  const prevBtn = gallery.querySelector('[data-gallery-prev]');
  const nextBtn = gallery.querySelector('[data-gallery-next]');
  const thumbs = Array.from(gallery.querySelectorAll('[data-gallery-thumb]'));
  const stage = gallery.querySelector('.gallery-stage');

  let currentIndex = 0;

  const showIndex = (idx) => {
    currentIndex = (idx + safeList.length) % safeList.length;
    gallery.dataset.activeIndex = String(currentIndex);
    if (mainImg) {
      mainImg.src = safeList[currentIndex];
      mainImg.alt = `${productName} — view ${currentIndex + 1}`;
    }
    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${safeList.length}`;
    }
    thumbs.forEach((t, i) => t.classList.toggle('active', i === currentIndex));
  };

  prevBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    showIndex(currentIndex - 1);
  });
  nextBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    showIndex(currentIndex + 1);
  });
  thumbs.forEach((btn) => {
    btn.addEventListener('click', () => {
      showIndex(Number(btn.dataset.galleryThumb));
    });
  });

  // Touch swipe support on mobile
  let touchStartX = 0;
  stage?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX || 0;
    },
    { passive: true }
  );
  stage?.addEventListener(
    'touchend',
    (e) => {
      const dx = (e.changedTouches[0]?.clientX || 0) - touchStartX;
      if (Math.abs(dx) > 40) {
        showIndex(dx < 0 ? currentIndex + 1 : currentIndex - 1);
      }
    },
    { passive: true }
  );
}

export function renderProductGrid(container, products, settings, emptyTitle = 'No products found', emptyMsg = 'Try selecting a different category or search keyword.') {
  if (!container) return;

  if (!products.length) {
    container.className = '';
    container.innerHTML = `
      <div class="empty-state">
        <h3>${escapeHtml(emptyTitle)}</h3>
        <p>${escapeHtml(emptyMsg)}</p>
        <a href="index.html" class="btn btn-primary">Explore Collections</a>
      </div>
    `;
    return;
  }

  container.className = 'products-grid';
  container.innerHTML = products
    .map((p) => {
      const waLink = buildWhatsAppBookingUrl(p, settings.whatsappNumber);
      const isOos = Boolean(p.outOfStock);
      const images = getProductImages(p);
      const primaryImg = images[0];
      const productHref = `product.html?id=${encodeURIComponent(p.id)}`;
      const badges = [
        p.isNewArrival ? '<span class="badge badge-new">New Arrival</span>' : '',
        p.isBestSeller ? '<span class="badge badge-best">Best Seller</span>' : '',
        isOos ? '<span class="badge badge-oos">Out of Stock</span>' : ''
      ]
        .filter(Boolean)
        .join('');

      return `
        <article class="product-card" data-product-id="${escapeHtml(p.id)}">
          <div class="product-media">
            <a href="${productHref}" aria-label="View ${escapeHtml(p.name)}" style="display:block;width:100%;height:100%;">
              <div class="product-badges">${badges}</div>
              <img src="${escapeHtml(primaryImg)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            </a>
            ${images.length > 1 ? `<span class="multi-photo-badge">${images.length} Photos</span>` : ''}
            <button type="button" class="quick-view-chip" data-open-qv="${escapeHtml(p.id)}">Quick View</button>
          </div>
          <div class="product-body">
            <div class="product-category-tag">${escapeHtml(p.category)}</div>
            <h3 class="product-title"><a href="${productHref}">${escapeHtml(p.name)}</a></h3>
            <p class="product-desc">${escapeHtml(p.description)}</p>
            <div class="product-price-row">
              <span class="product-price">₹${formatINR(p.price)}</span>
              <span class="product-prepaid-note">Prepaid UPI</span>
            </div>
            ${
              isOos
                ? `<button type="button" class="btn btn-disabled product-book-btn" disabled>Out of Stock</button>`
                : `<a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp product-book-btn">
                    ${WHATSAPP_ICON} Book on WhatsApp
                  </a>`
            }
          </div>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('[data-open-qv]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const product = products.find((item) => item.id === el.dataset.openQv);
      if (product) openQuickView(product, settings);
    });
  });
}

export function openQuickView(product, settings) {
  const modal = document.getElementById('quickview-modal');
  const content = document.getElementById('qv-content');
  if (!modal || !content) return;

  const isOos = Boolean(product.outOfStock);
  const waLink = buildWhatsAppBookingUrl(product, settings.whatsappNumber);
  const images = getProductImages(product);
  const code = getProductCode(product);
  const productHref = `product.html?id=${encodeURIComponent(product.id)}`;

  content.innerHTML = `
    <div class="quickview-grid">
      <div class="quickview-media">
        ${renderProductGalleryMarkup(images, product.name)}
      </div>
      <div class="quickview-body">
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <span class="badge badge-best">${escapeHtml(product.collection)} • ${escapeHtml(product.category)}</span>
          ${product.isNewArrival ? '<span class="badge badge-new">New Arrival</span>' : ''}
          ${isOos ? '<span class="badge badge-oos">Out of Stock</span>' : ''}
        </div>
        <h2 id="qv-title" class="font-display" style="font-size:1.9rem;color:var(--maroon-900);line-height:1.15;">${escapeHtml(product.name)}</h2>
        <div style="font-size:0.8rem;font-weight:700;color:var(--muted);">Product Code: ${escapeHtml(code)}</div>
        <div class="quickview-price">₹${formatINR(product.price)}</div>
        <p style="font-size:0.93rem;color:var(--ink-soft);line-height:1.65;">${escapeHtml(product.description)}</p>
        <div class="quickview-payment-box">
          <strong>Prepaid Orders Only (No Cash on Delivery)</strong><br/>
          Click <em>Book on WhatsApp</em> to confirm stock availability. Our team will share our official PhonePe, Google Pay, or UPI payment details directly on WhatsApp.
        </div>
        ${
          isOos
            ? `<button type="button" class="btn btn-disabled" disabled style="width:100%;padding:14px;">Currently Out of Stock</button>`
            : `<a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="width:100%;padding:14px;">
                ${WHATSAPP_ICON} Book on WhatsApp — ₹${formatINR(product.price)}
              </a>`
        }
        <a href="${productHref}" class="btn btn-outline-maroon" style="width:100%;padding:10px;font-size:0.84rem;">View Full Product Page →</a>
      </div>
    </div>
  `;

  initProductGallery(content, images, product.name);
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closeQuickView() {
  const modal = document.getElementById('quickview-modal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
}
