import {
  loadCatalog,
  formatINR,
  getCollectionConfig,
  getCollectionInstagram,
  getCollectionWhatsAppChannel,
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
  WHATSAPP_ICON,
  SHARE_ICON,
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
  setMeta('meta[property="og:image:secure_url"]', ogImage);
  setMeta('meta[name="twitter:image"]', ogImage);
  setMeta('meta[property="og:url"]', ogUrl);
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load product image'));
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }

  // Ellipsis if truncated
  const consumedWords = lines.join(' ').split(/\s+/).length;
  if (consumedWords < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 0 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

async function generateShareCardFile(product, imageSrc, settings, format = 'story') {
  const isStory = format === 'story';
  const width = 1080;
  const height = isStory ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Rich maroon background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#2b040e');
  bg.addColorStop(0.5, '#4c091a');
  bg.addColorStop(1, '#22030b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle gold decorative outer frame
  ctx.strokeStyle = 'rgba(222, 192, 112, 0.55)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 34);
  ctx.stroke();

  // Optional radial gold glow behind header
  const glow = ctx.createRadialGradient(width / 2, isStory ? 190 : 90, 20, width / 2, isStory ? 190 : 90, 420);
  glow.addColorStop(0, 'rgba(207, 169, 74, 0.22)');
  glow.addColorStop(1, 'rgba(207, 169, 74, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, isStory ? 420 : 220);

  // Header brand text
  const businessName = settings?.businessName || 'SAKI COLLECTIONS';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dec070';
  ctx.font = `700 ${isStory ? 56 : 42}px Georgia, "Times New Roman", serif`;
  ctx.fillText(businessName.toUpperCase(), width / 2, isStory ? 155 : 106);

  ctx.fillStyle = 'rgba(250, 243, 223, 0.85)';
  ctx.font = `600 ${isStory ? 26 : 20}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText(`${product.collection}  •  ${product.category}`.toUpperCase(), width / 2, isStory ? 208 : 142);

  // Product photo container
  const imgBoxSize = isStory ? 900 : 540;
  const imgX = (width - imgBoxSize) / 2;
  const imgY = isStory ? 265 : 178;

  // Soft shadow under card
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#fcf9f4';
  drawRoundedRect(ctx, imgX, imgY, imgBoxSize, imgBoxSize, 32);
  ctx.fill();
  ctx.restore();

  // Draw product photo inside rounded card
  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgBoxSize, imgBoxSize, 32);
  ctx.clip();
  try {
    const img = await loadImageElement(imageSrc);
    drawCoverImage(ctx, img, imgX, imgY, imgBoxSize, imgBoxSize);
  } catch {
    ctx.fillStyle = '#f6f0e6';
    ctx.fillRect(imgX, imgY, imgBoxSize, imgBoxSize);
    ctx.fillStyle = '#5c0c1f';
    ctx.font = '700 36px Georgia, serif';
    ctx.fillText('SAKI Collections', width / 2, imgY + imgBoxSize / 2);
  }
  ctx.restore();

  // Thin gold border around product photo
  ctx.strokeStyle = 'rgba(235, 214, 155, 0.85)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, imgX, imgY, imgBoxSize, imgBoxSize, 32);
  ctx.stroke();

  // Product Code pill badge at top-right of photo
  const code = getProductCode(product);
  ctx.font = `700 ${isStory ? 26 : 20}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const badgeText = `Code: ${code}`;
  const badgeW = Math.max(150, ctx.measureText(badgeText).width + 44);
  const badgeH = isStory ? 54 : 42;
  const badgeX = imgX + imgBoxSize - badgeW - 22;
  const badgeY = imgY + 22;
  ctx.fillStyle = 'rgba(43, 4, 14, 0.88)';
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 999);
  ctx.fill();
  ctx.strokeStyle = '#dec070';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#faf3df';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
  ctx.textBaseline = 'alphabetic';

  // Product title below photo
  const textMaxW = width - 150;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${isStory ? 46 : 32}px Georgia, "Times New Roman", serif`;
  const titleLines = wrapTextLines(ctx, product.name, textMaxW, isStory ? 3 : 2);
  const lineH = isStory ? 58 : 40;
  let cursorY = imgY + imgBoxSize + (isStory ? 95 : 58);

  for (const line of titleLines) {
    ctx.fillText(line, width / 2, cursorY);
    cursorY += lineH;
  }

  // Price pill
  const priceLabel = `₹${formatINR(product.price)}`;
  const priceFontSize = isStory ? 62 : 42;
  ctx.font = `800 ${priceFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const priceW = Math.max(isStory ? 280 : 200, ctx.measureText(priceLabel).width + 90);
  const priceH = isStory ? 96 : 68;
  const priceX = (width - priceW) / 2;
  const priceY = isStory ? Math.max(cursorY + 28, 1445) : Math.max(cursorY + 12, 855);

  const goldGrad = ctx.createLinearGradient(priceX, priceY, priceX + priceW, priceY + priceH);
  goldGrad.addColorStop(0, '#ebd69b');
  goldGrad.addColorStop(1, '#cfa94a');
  ctx.fillStyle = goldGrad;
  drawRoundedRect(ctx, priceX, priceY, priceW, priceH, 999);
  ctx.fill();

  ctx.fillStyle = '#2b040e';
  ctx.textBaseline = 'middle';
  ctx.fillText(priceLabel, width / 2, priceY + priceH / 2 + 2);
  ctx.textBaseline = 'alphabetic';

  // Footer WhatsApp booking CTA strip
  const ctaY = isStory ? 1650 : 962;
  const phoneDisplay = settings?.phoneDisplay || '+91 98491 56281';
  ctx.fillStyle = '#faf3df';
  ctx.font = `600 ${isStory ? 34 : 24}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText(`Book on WhatsApp: ${phoneDisplay}`, width / 2, ctaY);

  ctx.fillStyle = 'rgba(235, 214, 155, 0.85)';
  ctx.font = `500 ${isStory ? 24 : 18}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const footerLine = isStory ? 'Prepaid Orders Only (UPI / PhonePe / GPay)' : 'DM / WhatsApp to Order  •  Prepaid UPI Only';
  ctx.fillText(footerLine, width / 2, ctaY + (isStory ? 46 : 34));

  const safeCode = code.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase() || 'ITEM';
  const fileName = `SAKI-${safeCode}-${isStory ? 'status' : 'post'}.jpg`;

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Could not export share image'));
      },
      'image/jpeg',
      0.92
    );
  });

  return new File([blob], fileName, { type: 'image/jpeg' });
}

function buildShareCaption(product, productUrl, settings) {
  const code = getProductCode(product);
  const priceText = formatINR(product.price);
  const phoneDisplay = settings?.phoneDisplay || '+91 98491 56281';
  return [
    `${product.name}`,
    `Price: ₹${priceText}`,
    `Product Code: ${code}`,
    `View Product: ${productUrl}`,
    '',
    `To order, WhatsApp us at ${phoneDisplay} | SAKI Collections`
  ].join('\n');
}

function ensureShareModal() {
  let modal = document.getElementById('share-product-modal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'share-product-modal';
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'share-modal-title');
  modal.innerHTML = `
    <div class="modal-dialog share-modal-dialog">
      <button type="button" id="share-modal-close" class="modal-close" aria-label="Close share dialog">✕</button>
      <div class="share-modal-header">
        <div class="section-eyebrow" style="margin-bottom:4px;">Instagram &amp; WhatsApp Status</div>
        <h2 id="share-modal-title" class="font-display" style="font-size:1.75rem;color:var(--maroon-900);line-height:1.15;">Share Product With Image</h2>
        <p style="font-size:0.84rem;color:var(--muted);margin-top:4px;">Ready-to-post card with photo, price &amp; code for Stories, Status &amp; Chats.</p>
      </div>

      <div class="share-format-tabs" role="tablist" aria-label="Share image format">
        <button type="button" class="category-pill active" data-share-format="story">Status / Story (9:16)</button>
        <button type="button" class="category-pill" data-share-format="square">Square Post (1:1)</button>
      </div>

      <div class="share-preview-stage">
        <div id="share-preview-loading" class="share-preview-loading">Preparing product image...</div>
        <img id="share-preview-img" class="share-preview-img" alt="Shareable product preview" style="display:none;" />
      </div>

      <div id="share-feedback-msg" class="share-feedback-msg" role="status" aria-live="polite"></div>

      <div class="share-modal-actions">
        <button type="button" id="share-native-btn" class="btn btn-primary share-primary-btn">
          ${SHARE_ICON} Share Image to Instagram / Status
        </button>

        <div class="share-secondary-grid">
          <button type="button" id="share-download-btn" class="btn btn-outline-maroon">
            Download Image
          </button>
          <button type="button" id="share-copy-caption-btn" class="btn btn-outline-maroon">
            Copy Caption &amp; Link
          </button>
          <a id="share-wa-link-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp share-wa-full">
            ${WHATSAPP_ICON} Share Link on WhatsApp
          </a>
        </div>
      </div>

      <p class="share-modal-hint">
        On mobile, tap <strong>Share Image to Instagram / Status</strong> and choose <strong>Instagram → Story</strong> or <strong>WhatsApp → My Status</strong>. On desktop, download the image &amp; copy the caption.
      </p>
    </div>
  `;

  document.body.appendChild(modal);

  const closeModal = () => {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  };

  modal.querySelector('#share-modal-close')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  return modal;
}

function setupShareModal(product, images, productUrl, settings) {
  const modal = ensureShareModal();
  const previewImg = modal.querySelector('#share-preview-img');
  const loadingEl = modal.querySelector('#share-preview-loading');
  const feedbackEl = modal.querySelector('#share-feedback-msg');
  const nativeBtn = modal.querySelector('#share-native-btn');
  const downloadBtn = modal.querySelector('#share-download-btn');
  const copyBtn = modal.querySelector('#share-copy-caption-btn');
  const waLinkBtn = modal.querySelector('#share-wa-link-btn');
  const formatBtns = Array.from(modal.querySelectorAll('[data-share-format]'));

  const caption = buildShareCaption(product, productUrl, settings);
  if (waLinkBtn) {
    waLinkBtn.href = `https://wa.me/?text=${encodeURIComponent(caption)}`;
  }

  let activeFormat = 'story';
  let activeObjectUrl = '';
  let cachedFile = null;
  let currentImageSrc = images[0];

  const showFeedback = (msg, isError = false) => {
    if (!feedbackEl) return;
    feedbackEl.textContent = msg;
    feedbackEl.classList.toggle('error', isError);
    feedbackEl.style.display = msg ? 'block' : 'none';
  };

  const renderPreview = async () => {
    showFeedback('');
    if (loadingEl) loadingEl.style.display = 'flex';
    if (previewImg) previewImg.style.display = 'none';
    if (nativeBtn) nativeBtn.disabled = true;
    if (downloadBtn) downloadBtn.disabled = true;

    try {
      const file = await generateShareCardFile(product, currentImageSrc, settings, activeFormat);
      cachedFile = file;
      if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = URL.createObjectURL(file);

      if (previewImg) {
        previewImg.src = activeObjectUrl;
        previewImg.style.display = 'block';
        previewImg.classList.toggle('is-square', activeFormat === 'square');
      }
      if (loadingEl) loadingEl.style.display = 'none';
      if (nativeBtn) nativeBtn.disabled = false;
      if (downloadBtn) downloadBtn.disabled = false;
    } catch {
      cachedFile = null;
      if (loadingEl) loadingEl.textContent = 'Could not generate preview. You can still share the WhatsApp link below.';
      if (downloadBtn) downloadBtn.disabled = true;
      if (nativeBtn) nativeBtn.disabled = false;
    }
  };

  formatBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFormat = btn.dataset.shareFormat || 'story';
      formatBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderPreview();
    });
  });

  nativeBtn?.addEventListener('click', async () => {
    if (!navigator.share) {
      showFeedback('Direct image sharing is supported on mobile browsers (Chrome / Safari). Please click "Download Image" and post to Instagram or WhatsApp Status.');
      return;
    }

    try {
      if (cachedFile && navigator.canShare && navigator.canShare({ files: [cachedFile] })) {
        await navigator.share({
          title: product.name,
          text: caption,
          files: [cachedFile]
        });
        showFeedback('Shared! Choose Instagram Story or WhatsApp Status.');
        return;
      }

      // Fallback if browser supports share() without file attachments
      await navigator.share({
        title: `${product.name} — ₹${formatINR(product.price)} | SAKI Collections`,
        text: caption,
        url: productUrl
      });
      showFeedback('Link shared! For Stories/Status with image, tap "Download Image".');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showFeedback('Could not open share sheet on this device. Use "Download Image" + "Copy Caption & Link".', true);
    }
  });

  downloadBtn?.addEventListener('click', () => {
    if (!cachedFile || !activeObjectUrl) return;
    const a = document.createElement('a');
    a.href = activeObjectUrl;
    a.download = cachedFile.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showFeedback('Image downloaded! Upload it to Instagram Story or WhatsApp Status.');
  });

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(caption);
      copyBtn.textContent = 'Caption Copied!';
      showFeedback('Caption & product link copied to clipboard.');
      setTimeout(() => {
        copyBtn.textContent = 'Copy Caption & Link';
      }, 2200);
    } catch {
      window.prompt('Copy this caption:', caption);
    }
  });

  return () => {
    const galleryEl = document.querySelector('[data-gallery]');
    const idx = Number(galleryEl?.dataset.activeIndex || 0);
    currentImageSrc = images[idx] || images[0];
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderPreview();
  };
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
  const collectionWa = getCollectionWhatsAppChannel(product.collection, catalog.settings);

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
                  ${WHATSAPP_ICON} Book on WhatsApp — ₹${formatINR(product.price)}
                </a>`
          }
          <button type="button" id="copy-product-link-btn" class="btn btn-outline-maroon">Copy Link</button>
          <button type="button" id="share-product-btn" class="btn btn-gold product-share-btn">
            ${SHARE_ICON} Share to Status / IG
          </button>
        </div>

        <div class="product-social-row">
          ${
            collectionIg.url
              ? `<a href="${escapeHtml(collectionIg.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-maroon product-social-btn">
                  ${INSTAGRAM_ICON} Follow ${escapeHtml(product.collection)}: @${escapeHtml(collectionIg.handle)}
                </a>`
              : ''
          }
          ${
            collectionWa.url
              ? `<a href="${escapeHtml(collectionWa.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-wa product-social-btn">
                  ${WHATSAPP_ICON} Join ${escapeHtml(product.collection)} Channel
                </a>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  initProductGallery(root, images, product.name);

  const openShareModal = setupShareModal(product, images, productUrl, catalog.settings);
  document.getElementById('share-product-btn')?.addEventListener('click', openShareModal);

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
