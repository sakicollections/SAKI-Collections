import {
  loadCatalog,
  COLLECTIONS_CONFIG,
  COLLECTION_NAMES,
  getAllInstagramLinks,
  formatINR,
  getProductImages,
  buildWhatsAppBookingUrl,
  buildWhatsAppChatUrl
} from './store.js';
import { renderHeader, renderFooter, renderProductGrid, openQuickView, escapeHtml } from './ui.js';

const WHATSAPP_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 5L2 22l5.15-1.35a9.95 9.95 0 0 0 4.88 1.27h.01c5.51 0 9.98-4.47 9.98-9.98A9.98 9.98 0 0 0 12.03 2Zm5.8 14.15c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.59.83 2.03.9 2.18.08.15.13.32.03.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.37 1.46.3.14.47.12.64-.07.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.13.07.72-.17 1.4Z"/></svg>`;

const HERO_SLIDES = [
  {
    pill: 'All Collections',
    titleHtml: 'SAKI <span>Collections</span>',
    tagline: 'Your Style, Our Passion.',
    desc: 'Explore Jewellery, Sarees, Rakhi, Celebrations & Kids & Toys — handpicked with care and bookable instantly on WhatsApp.',
    image: 'assets/images/hero-jewellery1.jpg',
    alt: 'SAKI Collections — All Collections Showcase',
    primaryText: 'Explore All Items →',
    primaryHref: '#collections-slideshow',
    secondaryText: 'Shop Jewellery →',
    secondaryHref: 'jewellery.html'
  },
  {
    pill: '1-Gram Gold Craftsmanship',
    titleHtml: 'Jewellery <span>Collection</span>',
    tagline: 'Timeless temple, bridal & daily-wear elegance.',
    desc: 'Discover Jhumkas, Earrings, Necklaces, Black Beads, Chains, Pendants, Rings, Bracelets, Ear Chains, Chokers & Bangles.',
    image: 'assets/images/hero-jewellery1.jpg',
    alt: 'SAKI Collections 1-Gram Gold Temple Jewellery Showcase',
    primaryText: 'Shop Jewellery →',
    primaryHref: 'jewellery.html',
    secondaryText: 'View All Items →',
    secondaryHref: '#collections-slideshow'
  },
  {
    pill: 'Traditional & Silk Weaves',
    titleHtml: 'Saree <span>Collection</span>',
    tagline: 'Graceful drapes for every occasion.',
    desc: 'From soft Daily Wear & Traditional weaves to Kanjivaram Silk, Fancy, Designer & Festive Sarees.',
    image: 'assets/images/hero-sarees.svg',
    alt: 'SAKI Collections Kanjivaram & Banarasi Silk Sarees Showcase',
    primaryText: 'Shop Sarees →',
    primaryHref: 'sarees.html',
    secondaryText: 'View All Items →',
    secondaryHref: '#collections-slideshow'
  },
  {
    pill: 'Festive Ties',
    titleHtml: 'Rakhi <span>Collection</span>',
    tagline: 'Celebrate the bond that lasts forever.',
    desc: 'Handcrafted Traditional, Designer, Kundan & Pearl, Kids Rakhi, Bhaiya Bhabhi Sets & Rakhi Gift Hampers.',
    image: 'assets/images/hero-rakhi.svg',
    alt: 'SAKI Collections Handcrafted Rakhi Showcase',
    primaryText: 'Shop Rakhi →',
    primaryHref: 'rakhi.html',
    secondaryText: 'View All Items →',
    secondaryHref: '#collections-slideshow'
  },
  {
    pill: 'Festive & Gifting',
    titleHtml: 'Celebrations <span>Collection</span>',
    tagline: 'Curated joy for every milestone.',
    desc: 'Festival Decor, Pooja Essentials, Return Gifts, Gift Hampers, Wedding Accessories & Party Supplies.',
    image: 'assets/images/hero-celebrations.svg',
    alt: 'SAKI Collections Celebrations and Gift Hampers Showcase',
    primaryText: 'Shop Celebrations →',
    primaryHref: 'celebrations.html',
    secondaryText: 'View All Items →',
    secondaryHref: '#collections-slideshow'
  },
  {
    pill: 'Little Joys',
    titleHtml: 'Kids &amp; <span>Toys</span>',
    tagline: 'Playful picks loved by little ones.',
    desc: 'Soft Toys, Educational Toys, Games & Puzzles, Action Figures, Kids Accessories & Return Gift Toys.',
    image: 'assets/images/hero-kids-toys.svg',
    alt: 'SAKI Collections Kids and Toys Showcase',
    primaryText: 'Shop Kids & Toys →',
    primaryHref: 'kids-toys.html',
    secondaryText: 'View All Items →',
    secondaryHref: '#collections-slideshow'
  }
];

function buildProductSlideHtml(p, settings) {
  const waLink = buildWhatsAppBookingUrl(p, settings.whatsappNumber);
  const isOos = Boolean(p.outOfStock);
  const images = getProductImages(p);
  const primaryImg = images[0];
  const productHref = `product.html?id=${encodeURIComponent(p.id)}`;
  const badges = [
    p.isBestSeller ? '<span class="badge badge-best">Best Seller</span>' : '',
    isOos ? '<span class="badge badge-oos">Out of Stock</span>' : ''
  ]
    .filter(Boolean)
    .join('');

  return `
    <div class="carousel-slide">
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
          <div class="product-category-tag">${escapeHtml(p.collection)} • ${escapeHtml(p.category)}</div>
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
    </div>
  `;
}

function buildCollectionSlideHtml(config, settings) {
  const waHref = buildWhatsAppChatUrl(
    `Hello SAKI Collections! I would like to see your latest ${config.key} collection.`,
    settings.whatsappNumber
  );

  return `
    <div class="carousel-slide">
      <article class="product-card collection-slide-card">
        <div class="product-media">
          <a href="${escapeHtml(config.page)}" aria-label="Explore ${escapeHtml(config.key)}" style="display:block;width:100%;height:100%;">
            <div class="product-badges"><span class="badge badge-best">Collection</span></div>
            <img src="${escapeHtml(config.cardImage)}" alt="${escapeHtml(config.title)}" loading="lazy" />
          </a>
        </div>
        <div class="product-body">
          <div class="product-category-tag">${escapeHtml(config.categories.length)} Categories</div>
          <h3 class="product-title"><a href="${escapeHtml(config.page)}">${escapeHtml(config.key)}</a></h3>
          <p class="product-desc">${escapeHtml(config.shortDesc)}</p>
          <div class="product-price-row">
            <a href="${escapeHtml(config.page)}" style="font-size:0.84rem;font-weight:700;color:var(--maroon-800);">Explore Collection →</a>
          </div>
          <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp product-book-btn">
            ${WHATSAPP_ICON} Enquire on WhatsApp
          </a>
        </div>
      </article>
    </div>
  `;
}

function initHeroSlideshow() {
  const heroSection = document.getElementById('hero-slideshow');
  const heroImg = document.getElementById('hero-bg-img');
  const heroPill = document.getElementById('hero-pill');
  const heroTitle = document.getElementById('hero-title');
  const heroTagline = document.getElementById('hero-tagline');
  const heroDesc = document.getElementById('hero-desc');
  const heroPrimary = document.getElementById('hero-primary-cta');
  const heroSecondary = document.getElementById('hero-secondary-cta');
  const heroPrev = document.getElementById('hero-prev-btn');
  const heroNext = document.getElementById('hero-next-btn');
  const heroDots = document.querySelectorAll('.hero-dot');

  let activeSlide = 0;
  let timer = null;

  const setSlide = (idx) => {
    activeSlide = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
    const slide = HERO_SLIDES[activeSlide];

    if (heroImg) {
      heroImg.style.opacity = '0.32';
      setTimeout(() => {
        heroImg.src = slide.image;
        heroImg.alt = slide.alt;
        heroImg.style.opacity = '0.88';
      }, 180);
    }
    if (heroPill) heroPill.textContent = slide.pill;
    if (heroTitle) heroTitle.innerHTML = slide.titleHtml;
    if (heroTagline) heroTagline.textContent = slide.tagline;
    if (heroDesc) heroDesc.textContent = slide.desc;
    if (heroPrimary) {
      heroPrimary.textContent = slide.primaryText;
      heroPrimary.href = slide.primaryHref;
    }
    if (heroSecondary) {
      heroSecondary.textContent = slide.secondaryText;
      heroSecondary.href = slide.secondaryHref;
    }

    heroDots.forEach((dot, i) => dot.classList.toggle('active', i === activeSlide));
  };

  const restartTimer = () => {
    if (timer) clearInterval(timer);
    timer = setInterval(() => setSlide(activeSlide + 1), 5500);
  };

  heroDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      setSlide(idx);
      restartTimer();
    });
  });

  heroPrev?.addEventListener('click', () => {
    setSlide(activeSlide - 1);
    restartTimer();
  });

  heroNext?.addEventListener('click', () => {
    setSlide(activeSlide + 1);
    restartTimer();
  });

  heroSection?.addEventListener('mouseenter', () => {
    if (timer) clearInterval(timer);
  });
  heroSection?.addEventListener('mouseleave', restartTimer);

  setSlide(0);
  restartTimer();
}

function initCollectionsCarousel(catalog) {
  const tabsContainer = document.getElementById('home-slideshow-tabs');
  const wrap = document.getElementById('home-carousel-wrap');
  const viewport = document.getElementById('home-slideshow-viewport');
  const track = document.getElementById('home-slideshow-track');
  const prevBtn = document.getElementById('carousel-prev-btn');
  const nextBtn = document.getElementById('carousel-next-btn');
  const dotsContainer = document.getElementById('home-carousel-dots');
  const ctaLink = document.getElementById('home-slideshow-cta');

  if (!track || !viewport) return;

  let activeFilter = 'All';
  let slideOffset = 0;
  let totalSlides = 0;
  let autoTimer = null;

  const getVisibleCount = () => {
    const w = window.innerWidth;
    if (w < 640) return 1;
    if (w < 1024) return 2;
    if (w <= 1200) return 3;
    return 4;
  };

  const getMaxOffset = () => Math.max(0, totalSlides - getVisibleCount());

  const updatePosition = () => {
    const visible = getVisibleCount();
    const maxOff = getMaxOffset();
    if (slideOffset > maxOff) slideOffset = maxOff;
    if (slideOffset < 0) slideOffset = 0;

    const firstSlide = track.querySelector('.carousel-slide');
    const gap = 20;
    const stepPx = firstSlide ? firstSlide.getBoundingClientRect().width + gap : 0;
    track.style.transform = `translateX(-${slideOffset * stepPx}px)`;

    const showArrows = totalSlides > visible;
    if (prevBtn) prevBtn.style.display = showArrows ? 'grid' : 'none';
    if (nextBtn) nextBtn.style.display = showArrows ? 'grid' : 'none';

    if (dotsContainer) {
      const pageCount = maxOff + 1;
      if (pageCount <= 1) {
        dotsContainer.innerHTML = '';
      } else {
        dotsContainer.innerHTML = Array.from({ length: pageCount })
          .map(
            (_, i) =>
              `<button type="button" class="carousel-dot ${i === slideOffset ? 'active' : ''}" data-dot="${i}" aria-label="Go to slide ${i + 1}"></button>`
          )
          .join('');
        dotsContainer.querySelectorAll('[data-dot]').forEach((btn) => {
          btn.addEventListener('click', () => {
            slideOffset = Number(btn.dataset.dot);
            updatePosition();
            restartAuto();
          });
        });
      }
    }
  };

  const renderSlides = () => {
    let html = '';

    if (activeFilter === 'All') {
      const productSlides = catalog.products.map((p) => buildProductSlideHtml(p, catalog.settings));
      const existingCollections = new Set(catalog.products.map((p) => p.collection));
      const missingCollectionSlides = COLLECTION_NAMES.filter((name) => !existingCollections.has(name)).map((name) =>
        buildCollectionSlideHtml(COLLECTIONS_CONFIG[name], catalog.settings)
      );
      html = [...productSlides, ...missingCollectionSlides].join('');
      totalSlides = productSlides.length + missingCollectionSlides.length;

      if (ctaLink) {
        ctaLink.textContent = 'View All Items →';
        ctaLink.href = 'search.html';
      }
    } else {
      const config = COLLECTIONS_CONFIG[activeFilter];
      const matches = catalog.products.filter((p) => p.collection === activeFilter);
      if (matches.length) {
        html = matches.map((p) => buildProductSlideHtml(p, catalog.settings)).join('');
        totalSlides = matches.length;
      } else if (config) {
        html = buildCollectionSlideHtml(config, catalog.settings);
        totalSlides = 1;
      }
      if (ctaLink && config) {
        ctaLink.textContent = `View All ${config.key} →`;
        ctaLink.href = config.page;
      }
    }

    track.innerHTML = html;
    slideOffset = 0;

    track.querySelectorAll('[data-open-qv]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const product = catalog.products.find((item) => item.id === el.dataset.openQv);
        if (product) openQuickView(product, catalog.settings);
      });
    });

    requestAnimationFrame(updatePosition);
  };

  const stepNext = () => {
    const maxOff = getMaxOffset();
    if (maxOff <= 0) return;
    slideOffset = slideOffset >= maxOff ? 0 : slideOffset + 1;
    updatePosition();
  };

  const stepPrev = () => {
    const maxOff = getMaxOffset();
    if (maxOff <= 0) return;
    slideOffset = slideOffset <= 0 ? maxOff : slideOffset - 1;
    updatePosition();
  };

  const restartAuto = () => {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = setInterval(stepNext, 4200);
  };

  prevBtn?.addEventListener('click', () => {
    stepPrev();
    restartAuto();
  });

  nextBtn?.addEventListener('click', () => {
    stepNext();
    restartAuto();
  });

  tabsContainer?.querySelectorAll('[data-carousel-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.carouselFilter;
      tabsContainer.querySelectorAll('[data-carousel-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderSlides();
      restartAuto();
    });
  });

  // Touch swipe support
  let touchStartX = 0;
  viewport.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX || 0;
    },
    { passive: true }
  );
  viewport.addEventListener(
    'touchend',
    (e) => {
      const dx = (e.changedTouches[0]?.clientX || 0) - touchStartX;
      if (Math.abs(dx) > 45) {
        if (dx < 0) stepNext();
        else stepPrev();
        restartAuto();
      }
    },
    { passive: true }
  );

  wrap?.addEventListener('mouseenter', () => {
    if (autoTimer) clearInterval(autoTimer);
  });
  wrap?.addEventListener('mouseleave', restartAuto);
  window.addEventListener('resize', updatePosition);

  renderSlides();
  restartAuto();
}

async function initHome() {
  const catalog = await loadCatalog();
  renderHeader('home', catalog);
  renderFooter(catalog);

  initHeroSlideshow();
  initCollectionsCarousel(catalog);

  // Best Sellers (max 8 items on homepage)
  const bestSellers = catalog.products.filter((p) => p.isBestSeller).slice(0, 8);
  const bestSellersGrid = document.getElementById('home-best-sellers-grid');
  renderProductGrid(
    bestSellersGrid,
    bestSellers.length ? bestSellers : catalog.products.slice(0, 8),
    catalog.settings
  );

  // Social Connect Cards (dynamically uses Admin-editable URLs)
  const s = catalog.settings;
  const socialMount = document.getElementById('home-social-grid');
  if (socialMount) {
    const waChannelHref = s.whatsappChannelUrl || buildWhatsAppChatUrl('Hello Saki Collections!', s.whatsappNumber);
    const igCards = getAllInstagramLinks(s)
      .map(
        (ig) => `
      <a href="${escapeHtml(ig.url)}" target="_blank" rel="noopener noreferrer" class="social-card">
        <span class="social-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>
        </span>
        <strong>${escapeHtml(ig.label)}</strong>
        <span>@${escapeHtml(ig.handle)}</span>
      </a>`
      )
      .join('');
    socialMount.innerHTML = `
      ${igCards}
      <a href="${escapeHtml(s.youtubeUrl)}" target="_blank" rel="noopener noreferrer" class="social-card">
        <span class="social-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10,9 16,12 10,15" fill="currentColor"/></svg>
        </span>
        <strong>YouTube</strong>
        <span>Watch Collections</span>
      </a>
      <a href="${escapeHtml(s.facebookUrl)}" target="_blank" rel="noopener noreferrer" class="social-card">
        <span class="social-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
        </span>
        <strong>Facebook</strong>
        <span>Follow Our Page</span>
      </a>
      <a href="${escapeHtml(waChannelHref)}" target="_blank" rel="noopener noreferrer" class="social-card">
        <span class="social-icon-circle" aria-hidden="true" style="background:#e9f7ef;color:#188c4b;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 5L2 22l5.15-1.35a9.95 9.95 0 0 0 4.88 1.27h.01c5.51 0 9.98-4.47 9.98-9.98A9.98 9.98 0 0 0 12.03 2Zm5.8 14.15c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.59.83 2.03.9 2.18.08.15.13.32.03.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.37 1.46.3.14.47.12.64-.07.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.13.07.72-.17 1.4Z"/></svg>
        </span>
        <strong>WhatsApp Channel</strong>
        <span>Daily Stock Alerts</span>
      </a>
    `;
  }
}

initHome();
