import { loadCatalog, buildWhatsAppChatUrl } from './store.js';
import { renderHeader, renderFooter, renderProductGrid, escapeHtml } from './ui.js';

const HERO_SLIDES = [
  {
    image: 'assets/images/hero-jewellery.svg',
    alt: 'SAKI Collections 1-Gram Gold Temple Jewellery Showcase'
  },
  {
    image: 'assets/images/hero-sarees.svg',
    alt: 'SAKI Collections Kanjivaram & Banarasi Silk Sarees Showcase'
  }
];

async function initHome() {
  const catalog = await loadCatalog();
  renderHeader('home', catalog);
  renderFooter(catalog);

  // Hero switcher
  const heroImg = document.getElementById('hero-bg-img');
  const heroDots = document.querySelectorAll('.hero-dot');
  let activeSlide = 0;

  const setSlide = (idx) => {
    activeSlide = idx;
    if (heroImg) {
      heroImg.style.opacity = '0.35';
      setTimeout(() => {
        heroImg.src = HERO_SLIDES[idx].image;
        heroImg.alt = HERO_SLIDES[idx].alt;
        heroImg.style.opacity = '0.88';
      }, 180);
    }
    heroDots.forEach((dot, i) => dot.classList.toggle('active', i === idx));
  };

  heroDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => setSlide(idx));
  });

  setInterval(() => {
    setSlide((activeSlide + 1) % HERO_SLIDES.length);
  }, 6500);

  // New Arrivals (max 8 items on homepage)
  const newArrivals = catalog.products.filter((p) => p.isNewArrival).slice(0, 8);
  const newArrivalsGrid = document.getElementById('home-new-arrivals-grid');
  renderProductGrid(
    newArrivalsGrid,
    newArrivals.length ? newArrivals : catalog.products.slice(0, 4),
    catalog.settings
  );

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
    socialMount.innerHTML = `
      <a href="${escapeHtml(s.instagramJewels)}" target="_blank" rel="noopener noreferrer" class="social-card">
        <span class="social-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>
        </span>
        <strong>Instagram Jewels</strong>
        <span>@${escapeHtml(s.instagramJewelsHandle)}</span>
      </a>
      <a href="${escapeHtml(s.instagramSarees)}" target="_blank" rel="noopener noreferrer" class="social-card">
        <span class="social-icon-circle" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>
        </span>
        <strong>Instagram Sarees</strong>
        <span>@${escapeHtml(s.instagramSareesHandle)}</span>
      </a>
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
