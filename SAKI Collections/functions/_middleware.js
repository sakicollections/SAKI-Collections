/* Cloudflare Pages Middleware: Injects dynamic Open Graph metadata for /product.html & /product */

function formatInr(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
}

function getDefaultFallbackImage(collection) {
  switch (collection) {
    case 'Sarees':
      return 'assets/images/saree-silk.svg';
    case 'Rakhi':
      return 'assets/images/rakhi.jpg';
    case 'Celebrations':
      return 'assets/images/celebrations.jpg';
    case 'Kids & Toys':
      return 'assets/images/kids-toys.jpg';
    default:
      return 'assets/images/jhumkas.svg';
  }
}

function getPrimaryImage(product) {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    const first = product.images.find((u) => typeof u === 'string' && u.trim());
    if (first) return first.trim();
  }
  if (typeof product?.image === 'string' && product.image.trim()) {
    return product.image.trim();
  }
  return getDefaultFallbackImage(product?.collection);
}

async function loadProductById(id, requestUrl, env) {
  if (!id) return null;

  let products = [];

  if (env && env.SAKI_KV) {
    try {
      const stored = await env.SAKI_KV.get('catalog', 'json');
      if (stored && Array.isArray(stored.products)) {
        products = stored.products;
      }
    } catch {
      // fall through
    }
  }

  if (!products.length && env && env.ASSETS) {
    try {
      const seedRes = await env.ASSETS.fetch(new URL('/data/catalog.json', requestUrl));
      if (seedRes.ok) {
        const seed = await seedRes.json();
        if (seed && Array.isArray(seed.products)) {
          products = seed.products;
        }
      }
    } catch {
      // ignore
    }
  }

  return (
    products.find(
      (p) => p && (p.id === id || (p.code && String(p.code).trim() === id))
    ) || null
  );
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    (url.pathname !== '/product.html' && url.pathname !== '/product')
  ) {
    return next();
  }

  const baseResponse =
    url.pathname === '/product' && env && env.ASSETS
      ? await env.ASSETS.fetch(new URL('/product.html' + url.search, url.origin))
      : await next();

  const productId = (url.searchParams.get('id') || '').trim();
  if (!productId || !baseResponse.ok) {
    return baseResponse;
  }

  const product = await loadProductById(productId, request.url, env);
  if (!product) {
    return baseResponse;
  }

  const primaryImg = getPrimaryImage(product);
  const ogImage = primaryImg.startsWith('data:')
    ? `${url.origin}/api/product-image?id=${encodeURIComponent(product.id)}`
    : new URL(primaryImg, `${url.origin}/`).href;

  const ogTitle = `${product.name} — ₹${formatInr(product.price)} | SAKI Collections`;
  const ogDesc = product.description || 'Your Style, Our Passion. Book directly on WhatsApp.';
  const ogUrl = `${url.origin}/product.html?id=${encodeURIComponent(product.id)}`;

  return new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(`${product.name} | SAKI Collections`);
      }
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', ogDesc);
      }
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', ogTitle);
      }
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', ogDesc);
      }
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute('content', ogImage);
      }
    })
    .on('meta[property="og:image:secure_url"]', {
      element(el) {
        el.setAttribute('content', ogImage);
      }
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute('content', ogImage);
      }
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', ogUrl);
      }
    })
    .transform(baseResponse);
}
